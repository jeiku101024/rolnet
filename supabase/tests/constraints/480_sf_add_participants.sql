begin;
select no_plan();

-- Feature 033 (20270102000100_sf_add_participants.sql): sf_add_participants creates a whole batch in one transaction.
-- Driver entries take their name from the driver record; any refused entry rolls the whole batch back.

insert into auth.users (id, email, aud, role)
values ('00000000-0000-0000-0000-000000480001', 'sf-batch-owner@rolnet.test', 'authenticated', 'authenticated');
update public.profiles
set role = 'owner', account_status = 'approved', approved_at = now(), approved_by = user_id
where user_id = '00000000-0000-0000-0000-000000480001';

insert into public.drivers (id, full_name, license_number, license_expiry_date, phone) values
  ('00000000-0000-0000-0000-0000004800d1', 'Batch Driver One', 'L-480-1', current_date + 400, '09170000001'),
  ('00000000-0000-0000-0000-0000004800d2', 'Batch Driver Two', 'L-480-2', current_date + 400, '09170000002'),
  ('00000000-0000-0000-0000-0000004800d3', 'Twin Name', 'L-480-3', current_date + 400, '09170000003'),
  ('00000000-0000-0000-0000-0000004800d4', 'twin name', 'L-480-4', current_date + 400, '09170000004'),
  ('00000000-0000-0000-0000-0000004800d5', 'Already Linked', 'L-480-5', current_date + 400, '09170000005');

select is(has_function_privilege('anon', 'public.sf_add_participants(jsonb)', 'execute'), false, 'anon has no EXECUTE');
select is(has_function_privilege('authenticated', 'public.sf_add_participants(jsonb)', 'execute'), true, 'authenticated has EXECUTE');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000480001","role":"authenticated"}', true);

create temp table sf_n (n int);
grant all on sf_n to authenticated;
insert into sf_n select count(*)::int from public.sf_participants;   -- a database may already hold participants

select public.sf_add_participant('Existing Person', null, null);
select public.sf_add_participant('Already Linked', '00000000-0000-0000-0000-0000004800d5', null);

-- A mixed batch: two drivers and two typed names, in order --------------------------------------------------------------------
create temp table sf_b (ids uuid[]);
grant all on sf_b to authenticated;
insert into sf_b select public.sf_add_participants('[
  {"driver_id":"00000000-0000-0000-0000-0000004800d1"},
  {"name":"  Typed One  "},
  {"driver_id":"00000000-0000-0000-0000-0000004800d2","name":"Ignored Name"},
  {"name":"Typed Two"}
]'::jsonb);
select is(array_length((select ids from sf_b), 1), 4, 'a mixed batch returns four ids');
select is((select array_agg(name order by created_at, name) from public.sf_participants where id = any((select ids from sf_b)::uuid[])),
  array['Batch Driver One', 'Batch Driver Two', 'Typed One', 'Typed Two']::text[], 'names come from the driver record (a sent name is ignored) and typed names are trimmed');
select is((select count(*)::int from public.sf_participants where id = any((select ids from sf_b)::uuid[]) and driver_id is not null), 2, 'two participants are linked to their drivers');
select is((select count(*)::int from public.sf_participants where id = any((select ids from sf_b)::uuid[]) and driver_id is null and notes is null), 2, 'two participants are unlinked and have no notes');
select is((select count(*)::int from public.sf_participants where id = any((select ids from sf_b)::uuid[]) and created_at is not null and updated_at is not null and created_by = '00000000-0000-0000-0000-000000480001'), 4,
  'every new row has timestamps and the actor, like single add');

-- Refused batches create nothing ----------------------------------------------------------------------------------------------
select is((select count(*)::int from public.sf_participants), (select n from sf_n) + 6, 'setup: six participants added so far');

select throws_ok($$select public.sf_add_participants('[]'::jsonb)$$, 'P0001', 'Add at least one person.', 'an empty batch is refused');
select throws_ok($$select public.sf_add_participants((select jsonb_agg(jsonb_build_object('name', 'Bulk ' || g)) from generate_series(1, 51) g))$$,
  'P0001', 'Add at most 50 people at a time.', '51 entries are refused');
select lives_ok($$select public.sf_add_participants((select jsonb_agg(jsonb_build_object('name', 'Fifty ' || g)) from generate_series(1, 50) g))$$, '50 entries are accepted');
select is((select count(*)::int from public.sf_participants), (select n from sf_n) + 56, 'the 50-entry batch added fifty rows');

select throws_ok($$select public.sf_add_participants('[{"name":"Fresh Name"},{"name":"fresh name"}]'::jsonb)$$,
  'P0001', 'fresh name appears more than once in the list.', 'a repeat inside the list is refused');
select is((select count(*)::int from public.sf_participants where name_key = 'fresh name'), 0, 'the repeat batch created nothing, not even the first entry');

select throws_ok($$select public.sf_add_participants('[{"name":"Brand New"},{"name":"existing person"}]'::jsonb)$$,
  'P0001', 'A participant named existing person already exists.', 'an existing participant name is refused');
select is((select count(*)::int from public.sf_participants where name_key = 'brand new'), 0, 'the batch with an existing name created nothing');

select throws_ok($$select public.sf_add_participants('[{"driver_id":"00000000-0000-0000-0000-0000004800d5"}]'::jsonb)$$,
  'P0001', 'Already Linked is already a participant.', 'a driver who is already a participant is refused and named');

select throws_ok($$select public.sf_add_participants('[{"driver_id":"00000000-0000-0000-0000-0000004800d3"},{"driver_id":"00000000-0000-0000-0000-0000004800d4"}]'::jsonb)$$,
  'P0001', 'Two drivers are named twin name. Rename one in Drivers first.', 'two drivers with the same name are refused');

select throws_ok($$select public.sf_add_participants('[{"driver_id":"00000000-0000-0000-0000-0000004800d3"},{"driver_id":"00000000-0000-0000-0000-0000004800d3"}]'::jsonb)$$,
  'P0001', 'Twin Name appears more than once in the list.', 'the same driver twice is refused');

select throws_ok($$select public.sf_add_participants('[{"name":"TWIN NAME"}]'::jsonb)$$,
  'P0001', 'Pick TWIN NAME from the driver list instead.', 'a typed name equal to an available driver name is refused');
select throws_ok($$select public.sf_add_participants('[{"driver_id":"00000000-0000-0000-0000-0000004800d3"},{"name":"twin name"}]'::jsonb)$$,
  'P0001', 'Pick twin name from the driver list instead.', 'a typed name equal to a driver already in the list is refused');

select throws_ok($$select public.sf_add_participants('[{"driver_id":"00000000-0000-0000-0000-0000004800ff"}]'::jsonb)$$,
  'P0002', 'This driver was not found.', 'an unknown driver is refused');
select throws_ok($$select public.sf_add_participants('[{"name":"   "}]'::jsonb)$$,
  'P0001', 'Enter a name of 1 to 120 characters.', 'a blank name is refused');

-- An unapproved user is refused -------------------------------------------------------------------------------------------------
reset role;
insert into auth.users (id, email, aud, role)
values ('00000000-0000-0000-0000-000000480002', 'sf-batch-pending@rolnet.test', 'authenticated', 'authenticated');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000480002","role":"authenticated"}', true);
select throws_ok($$select public.sf_add_participants('[{"name":"Nobody"}]'::jsonb)$$);

select * from finish();
rollback;
