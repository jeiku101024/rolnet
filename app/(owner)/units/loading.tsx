import { TablePageSkeleton } from "@/components/skeletons/list-skeletons";

export default function Loading() {
  return <TablePageSkeleton eyebrow="Fleet register" title="Units" withAction buttons={1} />;
}
