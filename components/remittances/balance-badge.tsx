import { formatPesos } from "@/lib/money/centavos";
import { StatusBadge } from "@/components/ui/feedback";
import { FreeTag } from "@/components/remittances/free-tag";

/** Shows what a remittance still owes, or "Paid" (FR-008: there is no credit). A Free day shows the Free tag (feature 031). */
export function BalanceBadge({ balance, free = false }: { balance: number; free?: boolean }) {
  if (free) return <FreeTag />;
  return <StatusBadge label={balance ? `Owes ${formatPesos(balance)}` : "Paid"} tone={balance ? "warning" : "success"} />;
}
