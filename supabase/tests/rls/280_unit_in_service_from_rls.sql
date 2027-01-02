begin;
select plan(7);

-- Feature 038 (20270102000500): only the owner can change a unit's start date or run the bulk action.

insert into auth.users (id, email, aud, role)
values
  ('00000000-0000-0000-0000-000000280001', 'isf-rls-owner@rolnet.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-000000280002', 'isf-rls-staff@rolnet.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-000000280003', 'isf-rls-pending@rolnet.test', 'authenticated', 'authenticated');
update public.profiles
set role = 'owner', account_status = 'approved', approved_at = now(), approved_by = user_id
where user_id = '00000000-0000-0000-0000-000000280001';
update public.profiles
set account_status = 'approved', approved_at = now(), approved_by = '00000000-0000-0000-0000-000000280001'
where user_id = '00000000-0000-0000-0000-000000280002';

insert into public.units (id, body_number, plate_number, make_model, in_service_from)
values ('00000000-0000-0000-0000-000000280101', 'ISF-280-A', 'ISF280A', 'Test Tricycle', '2020-01-05');

-- Owner.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000280001","role":"authenticated"}', true);
set local role authenticated;
select lives_ok($$update public.units set in_service_from = '2020-01-03' where id = '00000000-0000-0000-0000-000000280101'$$,
  'the owner can change the start date');
select lives_ok($$select public.set_units_in_service_from('2020-01-02', false)$$, 'the owner can run the bulk preview');
reset role;

-- Approved staff.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000280002","role":"authenticated"}', true);
set local role authenticated;
update public.units set in_service_from = '2020-01-01' where id = '00000000-0000-0000-0000-000000280101';
select is((select in_service_from from public.units where id = '00000000-0000-0000-0000-000000280101'),
  '2020-01-03'::date, 'staff cannot change the start date (row not updated)');
select throws_ok($$select public.set_units_in_service_from('2020-01-02', true)$$, '42501', null, 'staff cannot run the bulk action');
reset role;

-- Pending user.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000280003","role":"authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.set_units_in_service_from('2020-01-02', false)$$, '42501', null, 'a pending user cannot run the bulk action');
reset role;

-- Anonymous.
set local role anon;
select throws_ok($$select public.set_units_in_service_from('2020-01-02', false)$$, '42501', null, 'anon has no EXECUTE on the bulk action');
reset role;

select ok(not has_function_privilege('authenticated', 'public.validate_unit_in_service_from()', 'execute'),
  'the validation trigger function is not callable by authenticated');

select * from finish();
rollback;
