begin;
select plan(18);

-- Feature 031 (20270101000100 and 20270101000200): the Free disposition. A free day has rental 0, allowance 0
-- and deposit 0, takes no payment, and only a Free row may have a zero rental.

insert into auth.users (id, email, aud, role)
values
  ('00000000-0000-0000-0000-000000470001', 'free-owner@rolnet.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-000000470002', 'free-staff@rolnet.test', 'authenticated', 'authenticated');
update public.profiles
set role = 'owner', account_status = 'approved', approved_at = now(), approved_by = user_id
where user_id = '00000000-0000-0000-0000-000000470001';
update public.profiles
set account_status = 'approved', approved_at = now(), approved_by = '00000000-0000-0000-0000-000000470001'
where user_id = '00000000-0000-0000-0000-000000470002';

insert into public.units (id, body_number, plate_number, make_model)
values ('00000000-0000-0000-0000-000000470101', 'FREE-470-A', 'FREE470A', 'Test Tricycle');
insert into public.drivers (id, full_name, license_number, license_expiry_date, phone)
values ('00000000-0000-0000-0000-000000470201', 'Free Day Driver', 'FREE-470-L1', '2035-12-31', '09170000470');
insert into public.driver_assignments (id, unit_id, driver_id, assignment_type, starts_on)
values ('00000000-0000-0000-0000-000000470301', '00000000-0000-0000-0000-000000470101', '00000000-0000-0000-0000-000000470201', 'primary', '2033-01-01');
insert into public.unit_assignments (unit_id, driver_id, service_date)
values ('00000000-0000-0000-0000-000000470101', '00000000-0000-0000-0000-000000470201', '2033-01-02'),
  ('00000000-0000-0000-0000-000000470101', '00000000-0000-0000-0000-000000470201', '2033-01-03'),
  ('00000000-0000-0000-0000-000000470101', '00000000-0000-0000-0000-000000470201', '2033-01-04'),
  ('00000000-0000-0000-0000-000000470101', '00000000-0000-0000-0000-000000470201', '2033-01-05'),
  ('00000000-0000-0000-0000-000000470101', '00000000-0000-0000-0000-000000470201', '2033-01-06')
on conflict do nothing;

-- The client's due is only there to satisfy the column; the database sets it.
insert into public.remittances (id, unit_id, driver_id, service_date, disposition, amount_due_centavos, idempotency_key)
values
  ('00000000-0000-0000-0000-000000470401', '00000000-0000-0000-0000-000000470101', '00000000-0000-0000-0000-000000470201', '2033-01-02', 'free', 18000, gen_random_uuid()),
  ('00000000-0000-0000-0000-000000470402', '00000000-0000-0000-0000-000000470101', '00000000-0000-0000-0000-000000470201', '2033-01-03', 'returned', 18000, gen_random_uuid()),
  ('00000000-0000-0000-0000-000000470403', '00000000-0000-0000-0000-000000470101', '00000000-0000-0000-0000-000000470201', '2033-01-04', 'overnight_overtime', 18000, gen_random_uuid());

select is((select amount_due_centavos from public.remittances where id = '00000000-0000-0000-0000-000000470401'),
  0::bigint, 'a Free remittance is saved with rental 0');
select is((select array[allowance_centavos, deposit_centavos] from public.remittances where id = '00000000-0000-0000-0000-000000470401'),
  array[0, 0]::bigint[], 'a Free remittance has allowance 0 and deposit 0');
select is((select array[amount_due_centavos, allowance_centavos, deposit_centavos] from public.remittances where id = '00000000-0000-0000-0000-000000470402'),
  array[18000, 4000, -4000]::bigint[], 'a Returned remittance is unchanged: 180.00, allowance 40.00, deposit -40.00');
select is((select array[amount_due_centavos, allowance_centavos] from public.remittances where id = '00000000-0000-0000-0000-000000470403'),
  array[30000, 4000]::bigint[], 'an Overnight / overtime remittance is unchanged: 300.00 and allowance 40.00');

-- Only Free may have a zero rental, and a Free row can't be given one (the lock trigger or the check refuses either way).
select throws_ok($$update public.remittances set amount_due_centavos = 18000 where id = '00000000-0000-0000-0000-000000470401'$$,
  '23514', null, 'a Free remittance cannot be given a rental');
select throws_ok($$update public.remittances set amount_due_centavos = 0 where id = '00000000-0000-0000-0000-000000470402'$$,
  '23514', null, 'a non-Free remittance cannot have a zero rental');
select throws_ok($$update public.remittances set disposition = 'returned' where id = '00000000-0000-0000-0000-000000470401'$$,
  '23514', null, 'a saved Free remittance cannot change its disposition');
select throws_ok($$update public.remittances set allowance_centavos = 4000 where id = '00000000-0000-0000-0000-000000470401'$$,
  '23514', null, 'a saved Free remittance cannot take an allowance');

-- No payment on a Free day.
select throws_ok($$insert into public.remittance_payments (remittance_id, amount_centavos, idempotency_key)
  values ('00000000-0000-0000-0000-000000470401', 100, gen_random_uuid())$$,
  '23514', 'A free day has nothing to remit. No payment can be recorded.', 'a payment on a Free remittance is refused with a plain message');
select is((select count(*)::int from public.remittance_payments where remittance_id = '00000000-0000-0000-0000-000000470401'),
  0, 'no payment row was stored for the Free remittance');
select lives_ok($$insert into public.remittance_payments (remittance_id, amount_centavos, idempotency_key)
  values ('00000000-0000-0000-0000-000000470402', 18000, gen_random_uuid())$$,
  'a Returned remittance still takes its full payment');
select throws_ok($$insert into public.remittance_payments (remittance_id, amount_centavos, idempotency_key)
  values ('00000000-0000-0000-0000-000000470402', 100, gen_random_uuid())$$,
  '23514', null, 'the over-rental rule still applies to Returned');

-- Staff can record Free (FR-014).
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000470002","role":"authenticated"}', true);
set local role authenticated;
select lives_ok($$insert into public.remittances (id, unit_id, driver_id, service_date, disposition, idempotency_key)
  values ('00000000-0000-0000-0000-000000470404', '00000000-0000-0000-0000-000000470101', '00000000-0000-0000-0000-000000470201', '2033-01-05', 'free', gen_random_uuid())$$,
  'approved staff can record a Free remittance');
select throws_ok($$insert into public.remittance_payments (remittance_id, amount_centavos, idempotency_key)
  values ('00000000-0000-0000-0000-000000470404', 100, gen_random_uuid())$$,
  '23514', 'A free day has nothing to remit. No payment can be recorded.', 'staff cannot add a payment to a Free remittance');
reset role;

-- Balances and reports: a Free day owes nothing and adds nothing.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000470001","role":"authenticated"}', true);
set local role authenticated;
select is((select array[outstanding_centavos, unpaid_remittance_count::bigint] from public.driver_outstanding_balances('2033-01-31')
  where driver_id = '00000000-0000-0000-0000-000000470201'),
  array[30000, 1]::bigint[], 'the driver owes only the unpaid Overnight day: the Free day and the paid Returned day add nothing');
select is((select array[rental_centavos, allowance_centavos, remittance_count::bigint]
  from public.report_unit_month_totals('2033-01-01', '2033-01-31') where unit_id = '00000000-0000-0000-0000-000000470101'),
  array[48000, 8000, 4]::bigint[],
  'Free days add 0 rental and 0 allowance to the monthly totals: Returned 180.00 + Overnight 300.00, two allowances of 40.00, four records');
select is((select public.reverse_remittance('00000000-0000-0000-0000-000000470401', 'entered by mistake') is not null),
  true, 'the owner can reverse a Free remittance');
reset role;
select isnt((select deleted_at from public.remittances where id = '00000000-0000-0000-0000-000000470401'),
  null, 'the reversed Free remittance is soft deleted, not removed');

select finish();
rollback;
