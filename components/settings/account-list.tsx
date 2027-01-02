import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/feedback";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { AccountRow } from "@/lib/superadmin/accounts";

const roleLabels = { owner: "Owner", staff: "Staff" } as const;

/** Feature 035: every owner and staff account, read-only, for the super admin. */
export function AccountList({ accounts }: { accounts: AccountRow[] }) {
  if (accounts.length === 0) return <p className="p-6 text-muted">No accounts yet.</p>;
  return (
    <Card className="min-w-0">
      <CardContent className="data-region border-0">
        <Table className="data-table">
          <TableHeader><TableRow>{["Name", "Role", "Status", "Created"].map((header) => <TableHead scope="col" key={header}>{header}</TableHead>)}</TableRow></TableHeader>
          <TableBody>
            {accounts.map((account) => (
              <TableRow key={account.user_id} data-record-id={account.user_id}>
                <TableCell className="font-semibold">{account.display_name}</TableCell>
                <TableCell>{roleLabels[account.role]}</TableCell>
                <TableCell><StatusBadge label={account.account_status} tone={account.account_status === "approved" ? "success" : account.account_status === "pending" ? "warning" : "muted"} /></TableCell>
                <TableCell className="font-data text-body-sm">{new Date(account.created_at).toLocaleDateString()}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
