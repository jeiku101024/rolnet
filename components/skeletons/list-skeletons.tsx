import { Skeleton, SkeletonCard, SkeletonHeader, SkeletonPage, SkeletonRows, SkeletonToolbar } from "@/components/ui/skeleton";

/** Pagination footer bar shared by the list skeletons. */
function PaginationBar() {
  return (
    <div aria-hidden="true" className="flex items-center justify-between gap-3 px-4 pt-1">
      <Skeleton className="h-4 w-28" />
      <div className="flex gap-2"><Skeleton className="h-9 w-20 rounded-md" /><Skeleton className="h-9 w-20 rounded-md" /></div>
    </div>
  );
}

/** Toolbar, count line, 10 rows and pagination inside one card: Units, Drivers, Expenses, Staff. */
export function TableListCard({ buttons = 1 }: { buttons?: number }) {
  return (
    <SkeletonCard>
      <SkeletonToolbar buttons={buttons} />
      <SkeletonRows count={10} />
      <PaginationBar />
    </SkeletonCard>
  );
}

/** Page skeleton for the table list pages. */
export function TablePageSkeleton({ eyebrow, title, withAction = false, buttons = 1 }: { eyebrow: string; title: string; withAction?: boolean; buttons?: number }) {
  return (
    <SkeletonPage>
      <SkeletonHeader eyebrow={eyebrow} title={title} withAction={withAction} />
      <div className="mt-8"><TableListCard buttons={buttons} /></div>
    </SkeletonPage>
  );
}

/** Audit history: a card of list rows with a toolbar and pagination. */
export function PagedListPageSkeleton({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <SkeletonPage>
      <SkeletonHeader eyebrow={eyebrow} title={title} />
      <div className="mt-8"><TableListCard buttons={0} /></div>
    </SkeletonPage>
  );
}
