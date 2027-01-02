-- Feature 038 (specs/038-backdated-unit-visibility): a unit's "In service from" date.
--
-- A unit used to exist on the daily views only from the fleet day its row was created
-- (units.created_at, feature 010 FR-011a). That is the wrong date for a unit that was already
-- running when it was typed in. units.in_service_from says when it really started; the owner can
-- edit it, and the three rules that compared created_at now compare it instead.
--
-- * units.in_service_from: backfilled from created_at (Manila) so nothing changes for existing units.
-- * validate_unit_in_service_from(): never in the future; never later than the unit's earliest record.
-- * validate_unit_assignment() and validate_remittance(): created_at check becomes in_service_from.
--   Bodies copied from 20261102000100 and 20270101000200; only that check changed.
-- * set_units_in_service_from(): owner-only one-time bulk action (preview or apply).
--
-- Earlier migrations are already pushed and are not edited.

alter table public.units add column in_service_from date;

-- Backfill without touching updated_at, updated_by, the status history or the business audit trail,
-- so open edit forms (which check updated_at) keep working.
alter table public.units disable trigger user;
update public.units set in_service_from = (created_at at time zone 'Asia/Manila')::date;
alter table public.units enable trigger user;

alter table public.units alter column in_service_from set not null;
alter table public.units alter column in_service_from set default ((now() at time zone 'Asia/Manila')::date);

-- Validation --------------------------------------------------------------------------------------

create or replace function public.validate_unit_in_service_from()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  earliest date;
begin
  -- BEFORE triggers run before RLS: an unapproved signed-in user gets no rule message; the
  -- insert/update policy rejects the row.
  if auth.uid() is not null and not public.is_approved_user() then
    return new;
  end if;
  if new.in_service_from > (now() at time zone 'Asia/Manila')::date then
    raise exception using errcode = '23514', message = 'A unit can''t start in the future.';
  end if;
  if tg_op = 'UPDATE' and new.in_service_from is distinct from old.in_service_from then
    select min(d) into earliest from (
      select service_date as d from public.unit_assignments where unit_id = new.id and deleted_at is null
      union all
      select service_date from public.remittances where unit_id = new.id and deleted_at is null
    ) records;
    if earliest is not null and earliest < new.in_service_from then
      raise exception using errcode = '23514',
        message = format('This unit already has a record on %s. Pick that date or earlier.', to_char(earliest, 'Mon FMDD, YYYY'));
    end if;
  end if;
  return new;
end;
$$;

create trigger units_validate_in_service_from before insert or update of in_service_from on public.units
  for each row execute function public.validate_unit_in_service_from();

revoke execute on function public.validate_unit_in_service_from() from public, anon, authenticated;

-- Assignments: same as 20261102000100, in_service_from replaces created_at -------------------------

create or replace function public.validate_unit_assignment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  unit_row public.units;
  driver_row public.drivers;
  status_then public.unit_status;
begin
  if auth.uid() is not null and not public.is_approved_user() then
    return new;
  end if;
  if tg_op = 'UPDATE' then
    if exists (
      select 1 from public.remittances
      where unit_id = old.unit_id and service_date = old.service_date and deleted_at is null
    ) then
      raise exception using errcode = '23514',
        message = 'A remittance is already recorded for this day. The assignment can''t be changed.';
    end if;
    if new.unit_id is distinct from old.unit_id or new.service_date is distinct from old.service_date then
      raise exception using errcode = '23514',
        message = 'An assignment''s unit and date can''t change. Release it and save a new one.';
    end if;
  end if;

  if new.deleted_at is not null then
    return new;
  end if;

  select * into unit_row from public.units where id = new.unit_id;
  if unit_row.id is null or unit_row.deleted_at is not null or unit_row.archived then
    raise exception using errcode = '23514', message = 'This unit is archived. Restore it to assign a driver.';
  end if;
  if unit_row.in_service_from > new.service_date then
    raise exception using errcode = '23514', message = 'This unit wasn''t in the fleet on this date.';
  end if;
  status_then := public.unit_status_on(new.unit_id, new.service_date);
  if status_then in ('in_repair', 'retired') then
    raise exception using errcode = '23514',
      message = format('This unit is %s on this date. Set it to Active to assign a driver.',
        case status_then when 'in_repair' then 'In repair' else 'Retired' end);
  end if;

  select * into driver_row from public.drivers where id = new.driver_id;
  if driver_row.id is null or driver_row.deleted_at is not null or not driver_row.is_active
     or driver_row.license_expiry_date < new.service_date then
    raise exception using errcode = '23514',
      message = 'This driver can''t be assigned on this date. Check that they''re active and their licence is valid.';
  end if;
  if public.driver_absent_on(new.driver_id, new.service_date) then
    raise exception using errcode = '23514', message = 'This driver is absent on this date. Choose another driver.';
  end if;
  return new;
end;
$$;

revoke execute on function public.validate_unit_assignment() from public, anon, authenticated;

-- Remittances: same as 20270101000200, in_service_from replaces created_at --------------------------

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
  if unit_row.in_service_from > new.service_date then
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

revoke execute on function public.validate_remittance() from public, anon, authenticated;

-- Bulk action ---------------------------------------------------------------------------------------
-- Sets one start date on every non-archived unit. A unit whose earliest record is before the date is
-- skipped and listed. p_apply false only reports what would happen. Updates go through the normal
-- units triggers, so each change is validated and audited like a single edit.

create or replace function public.set_units_in_service_from(p_date date, p_apply boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  u record;
  earliest date;
  changed integer := 0;
  unchanged integer := 0;
  skipped jsonb := '[]'::jsonb;
begin
  perform public.require_owner();
  if p_date is null then
    raise exception using errcode = '22023', message = 'Pick a start date.';
  end if;
  if p_date > (now() at time zone 'Asia/Manila')::date then
    raise exception using errcode = '23514', message = 'A unit can''t start in the future.';
  end if;
  for u in
    select id, name, in_service_from from public.units
    where deleted_at is null and not archived
    order by name
  loop
    if u.in_service_from = p_date then
      unchanged := unchanged + 1;
      continue;
    end if;
    select min(d) into earliest from (
      select service_date as d from public.unit_assignments where unit_id = u.id and deleted_at is null
      union all
      select service_date from public.remittances where unit_id = u.id and deleted_at is null
    ) records;
    if earliest is not null and earliest < p_date then
      skipped := skipped || jsonb_build_object('unit_id', u.id, 'name', u.name, 'earliest_record', earliest);
      continue;
    end if;
    if p_apply then
      update public.units set in_service_from = p_date where id = u.id;
    end if;
    changed := changed + 1;
  end loop;
  return jsonb_build_object('changed', changed, 'unchanged', unchanged, 'skipped', skipped);
end;
$$;

revoke execute on function public.set_units_in_service_from(date, boolean) from public, anon;
grant execute on function public.set_units_in_service_from(date, boolean) to authenticated;
