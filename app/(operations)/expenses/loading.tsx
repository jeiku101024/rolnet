import { TablePageSkeleton } from "@/components/skeletons/list-skeletons";

export default function Loading() {
  return <TablePageSkeleton eyebrow="Costs and upkeep" title="Expenses" buttons={2} />;
}
