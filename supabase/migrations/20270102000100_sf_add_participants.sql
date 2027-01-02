-- Feature 033: add several sinking fund participants in one save.
-- One call creates the whole batch (1 to 50 people) in a single transaction: if any entry is refused, nothing is
-- created. An entry is { "driver_id": uuid } (the name comes from the driver record) or { "name": text }.
-- Same access as sf_add_participant: any approved user. Single add is unchanged.

create or replace function public.sf_add_participants(p_entries jsonb)
returns uuid[]
language plpgsql
security definer
set search_path = public
as $$
declare
  entry jsonb;
  driver uuid;
  driver_name text;
  clean_name text;
  name_lower text;
  seen_names text[] := '{}';
  seen_driver_names text[] := '{}';
  seen_drivers uuid[] := '{}';
  final_names text[] := '{}';
  final_drivers uuid[] := '{}';
  new_ids uuid[] := '{}';
  new_id uuid;
  i int;
begin
  perform public.sf_require_approved();
  perform public.sf_lock();
  if p_entries is null or jsonb_typeof(p_entries) <> 'array' or jsonb_array_length(p_entries) = 0 then
    raise exception using errcode = 'P0001', message = 'Add at least one person.';
  end if;
  if jsonb_array_length(p_entries) > 50 then
    raise exception using errcode = 'P0001', message = 'Add at most 50 people at a time.';
  end if;

  for entry in select value from jsonb_array_elements(p_entries) loop
    driver := nullif(entry ->> 'driver_id', '')::uuid;
    if driver is not null then
      select d.full_name into driver_name from public.drivers d where d.id = driver and d.deleted_at is null;
      if driver_name is null then
        raise exception using errcode = 'P0002', message = 'This driver was not found.';
      end if;
      clean_name := btrim(driver_name);
      if exists (select 1 from public.sf_participants p where p.driver_id = driver and p.deleted_at is null) then
        raise exception using errcode = 'P0001', message = format('%s is already a participant.', clean_name);
      end if;
      if driver = any(seen_drivers) then
        raise exception using errcode = 'P0001', message = format('%s appears more than once in the list.', clean_name);
      end if;
      if lower(clean_name) = any(seen_driver_names) then
        raise exception using errcode = 'P0001', message = format('Two drivers are named %s. Rename one in Drivers first.', clean_name);
      end if;
      seen_drivers := seen_drivers || driver;
      seen_driver_names := seen_driver_names || lower(clean_name);
    else
      clean_name := btrim(coalesce(entry ->> 'name', ''));
      if char_length(clean_name) not between 1 and 120 then
        raise exception using errcode = 'P0001', message = 'Enter a name of 1 to 120 characters.';
      end if;
      -- A typed name that is a driver who is not yet a participant: the owner picks the driver instead.
      if exists (
        select 1 from public.drivers d
        where d.deleted_at is null and lower(btrim(d.full_name)) = lower(clean_name)
          and not exists (select 1 from public.sf_participants p where p.driver_id = d.id and p.deleted_at is null)
      ) then
        raise exception using errcode = 'P0001', message = format('Pick %s from the driver list instead.', clean_name);
      end if;
    end if;

    name_lower := lower(clean_name);
    if name_lower = any(seen_names) then
      raise exception using errcode = 'P0001', message = format('%s appears more than once in the list.', clean_name);
    end if;
    if exists (select 1 from public.sf_participants p where p.name_key = name_lower and p.archived_at is null and p.deleted_at is null) then
      raise exception using errcode = 'P0001', message = format('A participant named %s already exists.', clean_name);
    end if;
    seen_names := seen_names || name_lower;
    final_names := final_names || clean_name;
    final_drivers := final_drivers || driver;
  end loop;

  for i in 1 .. coalesce(array_length(final_names, 1), 0) loop
    insert into public.sf_participants (name, driver_id)
    values (final_names[i], final_drivers[i])
    returning id into new_id;
    new_ids := new_ids || new_id;
  end loop;
  return new_ids;
end;
$$;

revoke all on function public.sf_add_participants(jsonb) from public, anon, authenticated;
grant execute on function public.sf_add_participants(jsonb) to authenticated;
