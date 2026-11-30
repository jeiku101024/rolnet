begin;
select no_plan();

-- Feature 023 (20261130000100_sf_whole_peso_shares.sql): shares of the Interest fund are whole pesos that add up to
-- the whole fund. The extra pesos go to the largest rounding losses, then larger savings, then name (plain character
-- code), and leftover centavos go to the largest saver. Dates are relative to sf_today().
-- (select id from sf_t where k = 'k') expands to the id saved under that key in the temp table sf_t.

insert into auth.users (id, email, aud, role)
values ('00000000-0000-0000-0000-000000460001', 'sf-whole-owner@rolnet.test', 'authenticated', 'authenticated');
update public.profiles
set role = 'owner', account_status = 'approved', approved_at = now(), approved_by = user_id
where user_id = '00000000-0000-0000-0000-000000460001';

create temp table sf_t (k text primary key, id uuid);
grant all on sf_t to authenticated;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000460001","role":"authenticated"}', true);

-- Participants and savings: five equal savers of ₱1,000, one with none, and one who supplies the interest ------------------
insert into sf_t select 'src', public.sf_add_participant('Src', null, null);
insert into sf_t select 'aa', public.sf_add_participant('Aa', null, null);
insert into sf_t select 'bb', public.sf_add_participant('Bb', null, null);
insert into sf_t select 'cc', public.sf_add_participant('Cc', null, null);          -- no savings
insert into sf_t select 'zoe_up', public.sf_add_participant('Zoe', null, null);
insert into sf_t select 'beth', public.sf_add_participant('Beth', null, null);
insert into sf_t select 'alvaro', public.sf_add_participant('Álvaro', null, null);
insert into sf_t select k || '_dep', public.sf_record_deposit(id, public.sf_today() - 20, 100000, null, null)
  from sf_t where k in ('aa', 'bb', 'zoe_up', 'beth', 'alvaro');
insert into sf_t select 'src_dep', public.sf_record_deposit((select id from sf_t where k = 'src'), public.sf_today() - 40, 1000000, null, null);
insert into sf_t select 'loan1', public.sf_record_loan((select id from sf_t where k = 'src'), public.sf_today() - 35, 200000, null, null);
insert into sf_t select 'pay1', public.sf_record_payment((select id from sf_t where k = 'loan1'), public.sf_today() - 30, 210000, null, null, null);
select is((select interest_available_centavos from public.sf_fund_summary()), 10000::bigint, 'setup: the Interest fund holds ₱100.00');

-- A: ₱100 among three equal savers: ₱34, ₱33, ₱33 (the extra peso goes to the first name) ---------------------------------
insert into sf_t select 'dist_a', public.sf_distribute_interest(public.sf_today() - 1,
  array[(select id from sf_t where k = 'aa'), (select id from sf_t where k = 'bb'), (select id from sf_t where k = 'zoe_up')], null, null, 10000);
select is((select array_agg(share_centavos order by participant_name) from public.sf_distribution_participants where distribution_id = (select id from sf_t where k = 'dist_a')),
  array[3400, 3300, 3300]::bigint[], 'A: ₱34, ₱33, and ₱33');
select is((select array[available_before_centavos, total_distributed_centavos, remainder_centavos] from public.sf_distributions where id = (select id from sf_t where k = 'dist_a')),
  array[10000, 10000, 0]::bigint[], 'A: the shares equal the fund and nothing stays in it');
select is((select sum(amount_centavos)::bigint from public.sf_transactions where distribution_id = (select id from sf_t where k = 'dist_a') and type = 'interest_share'),
  10000::bigint, 'A: the interest share rows add up to the fund');
select is((select count(*)::int from public.sf_distribution_participants where distribution_id = (select id from sf_t where k = 'dist_a') and share_centavos % 100 <> 0), 0,
  'A: every share is a whole peso');
select is((select interest_available_centavos from public.sf_fund_summary()), 0::bigint, 'A: the Interest fund is empty');
select lives_ok($$select public.sf_void_distribution((select id from sf_t where k = 'dist_a'), 'testing', (select updated_at from public.sf_distributions where id = (select id from sf_t where k = 'dist_a')))$$,
  'A: voiding restores the fund');
select is((select interest_available_centavos from public.sf_fund_summary()), 10000::bigint, 'A: the fund is back to ₱100.00');

-- B: a total that differs from what the owner saw is refused ----------------------------------------------------------------
select throws_ok($$select public.sf_distribute_interest(public.sf_today() - 1, array[(select id from sf_t where k = 'aa'), (select id from sf_t where k = 'bb')], null, null, 9999)$$,
  'P0001', 'The figures changed. Review them and confirm again.', 'B: an expected total different from the fund is refused');

-- C: names compare by plain character code (Beth, Zoe, then Álvaro), not by locale --------------------------------------------
insert into sf_t select 'dist_c', public.sf_distribute_interest(public.sf_today() - 1,
  array[(select id from sf_t where k = 'zoe_up'), (select id from sf_t where k = 'beth'), (select id from sf_t where k = 'alvaro')], null, null, 10000);
select is((select array_agg(share_centavos order by participant_name collate "C") from public.sf_distribution_participants where distribution_id = (select id from sf_t where k = 'dist_c')),
  array[3400, 3300, 3300]::bigint[], 'C: the extra peso goes to "Beth", the first name by character code, though a locale order would pick Álvaro');
select lives_ok($$select public.sf_void_distribution((select id from sf_t where k = 'dist_c'), 'testing', (select updated_at from public.sf_distributions where id = (select id from sf_t where k = 'dist_c')))$$,
  'C: voided');

-- D: a participant with no savings gets nothing and no transaction ---------------------------------------------------------
insert into sf_t select 'dist_d', public.sf_distribute_interest(public.sf_today() - 1,
  array[(select id from sf_t where k = 'aa'), (select id from sf_t where k = 'bb'), (select id from sf_t where k = 'cc')], null, null, 10000);
select is((select array_agg(share_centavos order by participant_name) from public.sf_distribution_participants where distribution_id = (select id from sf_t where k = 'dist_d')),
  array[5000, 5000, 0]::bigint[], 'D: ₱50, ₱50, and ₱0 for the participant with no savings');
select is((select count(*)::int from public.sf_transactions where distribution_id = (select id from sf_t where k = 'dist_d') and type = 'interest_share' and participant_id = (select id from sf_t where k = 'cc')), 0,
  'D: no interest share row for a ₱0 share');
select lives_ok($$select public.sf_void_distribution((select id from sf_t where k = 'dist_d'), 'testing', (select updated_at from public.sf_distributions where id = (select id from sf_t where k = 'dist_d')))$$,
  'D: voided');

-- E: a fund with centavos: ₱100.50 between two equal savers; the leftover ₱0.50 goes to the first name ---------------------
insert into sf_t select 'loan2', public.sf_record_loan((select id from sf_t where k = 'src'), public.sf_today() - 5, 10000, null, null);
insert into sf_t select 'pay2', public.sf_record_payment((select id from sf_t where k = 'loan2'), public.sf_today() - 4, 10050, 50, null, null);
select is((select interest_available_centavos from public.sf_fund_summary()), 10050::bigint, 'E: setup: the fund holds ₱100.50');
insert into sf_t select 'dist_e', public.sf_distribute_interest(public.sf_today() - 1,
  array[(select id from sf_t where k = 'aa'), (select id from sf_t where k = 'bb')], null, null, 10050);
select is((select array_agg(share_centavos order by participant_name) from public.sf_distribution_participants where distribution_id = (select id from sf_t where k = 'dist_e')),
  array[5050, 5000]::bigint[], 'E: the leftover centavos go to the largest saver, first name on a tie');
select is((select array[total_distributed_centavos, remainder_centavos] from public.sf_distributions where id = (select id from sf_t where k = 'dist_e')), array[10050, 0]::bigint[],
  'E: the whole fund is distributed');
select is((select interest_available_centavos from public.sf_fund_summary()), 0::bigint, 'E: the Interest fund is empty');

select * from finish();
rollback;
