begin;
select plan(22);

-- Feature 035: accounts created by the super admin (auth user with admin-only app_metadata) become approved
-- profiles in the same insert; public sign-up cannot do that; the login throttle is service-role only.

-- An account created the way the Auth admin API creates it.
insert into auth.users (id, email, aud, role, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000260001', 'sa-owner@rolnet.test', 'authenticated', 'authenticated',
   '{"provisioned_by":"super_admin","provisioned_role":"owner"}', '{"display_name":"Super Admin Owner"}'),
  ('00000000-0000-0000-0000-000000260002', 'sa-staff@rolnet.test', 'authenticated', 'authenticated',
   '{"provisioned_by":"super_admin","provisioned_role":"staff"}', '{"display_name":"Super Admin Staff"}'),
  -- A public sign-up that puts the same keys in user_metadata, which anyone can set.
  ('00000000-0000-0000-0000-000000260003', 'sa-sneaky@rolnet.test', 'authenticated', 'authenticated',
   '{}', '{"display_name":"Sneaky","provisioned_by":"super_admin","provisioned_role":"owner"}'),
  -- An unknown role in app_metadata is not honoured.
  ('00000000-0000-0000-0000-000000260004', 'sa-bad@rolnet.test', 'authenticated', 'authenticated',
   '{"provisioned_by":"super_admin","provisioned_role":"admin"}', '{}');

select is(
  (select row(role, account_status, provisioned_by_super_admin, approved_by is null, approved_at is not null)::text
   from public.profiles where user_id = '00000000-0000-0000-0000-000000260001'),
  '(owner,approved,t,t,t)', 'a provisioned owner is an approved owner with no approving user');
select is(
  (select row(role, account_status, provisioned_by_super_admin)::text from public.profiles where user_id = '00000000-0000-0000-0000-000000260002'),
  '(staff,approved,t)', 'a provisioned staff account is approved staff');
select is(
  (select row(role, account_status, provisioned_by_super_admin)::text from public.profiles where user_id = '00000000-0000-0000-0000-000000260003'),
  '(staff,pending,f)', 'the same keys in user_metadata are ignored: still pending staff');
select is(
  (select row(role, account_status, provisioned_by_super_admin)::text from public.profiles where user_id = '00000000-0000-0000-0000-000000260004'),
  '(staff,pending,f)', 'an unknown provisioned role is ignored');

select throws_ok(
  $$update public.profiles set account_status = 'approved', approved_at = now() where user_id = '00000000-0000-0000-0000-000000260003'$$,
  '23514', null, 'approval without an approver is still refused for ordinary accounts');

-- Audit: the creation is recorded with no acting user and the provisioned marker, and never a password.
select is(
  (select count(*)::int from public.audit_events
   where entity_type = 'profiles' and entity_id = '00000000-0000-0000-0000-000000260001' and action = 'insert'
     and actor_user_id is null and changed_fields -> 'after' ->> 'provisioned_by_super_admin' = 'true'),
  1, 'the creation is audited with a null actor and the provisioned marker');
select is(
  (select count(*)::int from public.audit_events
   where entity_id = '00000000-0000-0000-0000-000000260001' and changed_fields::text ilike '%password%'),
  0, 'no password appears in the audit row');

-- The last approved owner is still protected (a provisioned owner counts as one).
select lives_ok(
  $$update public.profiles set display_name = 'Renamed Owner' where user_id = '00000000-0000-0000-0000-000000260001'$$,
  'a provisioned profile can be edited like any other');

-- Throttle: service-role only.
select ok(not has_function_privilege('authenticated', 'public.superadmin_throttle_status(text)', 'execute'), 'authenticated cannot run throttle_status');
select ok(not has_function_privilege('anon', 'public.superadmin_throttle_fail(text, integer)', 'execute'), 'anon cannot run throttle_fail');
select ok(has_function_privilege('service_role', 'public.superadmin_throttle_reset(text)', 'execute'), 'service_role can run throttle_reset');
select ok(
  (select bool_and(pg_get_functiondef(oid) like '%service_role%')
   from pg_proc where proname in ('superadmin_throttle_status', 'superadmin_throttle_fail', 'superadmin_throttle_reset') and pronamespace = 'public'::regnamespace),
  'every throttle function checks its caller');

select is(public.superadmin_throttle_status('test-key'), false, 'an unknown key is not locked');
select public.superadmin_throttle_fail('test-key', 3);
select public.superadmin_throttle_fail('test-key', 3);
select is(public.superadmin_throttle_status('test-key'), false, 'two failures below the limit of three do not lock');
select public.superadmin_throttle_fail('test-key', 3);
select is(public.superadmin_throttle_status('test-key'), true, 'the third failure locks');
select public.superadmin_throttle_reset('test-key');
select is(public.superadmin_throttle_status('test-key'), false, 'a reset clears the lock');

set local role authenticated;
select throws_ok($$select * from public.superadmin_login_throttle$$, '42501', null, 'authenticated cannot read the throttle table');
reset role;

-- The real Auth admin API inserts the user first and writes app_metadata in a later UPDATE.
insert into auth.users (id, email, aud, role, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000260010', 'sa-late-owner@rolnet.test', 'authenticated', 'authenticated', '{"display_name":"Late Owner"}'),
  ('00000000-0000-0000-0000-000000260011', 'sa-late-sneaky@rolnet.test', 'authenticated', 'authenticated', '{"display_name":"Late Sneaky"}');
update auth.users set raw_app_meta_data = '{"provisioned_by":"super_admin","provisioned_role":"owner"}'
where id = '00000000-0000-0000-0000-000000260010';
update auth.users set raw_user_meta_data = '{"provisioned_by":"super_admin","provisioned_role":"owner"}'
where id = '00000000-0000-0000-0000-000000260011';

select is(
  (select row(role, account_status, provisioned_by_super_admin, approved_by is null)::text from public.profiles where user_id = '00000000-0000-0000-0000-000000260010'),
  '(owner,approved,t,t)', 'app_metadata written after the insert promotes the pending profile to an approved owner');
select is(
  (select row(role, account_status, provisioned_by_super_admin)::text from public.profiles where user_id = '00000000-0000-0000-0000-000000260011'),
  '(staff,pending,f)', 'user_metadata written later promotes nothing');
select is(
  (select count(*)::int from public.audit_events where entity_type = 'profiles' and entity_id = '00000000-0000-0000-0000-000000260010'
     and actor_user_id is null and changed_fields -> 'after' ->> 'provisioned_by_super_admin' = 'true'),
  1, 'the promotion is audited with no acting user');

-- An approved profile is never touched by a later metadata write, and the function cannot be called directly.
update auth.users set raw_app_meta_data = raw_app_meta_data where id = '00000000-0000-0000-0000-000000260001';
select is((select role::text from public.profiles where user_id = '00000000-0000-0000-0000-000000260001'), 'owner', 'touching app_metadata on an already provisioned account changes nothing');
select ok(not has_function_privilege('authenticated', 'public.promote_provisioned_user()', 'execute'), 'authenticated cannot call the promotion trigger function');

select finish();
rollback;
