begin;
select plan(17);

-- Feature 038 (20270102000500): units.in_service_from replaces units.created_at as "the day the unit
-- starts to exist on the daily views". Dates are in the past (2020), so they never hit the future rule.

insert into auth.users (id, email, aud, role)
values ('00000000-0000-0000-0000-000000490001', 'isf-owner@rolnet.test', 'authenticated', 'authenticated');
update public.profiles
set role = 'owner', account_status = 'approved', approved_at = now(), approved_by = user_id
where user_id = '00000000-0000-0000-0000-000000490001';

insert into public.drivers (id, full_name, license_number, license_expiry_date, phone)
values ('00000000-0000-0000-0000-000000490201', 'ISF Driver', 'ISF-490-L1', '2035-12-31', '09170000490');

-- Unit A starts on 2020-01-05; unit B is archived-free and has a record on 2020-01-10.
insert into public.units (id, body_number, plate_number, make_model, in_service_from)
values ('00000000-0000-0000-0000-000000490101', 'ISF-490-A', 'ISF490A', 'Test Tricycle', '2020-01-05'),
       ('00000000-0000-0000-0000-000000490102', 'ISF-490-B', 'ISF490B', 'Test Tricycle', '2020-01-01');

-- Default and backfill.
select is((select column_default from information_schema.columns where table_schema = 'public' and table_name = 'units' and column_name = 'in_service_from') is not null,
  true, 'in_service_from has a default');
select is((select is_nullable from information_schema.columns where table_schema = 'public' and table_name = 'units' and column_name = 'in_service_from'),
  'NO', 'in_service_from is required');
select is((select in_service_from from public.units where id = '00000000-0000-0000-0000-000000490101'),
  '2020-01-05'::date, 'a unit can be added with an earlier start date');

-- Never in the future.
select throws_ok($$insert into public.units (body_number, plate_number, make_model, in_service_from)
  values ('ISF-490-F', 'ISF490F', 'Test Tricycle', (now() at time zone 'Asia/Manila')::date + 1)$$,
  '23514', 'A unit can''t start in the future.', 'a unit cannot start in the future');

-- Assignments and remittances follow in_service_from.
select throws_ok($$insert into public.unit_assignments (unit_id, driver_id, service_date)
  values ('00000000-0000-0000-0000-000000490101', '00000000-0000-0000-0000-000000490201', '2020-01-04')$$,
  '23514', 'This unit wasn''t in the fleet on this date.', 'an assignment before the start date is refused');
select lives_ok($$insert into public.unit_assignments (unit_id, driver_id, service_date)
  values ('00000000-0000-0000-0000-000000490101', '00000000-0000-0000-0000-000000490201', '2020-01-05')$$,
  'an assignment on the start date is accepted');
select throws_ok($$insert into public.remittances (unit_id, driver_id, service_date, disposition, amount_due_centavos, idempotency_key)
  values ('00000000-0000-0000-0000-000000490101', '00000000-0000-0000-0000-000000490201', '2020-01-04', 'returned', 18000, gen_random_uuid())$$,
  '23514', 'This unit wasn''t in the fleet on this date.', 'a remittance before the start date is refused');
select lives_ok($$insert into public.unit_assignments (unit_id, driver_id, service_date)
  values ('00000000-0000-0000-0000-000000490102', '00000000-0000-0000-0000-000000490201', '2020-01-10')$$,
  'unit B gets an assignment on 2020-01-10');
select lives_ok($$insert into public.remittances (unit_id, driver_id, service_date, disposition, amount_due_centavos, idempotency_key)
  values ('00000000-0000-0000-0000-000000490102', '00000000-0000-0000-0000-000000490201', '2020-01-10', 'returned', 18000, gen_random_uuid())$$,
  'a remittance on a day after the start date is accepted');

-- Moving the start date later than the earliest record is refused and names that date.
select throws_ok($$update public.units set in_service_from = '2020-01-12' where id = '00000000-0000-0000-0000-000000490102'$$,
  '23514', 'This unit already has a record on Jan 10, 2020. Pick that date or earlier.', 'cannot start after the earliest record');
select lives_ok($$update public.units set in_service_from = '2020-01-10' where id = '00000000-0000-0000-0000-000000490102'$$,
  'can start on the earliest record date');
select lives_ok($$update public.units set in_service_from = '2019-12-01' where id = '00000000-0000-0000-0000-000000490102'$$,
  'can start earlier than before');

-- The start date stays editable while a unit is In repair (status locking covers descriptive fields only).
update public.units set status = 'in_repair' where id = '00000000-0000-0000-0000-000000490102';
select lives_ok($$update public.units set in_service_from = '2019-11-01' where id = '00000000-0000-0000-0000-000000490102'$$,
  'the start date is editable while In repair');

-- The change is audited with the old and new value (the business audit trigger records whole rows).
select ok(exists (
  select 1 from public.audit_events
  where entity_type = 'units' and entity_id = '00000000-0000-0000-0000-000000490102'
    and changed_fields -> 'before' ->> 'in_service_from' = '2019-12-01'
    and changed_fields -> 'after' ->> 'in_service_from' = '2019-11-01'
), 'the start date change is in the audit history with old and new value');

-- Bulk action: owner only, preview writes nothing, apply changes / skips / leaves equal alone.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000490001","role":"authenticated"}', true);
set local role authenticated;
select is((select (public.set_units_in_service_from('2020-01-08', false)) -> 'skipped' -> 0 ->> 'earliest_record'),
  '2020-01-05', 'preview lists a unit whose earliest record is before the date');
select is((select in_service_from from public.units where id = '00000000-0000-0000-0000-000000490101'),
  '2020-01-05'::date, 'preview writes nothing');
select is((select (public.set_units_in_service_from('2020-01-05', true)) ->> 'unchanged')::int >= 1,
  true, 'apply leaves a unit already on that date unchanged');
reset role;

select * from finish();
rollback;
