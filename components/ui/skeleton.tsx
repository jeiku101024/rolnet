import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

// Loading placeholders (feature 025). Everything here is decorative: placeholders are aria-hidden,
// pulse only when motion is allowed, and never contain links, buttons or inputs. `SkeletonPage`
// adds the single "Loading" announcement for screen readers.

/** One pulsing placeholder block. Size it with `className` (height, width, radius). */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" data-skeleton="" className={cn("animate-pulse rounded-sm bg-brand-soft motion-reduce:animate-none", className)} />;
}

/** A text-line placeholder. */
export function SkeletonText({ className }: { className?: string }) {
  return <Skeleton className={cn("h-4 w-full max-w-xs", className)} />;
}

/** A panel-sized placeholder block (charts, panels, form areas). */
export function SkeletonBlock({ className }: { className?: string }) {
  return <Skeleton className={cn("h-32 rounded-md bg-surface", className)} />;
}

/** A bordered stat tile: a small label bar over a larger value bar. */
export function SkeletonStat() {
  return (
    <div aria-hidden="true" className="grid gap-2 rounded-md border border-rule bg-surface p-3">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-6 w-28" />
    </div>
  );
}

/** `count` stacked list/table rows. Rows wrap on phones, so they never overflow a 360 px screen. */
export function SkeletonRows({ count = 10, className }: { count?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("grid", className)}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex min-w-0 items-center gap-3 border-b border-rule px-4 py-3 last:border-b-0">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="hidden h-4 w-1/5 sm:block" />
          <Skeleton className="ml-auto h-4 w-1/5" />
        </div>
      ))}
    </div>
  );
}

/** A card with the same ring and radius as the real cards. */
export function SkeletonCard({ className, children }: { className?: string; children: ReactNode }) {
  return <Card aria-hidden="true" className={className}>{children}</Card>;
}

/** Search bar, button bars, count line and sort bar of a list toolbar. */
export function SkeletonToolbar({ buttons = 1 }: { buttons?: number }) {
  return (
    <div aria-hidden="true" className="grid gap-3 border-b border-rule px-4 pb-4">
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-11 min-w-0 flex-1 rounded-md" />
        {Array.from({ length: buttons }, (_, index) => <Skeleton key={index} className="h-11 w-11 shrink-0 rounded-md sm:w-28" />)}
      </div>
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-4 w-20" />
      </div>
    </div>
  );
}

/** Header that shows the page's static eyebrow and title as real text and pulses the rest. */
export function SkeletonHeader({ eyebrow, title, withAction = false, withDescription = true }: { eyebrow?: string; title?: string; withAction?: boolean; withDescription?: boolean }) {
  return (
    <header className="workspace-header">
      <div className="min-w-0">
        {eyebrow ? <p className="text-label font-bold text-brand-dark">{eyebrow}</p> : <Skeleton className="h-4 w-24" />}
        {title ? <h1 className="mt-2 text-page-title font-bold leading-tight text-ink">{title}</h1> : <Skeleton className="mt-2 h-8 w-56" />}
        {withDescription ? <Skeleton className="mt-3 h-4 w-72 max-w-full" /> : null}
      </div>
      {withAction ? <Skeleton className="h-11 w-40 rounded-md" /> : null}
    </header>
  );
}

/**
 * Root of every page skeleton: the same `workspace` container as the real pages, marked busy, with
 * one visually hidden status so assistive tech announces "Loading" once rather than every block.
 */
export function SkeletonPage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn("workspace", className)} aria-busy="true">
      <span role="status" className="sr-only">Loading</span>
      {children}
    </section>
  );
}

/** Generic fallback for routes with no page shape of their own (the `/` redirect). */
export function MinimalSkeleton() {
  return (
    <SkeletonPage>
      <SkeletonHeader />
      <div className="mt-8 grid gap-4" aria-hidden="true">
        <SkeletonBlock />
        <SkeletonBlock />
        <SkeletonBlock />
      </div>
    </SkeletonPage>
  );
}
