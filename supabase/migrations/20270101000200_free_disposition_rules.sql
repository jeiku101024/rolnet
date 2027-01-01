-- Feature 031 (specs/031-free-disposition), migration 2 of 2: the rules for a Free remittance.
--
-- * Rental due is 0 for Free, so the column check becomes >= 0, and a paired check ties a zero rental to
--   the Free disposition in both directions (only Free may be 0; every Free row must be 0).
-- * validate_remittance() sets the due (Free 0, Overnight 30000, otherwise 18000); the client value only
--   satisfies the column. Body copied from 20261101000300, only the due line changed.
-- * remittances_set_deposit() stores a 0 allowance for Free on insert, so its deposit is 0. Body copied
--   from 20261103000300, only the insert line changed.
-- * validate_remittance_payment() refuses any payment against a Free remittance with a plain message
--   (the over-rental rule would say "can't exceed ₱0.00"). Body copied from 20261031000200, plus the
--   Free test after the unapproved-user early return.
--
-- Earlier migrations are already pushed and are not edited. Existing rows all have due 18000 or 30000 and
-- a non-Free disposition, so both checks hold for them.

alter table public.remittances drop constraint remittances_amount_due_centavos_check;
alter table public.remittances add constraint remittances_amount_due_centavos_check check (amount_due_centavos >= 0);
alter table public.remittances add constraint remittances_free_due_check
  check ((disposition = 'free') = (amount_due_centavos = 0));

create or replace function public.validate_remittance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  unit_row public.units;
  daily public.unit_assignments;
  status_then public.unit_status;
begin
  -- BEFORE triggers run before RLS: an unapproved signed-in user gets no rule message; the insert
  -- policy rejects the row (same pattern as 20261031000200).
  if auth.uid() is not null and not public.is_approved_user() then
    return new;
  end if;
  if new.assignment_id is not null then
    raise exception using errcode = '23514', message = 'Driver assignments are now recorded per day on the Units page.';
  end if;
  select * into unit_row from public.units where id = new.unit_id;
  if unit_row.id is null or unit_row.deleted_at is not null or unit_row.archived then
    raise exception using errcode = '23514', message = 'This unit is archived.';
  end if;
  if (unit_row.created_at at time zone 'Asia/Manila')::date > new.service_date then
    raise exception using errcode = '23514', message = 'This unit wasn''t in the fleet on this date.';
  end if;
  status_then := public.unit_status_on(new.unit_id, new.service_date);
  if status_then in ('in_repair', 'retired') then
    raise exception using errcode = '23514',
      message = format('This unit is %s on this date. No remittance for this date.',
        case status_then when 'in_repair' then 'In repair' else 'Retired' end);
  end if;
  select * into daily from public.unit_assignments
  where unit_id = new.unit_id and service_date = new.service_date and deleted_at is null;
  if daily.id is null then
    raise exception using errcode = '23514', message = 'Assign a driver to this unit for this date first.';
  end if;
  if daily.driver_id <> new.driver_id then
    raise exception using errcode = '23514', message = 'This unit is assigned to another driver on this date. Reload the page.';
  end if;
  new.unit_assignment_id := daily.id;
  new.amount_due_centavos := case new.disposition when 'free' then 0 when 'overnight_overtime' then 30000 else 18000 end;
  return new;
end;
$$;

create or replace function public.remittances_set_deposit()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    new.allowance_centavos := case when new.disposition = 'free' then 0 else 4000 end;
  end if;
  new.deposit_centavos := coalesce((
    select sum(p.amount_centavos) from public.remittance_payments p
    where p.remittance_id = new.id and p.deleted_at is null
  ), 0) - new.allowance_centavos;
  return new;
end;
$$;

create or replace function public.validate_remittance_payment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  rental bigint;
  kind public.remittance_disposition;
  others bigint;
begin
  if auth.uid() is not null and not public.is_approved_user() then
    return new;
  end if;

  select amount_due_centavos, disposition into rental, kind from public.remittances
  where id = new.remittance_id and deleted_at is null
  for update;
  if not found then
    raise exception using errcode = '23514', message = 'Payment requires an active remittance';
  end if;
  if kind = 'free' and new.deleted_at is null then
    raise exception using errcode = '23514', message = 'A free day has nothing to remit. No payment can be recorded.';
  end if;

  if new.deleted_at is null and (
    tg_op = 'INSERT'
    or old.deleted_at is not null
    or new.amount_centavos is distinct from old.amount_centavos
    or new.remittance_id is distinct from old.remittance_id
  ) then
    select coalesce(sum(amount_centavos), 0) into others from public.remittance_payments
    where remittance_id = new.remittance_id and deleted_at is null and id is distinct from new.id;
    if others + new.amount_centavos > rental then
      raise exception using errcode = '23514',
        message = format('Payment can''t exceed the rental of ₱%s. At most ₱%s more can be recorded.',
          to_char(rental / 100.0, 'FM999,999,990.00'),
          to_char(greatest(rental - others, 0) / 100.0, 'FM999,999,990.00'));
    end if;
  end if;
  return new;
end;
$$;

-- create or replace keeps the earlier grants; restate the rule for the three functions.
revoke execute on function public.validate_remittance() from public, anon, authenticated;
revoke all on function public.remittances_set_deposit() from public, anon, authenticated;
revoke execute on function public.validate_remittance_payment() from public, anon, authenticated;
