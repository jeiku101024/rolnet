-- Feature 035: accounts created by the super admin.
-- The super admin has no user record. An account it creates is an auth user whose app_metadata (settable only
-- through the admin API, never by public sign-up) names the role; the trigger turns it into an approved profile
-- in the same transaction. Approval then has no approving user, so two constraints accept that case.

alter table public.profiles
  add column provisioned_by_super_admin boolean not null default false;

alter table public.profiles drop constraint profiles_approval_fields_check;
alter table public.profiles add constraint profiles_approval_fields_check check (
  account_status <> 'approved'
  or (approved_at is not null and (approved_by is not null or provisioned_by_super_admin))
);

alter table public.profiles drop constraint profiles_owner_status_check;
alter table public.profiles add constraint profiles_owner_status_check check (
  role = 'owner' or account_status <> 'approved' or approved_by is not null or provisioned_by_super_admin
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  -- coalesce: a sign-up with no such keys gives null, which must count as false, not break the insert.
  provisioned boolean := coalesce(
    new.raw_app_meta_data ->> 'provisioned_by' = 'super_admin'
    and new.raw_app_meta_data ->> 'provisioned_role' in ('owner', 'staff'),
    false);
begin
  insert into public.profiles (user_id, display_name, role, account_status, approved_at, provisioned_by_super_admin)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1)),
    case when provisioned then (new.raw_app_meta_data ->> 'provisioned_role')::public.app_role else 'staff'::public.app_role end,
    case when provisioned then 'approved'::public.profile_status else 'pending'::public.profile_status end,
    case when provisioned then now() else null end,
    provisioned
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

-- Failed super admin logins are counted here because the app keeps no state between requests.
create table public.superadmin_login_throttle (
  key text primary key,
  failures integer not null default 0,
  window_started_at timestamptz not null default now(),
  locked_until timestamptz
);

alter table public.superadmin_login_throttle enable row level security;
revoke all on public.superadmin_login_throttle from public, anon, authenticated;

create or replace function public.superadmin_throttle_status(p_key text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user not in ('postgres', 'supabase_admin') then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  return exists (select 1 from public.superadmin_login_throttle where key = p_key and locked_until > now());
end;
$$;

create or replace function public.superadmin_throttle_fail(p_key text, p_limit integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  current_row public.superadmin_login_throttle%rowtype;
  next_failures integer;
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user not in ('postgres', 'supabase_admin') then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  select * into current_row from public.superadmin_login_throttle where key = p_key for update;
  if not found then
    insert into public.superadmin_login_throttle (key, failures, window_started_at, locked_until)
    values (p_key, 1, now(), case when 1 >= p_limit then now() + interval '15 minutes' end)
    on conflict (key) do update set failures = public.superadmin_login_throttle.failures + 1;
    return;
  end if;
  if current_row.window_started_at < now() - interval '15 minutes' then
    next_failures := 1;
    current_row.window_started_at := now();
  else
    next_failures := current_row.failures + 1;
  end if;
  update public.superadmin_login_throttle
  set failures = next_failures,
      window_started_at = current_row.window_started_at,
      locked_until = case when next_failures >= p_limit then now() + interval '15 minutes' else null end
  where key = p_key;
end;
$$;

create or replace function public.superadmin_throttle_reset(p_key text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user not in ('postgres', 'supabase_admin') then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  delete from public.superadmin_login_throttle where key = p_key;
end;
$$;

revoke all on function public.superadmin_throttle_status(text) from public, anon, authenticated;
revoke all on function public.superadmin_throttle_fail(text, integer) from public, anon, authenticated;
revoke all on function public.superadmin_throttle_reset(text) from public, anon, authenticated;
grant execute on function public.superadmin_throttle_status(text) to service_role;
grant execute on function public.superadmin_throttle_fail(text, integer) to service_role;
grant execute on function public.superadmin_throttle_reset(text) to service_role;
