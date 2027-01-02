import { PageHeader } from "@/components/ui/page-header";
import { requirePermission } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { approveStaff, rejectStaff, setStaffStatus } from "@/app/actions/auth";
import { StaffRowActions } from "@/components/settings/staff-row-actions";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/feedback";
import { demoMode } from "@/lib/demo/mode";
import { isSuperAdminSession } from "@/lib/superadmin/session";
import { listAccounts } from "@/lib/superadmin/accounts";
import { AddAccountForm } from "@/components/settings/add-account-form";
import { AccountList } from "@/components/settings/account-list";
import { pageRows, parseListPage, type SearchParams } from "@/lib/pagination/list-page";
import { loadListPage } from "@/lib/pagination/search-filter";
import { searchSpecs } from "@/lib/pagination/search-specs";
import { applyFilters, applySort, controlRows, controlsView, parseControls, prepareSpec } from "@/lib/pagination/list-controls";
import { listControlSpecs } from "@/lib/pagination/list-control-specs";
import { listView } from "@/components/ui/paged-list";

// Each action returns its result; the row updates in place because the action revalidates this page.
async function approve(userId: string) { "use server"; return approveStaff(userId); }
async function reject(userId: string) { "use server"; return rejectStaff(userId, "Rejected by owner"); }
async function deactivate(userId: string) { "use server"; return setStaffStatus(userId, "deactivated"); }

// Feature 035: the super admin sees the Add account form and every account; owners keep the page below.
async function SuperAdminAccounts() {
  const accounts = await listAccounts();
  return <section className="workspace"><PageHeader eyebrow="Super admin" title="Staff accounts" description="Create owner and staff accounts. They can sign in right away." /><div className="mt-8 grid min-w-0 gap-8"><AddAccountForm /><AccountList accounts={accounts} /></div></section>;
}

export default async function StaffSettingsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  if (!demoMode && await isSuperAdminSession()) return <SuperAdminAccounts />;
  await requirePermission("manage_users");
  const params = await searchParams;
  const request = parseListPage(params);
  const controls = parseControls(params, prepareSpec(listControlSpecs.staff));
  const supabase = demoMode ? null : await createSupabaseServerClient();
  const result = supabase
    ? await loadListPage(supabase, request, searchSpecs.staff, (from, to, filter) => {
      let query = supabase.from("profiles").select("user_id, display_name, account_status, created_at", { count: "exact" }).eq("role", "staff");
      query = applyFilters(query, controls);
      if (filter) query = query.or(filter);
      return applySort(query, controls).range(from, to);
    })
    : pageRows(controlRows([] as { user_id: string; display_name: string; account_status: string; created_at: string }[], controls), request, (person) => person.display_name);
  const staff = result.rows;
  const list = listView("/settings/staff", params, request, result, { searchLabel: "Search staff", controls: controlsView(controls) });
  return <section className="workspace"><PageHeader eyebrow="Owner settings" title="Staff accounts" description="Approve pending registrations or deactivate approved staff." /><div className="mt-8"><DataTable list={list} headers={["Staff member", "Status", "Registered", "Actions"]} empty={<p className="p-6 text-muted">No staff registrations yet.</p>}>{staff.map((person) => <tr key={person.user_id} data-record-id={person.user_id}><td className="font-semibold">{person.display_name}</td><td><StatusBadge label={person.account_status} tone={person.account_status === "approved" ? "success" : person.account_status === "pending" ? "warning" : "muted"} /></td><td className="font-data text-body-sm">{new Date(person.created_at).toLocaleDateString()}</td><td><StaffRowActions userId={person.user_id} status={person.account_status} approve={approve} reject={reject} deactivate={deactivate} /></td></tr>)}</DataTable></div></section>;
}
