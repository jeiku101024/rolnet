import type { ReactNode } from "react";
import { Skeleton, SkeletonBlock, SkeletonHeader, SkeletonPage, SkeletonStat } from "@/components/ui/skeleton";

function SkeletonBand({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0">
      <div className="mb-4">
        <h2 className="text-section-title font-bold">{title}</h2>
        <Skeleton className="mt-2 h-4 w-64 max-w-full" />
      </div>
      {children}
    </section>
  );
}

/** Dashboard placeholder: used by the route's loading.tsx and by the page's own Suspense fallback. */
export function DashboardSkeleton() {
  return (
    <SkeletonPage>
      <SkeletonHeader eyebrow="Fleet overview" title="Dashboard" />
      <div className="mt-8 grid gap-8">
        <SkeletonBand title="Needs attention">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"><SkeletonBlock /><SkeletonBlock /><SkeletonBlock className="hidden xl:block" /></div>
        </SkeletonBand>
        <SkeletonBand title="Fleet status">
          <div className="grid gap-4 md:grid-cols-2"><SkeletonBlock /><SkeletonBlock /></div>
        </SkeletonBand>
        <SkeletonBand title="This month">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">{Array.from({ length: 5 }, (_, index) => <SkeletonStat key={index} />)}</div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2"><SkeletonBlock className="h-48" /><SkeletonBlock className="h-48" /></div>
        </SkeletonBand>
        <SkeletonBand title="Recent activity">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"><SkeletonBlock /><SkeletonBlock /><SkeletonBlock className="hidden xl:block" /></div>
        </SkeletonBand>
      </div>
    </SkeletonPage>
  );
}
