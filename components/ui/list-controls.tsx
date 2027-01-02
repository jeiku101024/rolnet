"use client";

import { useEffect, useId, useRef, useState, useTransition, type ReactNode, type SelectHTMLAttributes } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { listHref, type SearchParams } from "@/lib/pagination/list-page";
import type { ListControlsView } from "@/lib/pagination/list-controls";
import { datePresets, matchingPreset, rangeText } from "@/lib/pagination/date-presets";
import { Checkbox } from "@/components/ui/checkbox";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

const field = "touch-target w-full min-w-0 rounded-md border border-control-border bg-surface px-3 text-body-sm text-ink";
const fieldCompact = "h-9 w-full min-w-0 rounded-md border border-control-border bg-surface px-2.5 text-body-sm text-ink";
const toolButton = "touch-target inline-flex shrink-0 items-center gap-2 rounded-md border border-control-border bg-surface px-3 text-body-sm font-semibold text-ink hover:bg-brand-soft aria-expanded:bg-brand-soft aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:text-brand-dark sm:min-h-9";
/** A small choice button inside the Filters panel (dates, Reset). */
const smallButton = "inline-flex min-h-9 shrink-0 items-center rounded-md border border-control-border bg-surface px-3 text-body-sm font-semibold text-ink hover:bg-brand-soft aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:text-brand-dark";
const chipButton = "inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-md border border-control-border bg-surface px-2.5 text-body-sm text-ink hover:bg-brand-soft";

/** An on/off filter a page owns, e.g. Units "Show archived" (feature 036). `param` is the page's own URL parameter. */
export interface ListToggle { param: string; label: string; chip: string; on: boolean }

/** A native select with its arrow drawn inside the field, clear of the edge. */
export function FilterSelect({ className = "", compact = false, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { compact?: boolean }) {
  return <span className={`relative block min-w-0 ${className}`}>
    <select {...props} className={`${compact ? fieldCompact : field} appearance-none truncate pr-9`} />
    <ChevronDown aria-hidden="true" size={16} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" />
  </span>;
}

function useListNavigation(pathname: string, searchParams: SearchParams) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Every change drops the page, so results restart at page 1.
  const go = (changes: Record<string, string | null>) => startTransition(() => router.replace(listHref(pathname, searchParams, { ...changes, page: null }), { scroll: false }));
  return { go, pending };
}

const isPhone = () => typeof window !== "undefined" && window.matchMedia("(max-width: 39.99rem)").matches;

/**
 * Search, filter and action controls of a main list (feature 006 User Story 8, compacted in feature 036).
 * One row: search (takes the free width), Filters (icon with a count badge on phones), secondary actions
 * and the Add action. On phones the Filters button opens a bottom sheet holding the date choice, every
 * filter and the page's on/off toggles, applied together with "Apply"; from `sm` up the date button and an
 * inline panel stay. Filters that are on show as small removable chips on one scrollable line.
 */
export function ListControls({ pathname, searchParams, controls, search, action, secondary, toggles = [] }: { pathname: string; searchParams: SearchParams; controls: ListControlsView; search: ReactNode; action?: ReactNode; secondary?: ReactNode; toggles?: ListToggle[] }) {
  const { go, pending } = useListNavigation(pathname, searchParams);
  const id = useId();
  const range = controls.spec.filters.find((def) => def.kind === "range");
  const selects = controls.spec.filters.filter((def) => def.kind !== "range");
  const { from, to } = controls.values;
  const preset = matchingPreset(from, to, controls.today);
  const [open, setOpen] = useState<"dates" | "filters" | null>(null);
  const [sheet, setSheet] = useState(false);
  const [custom, setCustom] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [draftRange, setDraftRange] = useState<{ from?: string; to?: string; custom: boolean }>({ custom: false });
  const selectCount = selects.filter((def) => controls.values[def.param]).length;
  const toggleCount = toggles.filter((toggle) => toggle.on).length;
  const dateOn = Boolean(from || to);
  const inlineCount = selectCount + toggleCount;
  const badge = inlineCount + (dateOn ? 1 : 0);
  const showCustom = custom || Boolean(dateOn && !preset);
  const dateText = rangeText(from, to, controls.today);
  const hasInline = selects.length > 0 || toggles.length > 0;
  const hasAny = hasInline || Boolean(range);

  // The browser Back button closes the sheet instead of leaving the page (feature 036, FR-007).
  const afterBack = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!sheet) return;
    window.history.pushState({ ...(window.history.state ?? {}), filtersSheet: true }, "");
    function onPop() { setSheet(false); const next = afterBack.current; afterBack.current = null; next?.(); }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [sheet]);
  function closeSheet(after?: () => void) {
    if (window.history.state?.filtersSheet) { afterBack.current = after ?? null; window.history.back(); return; }
    setSheet(false);
    after?.();
  }

  function startDraft() {
    setDraft(Object.fromEntries([...selects.map((def) => [def.param, controls.values[def.param] ?? ""]), ...toggles.map((toggle) => [toggle.param, toggle.on ? "1" : ""])]));
    setDraftRange({ from, to, custom: showCustom });
  }
  function toggleFilters() {
    if (isPhone()) { startDraft(); setSheet(true); return; }
    if (open !== "filters") startDraft();
    setOpen(open === "filters" ? null : "filters");
  }
  function toggleDates() { setOpen(open === "dates" ? null : "dates"); }
  function changes(withRange: boolean) {
    const result: Record<string, string | null> = Object.fromEntries([...selects.map((def) => [def.param, draft[def.param] || null]), ...toggles.map((toggle) => [toggle.param, draft[toggle.param] || null])]);
    if (withRange) { result.from = draftRange.from || null; result.to = draftRange.to || null; }
    return result;
  }
  function apply() {
    if (sheet) closeSheet(() => go(changes(true)));
    else { go(changes(false)); setOpen(null); }
  }
  function reset() {
    const cleared: Record<string, string | null> = Object.fromEntries([...selects.map((def) => [def.param, null]), ...toggles.map((toggle) => [toggle.param, null]), ["from", null], ["to", null]]);
    setCustom(false);
    closeSheet(() => go(cleared));
  }
  // On phones the date range is a chip too, so "Clear all" covers it; from `sm` the date button clears it.
  function clearAll() {
    const cleared: Record<string, string | null> = Object.fromEntries([...selects.map((def) => [def.param, null]), ...toggles.map((toggle) => [toggle.param, null])]);
    if (isPhone()) { cleared.from = null; cleared.to = null; setCustom(false); }
    go(cleared);
  }

  const chips: { key: string; text: string; clear: Record<string, null>; phoneOnly?: boolean }[] = [];
  if (range && dateOn) chips.push({ key: "range", text: `${range.label}: ${dateText}`, clear: { from: null, to: null }, phoneOnly: true });
  for (const def of selects) {
    const value = controls.values[def.param];
    const option = value ? def.options.find((item) => item.value === value) : undefined;
    if (option) chips.push({ key: def.param, text: `${def.label}: ${option.label}`, clear: { [def.param]: null } });
  }
  for (const toggle of toggles) if (toggle.on) chips.push({ key: toggle.param, text: toggle.chip, clear: { [toggle.param]: null } });
  const updating = pending ? <span className="text-label text-muted" role="status">Updating…</span> : null;

  /** Date choices, in the sheet (draft, applied together) or the inline dates panel (applied at once). */
  function dateChoices(live: boolean) {
    const f = live ? { from, to, custom: showCustom } : draftRange;
    const presetNow = matchingPreset(f.from, f.to, controls.today);
    const choose = (next: { from?: string; to?: string; custom: boolean }) => {
      if (live) { setCustom(next.custom); if (!next.custom) go({ from: next.from || null, to: next.to || null }); }
      else setDraftRange(next);
    };
    const setEdge = (edge: "from" | "to", value: string) => {
      if (live) go({ [edge]: value || null });
      else setDraftRange({ ...draftRange, [edge]: value || undefined, custom: true });
    };
    const btn = live ? toolButton : smallButton;
    return <>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} aria-pressed={!f.from && !f.to && !f.custom} onClick={() => choose({ custom: false })}>Any date</button>
        {datePresets(controls.today).map((item) => <button key={item.value} type="button" className={btn} aria-pressed={!f.custom && presetNow?.value === item.value} onClick={() => choose({ from: item.from, to: item.to, custom: false })}>{item.label}</button>)}
        <button type="button" className={btn} aria-pressed={f.custom || Boolean((f.from || f.to) && !presetNow)} onClick={() => live ? setCustom(true) : setDraftRange({ ...draftRange, custom: true })}>Custom…</button>
      </div>
      {f.custom || ((f.from || f.to) && !presetNow) ? <div className="grid grid-cols-2 gap-2 sm:flex">
        <div className="grid min-w-0 gap-1 sm:w-44"><label className="text-label font-bold text-muted" htmlFor={`${id}-${live ? "" : "s"}from`}>From</label><input id={`${id}-${live ? "" : "s"}from`} className={fieldCompact} type="date" value={f.from ?? ""} max={f.to} onChange={(event) => setEdge("from", event.target.value)} /></div>
        <div className="grid min-w-0 gap-1 sm:w-44"><label className="text-label font-bold text-muted" htmlFor={`${id}-${live ? "" : "s"}to`}>To</label><input id={`${id}-${live ? "" : "s"}to`} className={fieldCompact} type="date" value={f.to ?? ""} min={f.from} onChange={(event) => setEdge("to", event.target.value)} /></div>
      </div> : null}
    </>;
  }

  /** The selects and toggles; the same markup in the sheet and the inline panel. */
  const fieldsBody = (prefix: string) => <>
    {selects.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {selects.map((def) => <div key={def.param} className="grid min-w-0 gap-1"><label className="text-label font-bold text-muted" htmlFor={`${id}-${prefix}${def.param}`}>{def.label}</label>
        <FilterSelect compact id={`${id}-${prefix}${def.param}`} value={draft[def.param] ?? ""} onChange={(event) => setDraft({ ...draft, [def.param]: event.target.value })}>
          <option value="">All</option>
          {def.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </FilterSelect>
      </div>)}
    </div> : null}
    {toggles.map((toggle) => <label key={toggle.param} className="inline-flex min-h-9 items-center gap-2 text-body-sm font-semibold text-ink">
      <Checkbox checked={draft[toggle.param] === "1"} onCheckedChange={(checked) => setDraft({ ...draft, [toggle.param]: checked ? "1" : "" })} />{toggle.label}
    </label>)}
  </>;

  return <div className="grid gap-2" aria-busy={pending}>
    <div className="flex items-center gap-1.5 sm:gap-2">
      <div className="min-w-0 flex-1">{search}</div>
      {range ? <button type="button" className={`${toolButton} max-sm:hidden`} aria-expanded={open === "dates"} aria-controls={`${id}-dates`} aria-label={`${range.label}: ${dateText}`} onClick={toggleDates}>
        <CalendarDays aria-hidden="true" size={16} /><span>{dateText}</span><ChevronDown aria-hidden="true" size={16} className={open === "dates" ? "rotate-180" : undefined} />
      </button> : null}
      {hasAny ? <button type="button" className={`${toolButton} relative max-sm:size-11 max-sm:justify-center max-sm:px-0 ${hasInline ? "" : "sm:hidden"}`} aria-expanded={sheet || open === "filters"} aria-haspopup={sheet ? "dialog" : undefined} aria-controls={`${id}-filters`} aria-label={inlineCount ? `Filters (${inlineCount} on)` : "Filters"} title="Filters" onClick={toggleFilters}>
        <SlidersHorizontal aria-hidden="true" size={16} /><span className="max-sm:sr-only">Filters</span>
        {inlineCount ? <span className="rounded-sm bg-brand-soft px-1.5 font-data text-label font-bold text-brand-dark sm:inline-block max-sm:hidden">{inlineCount}</span> : null}
        {badge ? <span aria-hidden="true" className="absolute -top-1.5 -right-1.5 min-w-5 rounded-full bg-brand px-1 text-center font-data text-label font-bold text-surface sm:hidden">{badge}</span> : null}
      </button> : null}
      {secondary}
      {action}
    </div>

    {range && open === "dates" ? <div id={`${id}-dates`} role="group" aria-label={range.label} className="grid gap-3 max-sm:hidden">{dateChoices(true)}</div> : null}

    {hasInline && open === "filters" ? <div id={`${id}-filters`} role="group" aria-label="Filters" className="grid gap-3 rounded-md border border-control-border bg-canvas p-3 max-sm:hidden">
      {fieldsBody("")}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className={smallButton} onClick={() => setOpen(null)}>Cancel</button>
        <button type="button" className="inline-flex min-h-9 items-center rounded-md bg-brand px-4 text-body-sm font-semibold text-surface hover:bg-brand-dark" onClick={apply}>Apply filters</button>
      </div>
    </div> : null}

    {hasAny ? <Sheet open={sheet} onOpenChange={(next) => { if (!next) closeSheet(); }}>
      <SheetContent side="bottom" closeLabel="Close filters" className="gap-3 p-4">
        <SheetTitle>Filters</SheetTitle>
        <div id={`${id}-filters`} className="grid gap-3">
          {range ? <div role="group" aria-label={range.label} className="grid gap-2"><p className="text-label font-bold text-muted">{range.label}</p>{dateChoices(false)}</div> : null}
          {fieldsBody("s")}
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className={smallButton} onClick={reset}>Reset</button>
          <button type="button" className="inline-flex min-h-9 items-center rounded-md bg-brand px-4 text-body-sm font-semibold text-surface hover:bg-brand-dark" onClick={apply}>Apply</button>
        </div>
      </SheetContent>
    </Sheet> : null}

    {chips.length ? <div className="flex items-center gap-2 overflow-x-auto pb-1">
      {chips.map((chip) => <button key={chip.key} type="button" className={`${chipButton}${chip.phoneOnly ? " sm:hidden" : ""}`} aria-label={`Remove filter ${chip.text}`} onClick={() => go(chip.clear)}>{chip.text}<X aria-hidden="true" size={14} /></button>)}
      <button type="button" className="inline-flex min-h-8 shrink-0 items-center px-2 text-body-sm text-muted underline hover:text-ink" onClick={clearAll}>Clear all</button>
      {updating}
    </div> : updating}
  </div>;
}

/** The sort choice, beside the record count above the rows: a small select, its label spoken on phones. */
export function ListSort({ pathname, searchParams, controls }: { pathname: string; searchParams: SearchParams; controls: ListControlsView }) {
  const { go } = useListNavigation(pathname, searchParams);
  const id = useId();
  const defaultSort = controls.spec.sorts[0]?.value;
  return <div className="flex shrink-0 items-center gap-2">
    <label className="text-label font-bold text-muted max-sm:sr-only" htmlFor={id}>Sort</label>
    <FilterSelect compact id={id} className="w-36 max-w-full sm:w-44" value={controls.sort} onChange={(event) => go({ sort: event.target.value === defaultSort ? null : event.target.value })}>
      {controls.spec.sorts.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </FilterSelect>
  </div>;
}
