import type { ReactNode } from "react";
import { Skeleton, SkeletonBlock, SkeletonCard, SkeletonHeader, SkeletonPage, SkeletonRows, SkeletonStat, SkeletonText, SkeletonToolbar } from "@/components/ui/skeleton";

function BackLink() {
  return <Skeleton className="mb-4 h-4 w-32" />;
}

function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section aria-hidden="true" className="grid min-w-0 gap-4">
      {title ? <h2 className="text-section-title font-bold text-ink">{title}</h2> : <Skeleton className="h-6 w-40" />}
      {children}
    </section>
  );
}

/** Unit detail: back link, header, then stacked sections (details, allowance, mileage, history, documents). */
export function UnitDetailSkeleton() {
  return (
    <SkeletonPage>
      <BackLink />
      <SkeletonHeader eyebrow="Unit history" withAction />
      <div className="mt-8 grid gap-10">
        <Section><div className="grid gap-3 sm:grid-cols-2">{Array.from({ length: 6 }, (_, index) => <SkeletonStat key={index} />)}</div></Section>
        <Section><SkeletonBlock /></Section>
        <Section><SkeletonRows count={4} /></Section>
        <Section title="Assignment history"><SkeletonRows count={5} /></Section>
        <Section title="Documents"><SkeletonRows count={3} /></Section>
      </div>
    </SkeletonPage>
  );
}

/** Driver profile: header block, four-tile summary strip, details and a tabbed panel. */
export function DriverDetailSkeleton() {
  return (
    <SkeletonPage className="grid gap-6">
      <>
        <div className="grid gap-3">
          <Skeleton className="h-4 w-32" />
          <p className="text-label font-bold text-brand-dark">Driver profile</p>
          <Skeleton className="h-8 w-56" />
          <SkeletonText className="w-64" />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <SkeletonStat key={index} />)}</div>
        <SkeletonBlock />
        <div className="flex gap-2 overflow-hidden">{Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-9 w-24 shrink-0 rounded-md" />)}</div>
        <SkeletonRows count={8} />
      </>
    </SkeletonPage>
  );
}

/** Remittance detail: figures, forms and payment history in the two-column layout. */
export function RemittanceDetailSkeleton() {
  return (
    <SkeletonPage>
      <SkeletonHeader eyebrow="Remittance detail" />
      <Skeleton className="mt-4 h-4 w-40" />
      <div className="workspace-grid mt-8">
        <div aria-hidden="true" className="grid min-w-0 gap-6 rounded-md border border-rule bg-surface p-4">
          <div className="grid gap-3 sm:grid-cols-2">{Array.from({ length: 5 }, (_, index) => <SkeletonStat key={index} />)}</div>
          <SkeletonBlock />
          <SkeletonBlock className="h-24" />
        </div>
        <Section title="Payment history"><SkeletonRows count={4} /></Section>
      </div>
    </SkeletonPage>
  );
}

/** Sinking-fund participant: four figures, action buttons, loans and the history table. */
export function ParticipantDetailSkeleton() {
  return (
    <SkeletonPage>
      <BackLink />
      <SkeletonHeader eyebrow="Participant" withAction />
      <div className="mt-8 grid gap-6">
        <div aria-hidden="true" className="grid grid-cols-2 gap-3 md:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <SkeletonStat key={index} />)}</div>
        <div aria-hidden="true" className="flex flex-wrap gap-2"><Skeleton className="h-11 w-32 rounded-md" /><Skeleton className="h-11 w-32 rounded-md" /></div>
        <SkeletonBlock className="h-24" />
        <SkeletonCard><SkeletonToolbar buttons={0} /><SkeletonRows count={10} /></SkeletonCard>
      </div>
    </SkeletonPage>
  );
}

/** Forbidden screen: header text and one button-shaped bar. */
export function ForbiddenSkeleton() {
  return (
    <SkeletonPage>
      <SkeletonHeader eyebrow="Access" title="This page is for the owner" />
      <div className="mt-8"><Skeleton className="h-11 w-48 rounded-md" /></div>
    </SkeletonPage>
  );
}
