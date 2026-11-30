import { Skeleton, SkeletonHeader, SkeletonPage, SkeletonRows, SkeletonText } from "@/components/ui/skeleton";

function PaneSkeleton({ title }: { title: string }) {
  return (
    <div aria-hidden="true" className="grid min-w-0 content-start gap-4 rounded-md border border-rule bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-2"><span className="text-section-title font-bold">{title}</span><SkeletonText className="w-28" /></div>
        <Skeleton className="h-11 w-28 rounded-md" />
      </div>
      <Skeleton className="h-11 w-full rounded-md" />
      <SkeletonRows count={5} />
    </div>
  );
}

/** Documents: two panes (unit documents, driver licenses) that stack on phones and tablets. */
export function DocumentsSkeleton() {
  return (
    <SkeletonPage>
      <SkeletonHeader eyebrow="Records and compliance" title="Documents" withAction withDescription={false} />
      <div className="mt-8 grid gap-6 lg:grid-cols-20">
        <div className="min-w-0 lg:col-span-11"><PaneSkeleton title="Unit documents" /></div>
        <div className="min-w-0 lg:col-span-9"><PaneSkeleton title="Driver licenses" /></div>
      </div>
    </SkeletonPage>
  );
}
