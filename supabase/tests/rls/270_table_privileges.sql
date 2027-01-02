begin;

select plan(10);

-- The API roles hold the table privileges the app needs (migration 20270102000400).
select ok(has_table_privilege('service_role', 'public.profiles', 'select'), 'service_role reads profiles');
select ok(has_table_privilege('service_role', 'public.superadmin_login_throttle', 'select'), 'service_role reads the login throttle table');
select ok(has_table_privilege('authenticated', 'public.profiles', 'select'), 'authenticated reads profiles');
select ok(has_table_privilege('authenticated', 'public.expenses', 'insert'), 'authenticated inserts expenses');
select ok(has_table_privilege('authenticated', 'public.audit_events', 'insert'), 'authenticated appends audit events');

-- Deliberate restrictions stay in place.
select ok(not has_table_privilege('authenticated', 'public.audit_events', 'update'), 'audit events are not updatable');
select ok(not has_table_privilege('authenticated', 'public.audit_events', 'delete'), 'audit events are not deletable');
select ok(not has_table_privilege('authenticated', 'public.superadmin_login_throttle', 'select'), 'authenticated cannot read the login throttle table');
select ok(not has_table_privilege('authenticated', 'public.profiles', 'truncate'), 'authenticated cannot truncate profiles');
select ok(not has_table_privilege('anon', 'public.profiles', 'select'), 'anon has no table access');

select * from finish();
rollback;
