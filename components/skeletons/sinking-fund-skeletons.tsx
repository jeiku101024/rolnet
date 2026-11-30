import { Skeleton, SkeletonHeader, SkeletonPage, SkeletonStat } from "@/components/ui/skeleton";
import { TableListCard } from "@/components/skeletons/list-skeletons";

/** Sinking fund (default Transactions view): view toggle, summary strip, then the transactions card. */
export function SinkingFundSkeleton() {
  return (
    <SkeletonPage>
      <SkeletonHeader eyebrow="Savings and loans" title="Sinking fund" withAction withDescription={false} />
      <div className="mt-8 grid gap-6">
        <Skeleton className="h-11 w-full max-w-md rounded-md" />
        <div aria-hidden="true" className="grid grid-cols-2 gap-3 lg:grid-cols-5">{Array.from({ length: 5 }, (_, index) => <SkeletonStat key={index} />)}</div>
        <TableListCard buttons={2} />
      </div>
    </SkeletonPage>
  );
}
