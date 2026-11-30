-- Feature 023 (specs/023-whole-peso-interest-shares): whole-peso interest shares.
--
-- Replaces sf_distribute_interest (same signature, so grants stay) so the Interest fund is shared in whole pesos that
-- add up exactly to the fund:
--   1. P = whole pesos in the fund (floor(fund / 100)); S = the ticked participants' savings.
--   2. Each participant gets floor(P x savings / S) pesos; the pesos still unassigned go one each to the participants
--      who lost the most to rounding down (ties: larger savings, then name by `collate "C"`, then id).
--   3. The centavos under one peso (fund mod 100) go to the largest saver (same tie order), so the shares equal the
--      fund and nothing is left in it.
-- The name order is plain character code so lib/sinking-fund/rules.ts (proportionalShares) picks the same people
-- (spec FR-013). Distributions already made are not touched.

create or replace function public.sf_distribute_interest(p_date date, p_participants uuid[], p_notes text, p_key uuid, p_expected_total bigint default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  dist_id uuid;
  ids uuid[];
  n integer;
  available bigint;
  overall bigint := 0;
  total bigint := 0;
  share bigint;
  pesos bigint;
  leftover bigint;
  share_ids uuid[];
  share_amounts bigint[];
  rec record;
  offenders text;
  offender_count integer;
  late_name text;
  late_date date;
begin
  perform public.require_owner();
  perform public.sf_lock();
  if p_key is not null then
    select id into dist_id from public.sf_distributions where idempotency_key = p_key;
    if dist_id is not null then return dist_id; end if;
  end if;
  perform public.sf_check_date(p_date);
  select coalesce(array_agg(distinct x), '{}') into ids from unnest(coalesce(p_participants, '{}')) as x;
  n := coalesce(array_length(ids, 1), 0);
  if n = 0 then
    raise exception using errcode = 'P0001', message = 'Tick at least one participant.';
  end if;
  if (select count(*) from public.sf_participants where id = any(ids) and archived_at is null and deleted_at is null) <> n then
    raise exception using errcode = 'P0001', message = 'Only active participants can receive a share.';
  end if;

  -- The date cannot be before the latest activity of a ticked participant (spec FR-048).
  select p.name, max(t.tx_date) into late_name, late_date
  from public.sf_transactions t join public.sf_participants p on p.id = t.participant_id
  where t.participant_id = any(ids) and t.voided_at is null
  group by p.id, p.name
  having max(t.tx_date) > p_date
  order by max(t.tx_date) desc, p.name
  limit 1;
  if late_name is not null then
    raise exception using errcode = 'P0001',
      message = format('The distribution date cannot be before %s, when %s last had activity.', public.sf_date_text(late_date), late_name);
  end if;

  -- A close is refused while a ticked participant has an Open or Overdue loan (spec FR-034).
  select string_agg(x.name, ', ' order by x.name), count(*) into offenders, offender_count
  from (select distinct p.name from public.sf_loans_v l join public.sf_participants p on p.id = l.participant_id
        where l.participant_id = any(ids) and l.status = 'open') x;
  if offender_count > 0 then
    raise exception using errcode = 'P0001',
      message = case when offender_count = 1
        then format('%s still has an unpaid loan. Pay it or mark it as a withdrawal first.', offenders)
        else format('%s still have unpaid loans. Pay each loan or mark it as a withdrawal first.', offenders) end;
  end if;

  available := public.sf_fund_total(p_date);
  if available <= 0 then
    raise exception using errcode = 'P0001', message = 'There is no interest to distribute on this date.';
  end if;
  for rec in select public.sf_savings_total(x, p_date) as savings from unnest(ids) as x loop
    overall := overall + rec.savings;
  end loop;
  if overall <= 0 then
    raise exception using errcode = 'P0001', message = 'No ticked participant has savings.';
  end if;

  -- Whole-peso shares (feature 023). pesos = whole pesos in the fund, leftover = the centavos under one peso.
  pesos := available / 100;
  leftover := available % 100;
  select array_agg(x.id), array_agg(x.share)
  into share_ids, share_amounts
  from (
    with s as (
      select p.id, p.name, public.sf_savings_total(p.id, p_date) as savings
      from public.sf_participants p where p.id = any(ids)
    ), q as (
      select s.id, s.name, s.savings,
             div(pesos::numeric * s.savings, overall::numeric) as base,
             mod(pesos::numeric * s.savings, overall::numeric) as frac
      from s where s.savings > 0
    ), ranked as (
      select q.id, q.base,
             row_number() over (order by q.frac desc, q.savings desc, q.name collate "C", q.id) as rk,
             pesos - sum(q.base) over () as extra
      from q
    ), largest as (
      select s.id, row_number() over (order by s.savings desc, s.name collate "C", s.id) as lk
      from s where s.savings > 0
    )
    select s.id,
           (coalesce(r.base, 0) * 100
            + case when r.rk <= r.extra then 100 else 0 end
            + case when l.lk = 1 then leftover else 0 end)::bigint as share
    from s
    left join ranked r on r.id = s.id
    left join largest l on l.id = s.id
  ) x;
  select coalesce(sum(a), 0) into total from unnest(share_amounts) as a;
  if p_expected_total is not null and p_expected_total <> total then
    raise exception using errcode = 'P0001', message = 'The figures changed. Review them and confirm again.';
  end if;

  insert into public.sf_distributions (dist_date, available_before_centavos, per_participant_centavos, participant_count, total_distributed_centavos, remainder_centavos, notes, idempotency_key)
  values (p_date, available, null, n, total, available - total, nullif(btrim(coalesce(p_notes, '')), ''), p_key)
  returning id into dist_id;

  for rec in
    select p.id, p.name, public.sf_savings_total(p.id, p_date) as savings
    from public.sf_participants p where p.id = any(ids) order by p.name
  loop
    share := share_amounts[array_position(share_ids, rec.id)];
    insert into public.sf_distribution_participants (distribution_id, participant_id, participant_name, savings_before_centavos, share_centavos, ended_total_centavos)
    values (dist_id, rec.id, rec.name, rec.savings, share, rec.savings + share);
    if share > 0 then
      insert into public.sf_transactions (participant_id, type, amount_centavos, tx_date, distribution_id)
      values (rec.id, 'interest_share', share, p_date, dist_id);
    end if;
    if rec.savings + share > 0 then
      insert into public.sf_transactions (participant_id, type, amount_centavos, tx_date, distribution_id, notes)
      values (rec.id, 'cycle_close', rec.savings + share, p_date, dist_id, 'Year-end close');
    end if;
  end loop;

  for rec in select x as id from unnest(ids) as x loop
    perform public.sf_assert_participant_timeline(rec.id);
  end loop;
  perform public.sf_assert_fund_timeline();
  perform public.write_audit_event('sf_distributions', dist_id, 'insert', jsonb_build_object(
    'participants', n, 'total_centavos', total, 'remainder_centavos', available - total,
    'shares', (select jsonb_agg(jsonb_build_object('participant_id', participant_id, 'share_centavos', share_centavos, 'ended_total_centavos', ended_total_centavos))
               from public.sf_distribution_participants where distribution_id = dist_id)));
  return dist_id;
end;
$$;
