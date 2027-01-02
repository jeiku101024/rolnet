-- Feature 035 fix: the Auth admin API inserts the auth user first and writes app_metadata in a later UPDATE,
-- so handle_new_user() (an insert trigger) never sees it and the profile stayed pending staff.
-- This trigger reads app_metadata on UPDATE and promotes a still-pending profile. app_metadata can only be
-- written by the admin API, never by the signed-in user, so it is safe to trust here.

create or replace function public.promote_provisioned_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(
       new.raw_app_meta_data ->> 'provisioned_by' = 'super_admin'
       and new.raw_app_meta_data ->> 'provisioned_role' in ('owner', 'staff'),
       false) then
    update public.profiles
    set role = (new.raw_app_meta_data ->> 'provisioned_role')::public.app_role,
        account_status = 'approved'::public.profile_status,
        approved_at = coalesce(approved_at, now()),
        provisioned_by_super_admin = true
    where user_id = new.id
      and provisioned_by_super_admin = false
      and account_status = 'pending'
      and deleted_at is null;
  end if;
  return new;
end;
$$;

revoke all on function public.promote_provisioned_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_provisioned on auth.users;
create trigger on_auth_user_provisioned
  after update of raw_app_meta_data on auth.users
  for each row execute function public.promote_provisioned_user();

-- Repair accounts the super admin created before this fix: touching the column fires the trigger.
update auth.users
set raw_app_meta_data = raw_app_meta_data
where raw_app_meta_data ->> 'provisioned_by' = 'super_admin';
