-- Table privileges for the API roles, written out explicitly.
-- The earlier migrations relied on the privileges Supabase used to grant automatically to new public tables.
-- A project created without those defaults (rolnet-prod) has none, so the app gets SQLSTATE 42501 on every table
-- (feature 035 first showed it: the super admin account list reads public.profiles as service_role).
-- This mirrors what rolnet-dev has, limited to the DML privileges the app uses (no TRUNCATE, REFERENCES or TRIGGER).
-- Row-level security still decides which rows authenticated users can touch; anon keeps no table access.
-- Tables that earlier migrations deliberately lock down (superadmin_login_throttle has no authenticated access, and the audit
-- log stays insert-only) are not widened here. Running it again is harmless.

-- authenticated: read and write (row-level security filters the rows)
grant select, insert, update, delete on public.document_events to authenticated;
grant select, insert, update, delete on public.documents to authenticated;
grant select, insert, update, delete on public.driver_absence_confirmations to authenticated;
grant select, insert, update, delete on public.driver_absences to authenticated;
grant select, insert, update, delete on public.driver_assignments to authenticated;
grant select, insert, update, delete on public.driver_days_off to authenticated;
grant select, insert, update, delete on public.driver_role_changes to authenticated;
grant select, insert, update, delete on public.drivers to authenticated;
grant select, insert, update, delete on public.expense_categories to authenticated;
grant select, insert, update, delete on public.expenses to authenticated;
grant select, insert, update, delete on public.fleet_settings to authenticated;
grant select, insert, update, delete on public.mileage_readings to authenticated;
grant select, insert, update, delete on public.notification_outbox to authenticated;
grant select, insert, update, delete on public.part_replacements to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.remittance_payments to authenticated;
grant select, insert, update, delete on public.remittances to authenticated;
grant select, insert, update, delete on public.tire_installations to authenticated;
grant select, insert, update, delete on public.unit_assignments to authenticated;
grant select, insert, update, delete on public.unit_status_changes to authenticated;
grant select, insert, update, delete on public.units to authenticated;

-- authenticated: read only
grant select on public.sf_distribution_participants to authenticated;
grant select on public.sf_distributions to authenticated;
grant select on public.sf_ledger_v to authenticated;
grant select on public.sf_loans_v to authenticated;
grant select on public.sf_participants to authenticated;
grant select on public.sf_settings to authenticated;
grant select on public.sf_transactions to authenticated;

-- authenticated: the audit log is append-only
grant select, insert on public.audit_events to authenticated;

-- service_role (server-only key; bypasses row-level security)
grant select, insert, update, delete on public.audit_events to service_role;
grant select, insert, update, delete on public.document_events to service_role;
grant select, insert, update, delete on public.documents to service_role;
grant select, insert, update, delete on public.driver_absence_confirmations to service_role;
grant select, insert, update, delete on public.driver_absences to service_role;
grant select, insert, update, delete on public.driver_assignments to service_role;
grant select, insert, update, delete on public.driver_days_off to service_role;
grant select, insert, update, delete on public.driver_role_changes to service_role;
grant select, insert, update, delete on public.drivers to service_role;
grant select, insert, update, delete on public.expense_categories to service_role;
grant select, insert, update, delete on public.expenses to service_role;
grant select, insert, update, delete on public.fleet_settings to service_role;
grant select, insert, update, delete on public.mileage_readings to service_role;
grant select, insert, update, delete on public.notification_outbox to service_role;
grant select, insert, update, delete on public.part_replacements to service_role;
grant select, insert, update, delete on public.profiles to service_role;
grant select, insert, update, delete on public.remittance_payments to service_role;
grant select, insert, update, delete on public.remittances to service_role;
grant select, insert, update, delete on public.sf_distribution_participants to service_role;
grant select, insert, update, delete on public.sf_distributions to service_role;
grant select, insert, update, delete on public.sf_ledger_v to service_role;
grant select, insert, update, delete on public.sf_loans_v to service_role;
grant select, insert, update, delete on public.sf_participants to service_role;
grant select, insert, update, delete on public.sf_settings to service_role;
grant select, insert, update, delete on public.sf_transactions to service_role;
grant select, insert, update, delete on public.superadmin_login_throttle to service_role;
grant select, insert, update, delete on public.tire_installations to service_role;
grant select, insert, update, delete on public.unit_assignments to service_role;
grant select, insert, update, delete on public.unit_status_changes to service_role;
grant select, insert, update, delete on public.units to service_role;

grant usage on sequence public.audit_events_id_seq to authenticated, service_role;
