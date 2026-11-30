import { Skeleton, SkeletonCard, SkeletonHeader, SkeletonPage, SkeletonText } from "@/components/ui/skeleton";

/** Daily card board (Remittances): date control, progress bar and a grid of unit cards. */
export function DailyBoardSkeleton({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <SkeletonPage>
      <SkeletonHeader eyebrow={eyebrow} title={title} withAction />
      <div className="mt-8 grid gap-4">
        <div aria-hidden="true" className="flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-11 w-56 rounded-md" />
          <SkeletonText className="w-32" />
        </div>
        <Skeleton className="h-2 w-full rounded-full" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 desk:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <SkeletonCard key={index} className="gap-3 px-4">
              <Skeleton className="h-5 w-32" />
              <SkeletonText className="w-24" />
              <Skeleton className="h-8 w-28" />
              <Skeleton className="h-11 w-full rounded-md" />
              <SkeletonText className="w-40" />
              <Skeleton className="h-11 w-full rounded-md" />
            </SkeletonCard>
          ))}
        </div>
      </div>
    </SkeletonPage>
  );
}
