import Link from "next/link";
import type { ReactNode } from "react";
import { listHref, type ListPageState, type SearchParams } from "@/lib/pagination/list-page";
import { ListSearch } from "@/components/ui/list-search";
import { Pagination } from "@/components/ui/pagination";
import { Card, CardContent } from "@/components/ui/card";
import { ListControls, ListSort, type ListToggle } from "@/components/ui/list-controls";
import type { ListControlsView } from "@/lib/pagination/list-controls";

/** Everything a paged list needs to draw its toolbar and footer (contracts/list-paging.md). */
export interface ListView {
  pathname: string;
  searchParams: SearchParams;
  prefix?: string;
  q: string;
  state: ListPageState;
  /** `false` for lists without a search box (days off, mileage readings). */
  search?: boolean;
  searchLabel?: string;
  /** Placeholder text for the search box; defaults to `${searchLabel}…`. */
  searchPlaceholder?: string;
  /** Sort and filter controls of a main list (User Story 8). */
  controls?: ListControlsView;
  /** A short tip shown after the record count, e.g. what opening a row does, or a "Clear" link (feature 012). */
  hint?: ReactNode;
  /** A notice between the filters and the record count, e.g. the Drivers stale-leave banner (feature 012). */
  banner?: ReactNode;
  /** A primary action beside the search and filters, e.g. the Units list's "Add a unit" (feature 010). */
  action?: ReactNode;
  /** Feature 036: extra on/off filters a page owns (e.g. Units "Show archived"); shown in the Filters panel and counted in its badge. */
  toggles?: ListToggle[];
  /** Feature 036: secondary toolbar actions (e.g. the report download); a "more" menu on phones. */
  secondary?: ReactNode;
  /** A control on the right of the record count, e.g. "Show archived (N)" (feature 010). */
  aside?: ReactNode;
  /** Secondary text on its own line directly under the record count (feature 008, FR-038). */
  note?: ReactNode;
  /** Message when a search or filter matches nothing, e.g. "No expenses match these filters." (feature 011). */
  emptyText?: string;
}

export function listView(pathname: string, searchParams: SearchParams, request: { prefix: string; q: string }, state: ListPageState, options: Pick<ListView, "search" | "searchLabel" | "searchPlaceholder" | "controls" | "hint" | "banner" | "note" | "action" | "aside" | "emptyText" | "toggles" | "secondary"> = {}): ListView {
  return { pathname, searchParams, prefix: request.prefix, q: request.q, state, ...options };
}

/** `local`: the page already holds every row and filters them itself (units, drivers). */
export interface LocalHandlers { onType: (value: string) => void; onPage: (page: number) => void; onClear: () => void }

export function ListToolbar({ list, local }: { list: ListView; local?: LocalHandlers }) {
  const prefix = list.prefix ?? "";
  const { total } = list.state;
  const count = <span className="font-data text-label text-muted">{total} {total === 1 ? "record" : "records"}{list.hint ? <span className="font-sans"> · {list.hint}</span> : null}</span>;
  const search = list.search === false ? null : <ListSearch pathname={list.pathname} searchParams={list.searchParams} prefix={prefix} initialValue={list.q} onType={local?.onType} local={Boolean(local)} label={list.searchLabel} placeholder={list.searchPlaceholder ?? (list.searchLabel ? `${list.searchLabel}…` : undefined)} wide={Boolean(list.controls)} />;
  // Main lists (User Story 8, feature 036): one toolbar row (search, Filters, secondary, Add), then one slim line with the count, links and sort.
  if (list.controls) return <div className="flex flex-col gap-2 border-b border-rule pt-2 pb-3">
    <ListControls pathname={list.pathname} searchParams={list.searchParams} controls={list.controls} search={search} action={list.action} secondary={list.secondary} toggles={list.toggles} />
    {list.banner}
    <div className="flex items-center justify-between gap-x-3 gap-y-1">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">{count}{list.aside}</div>
      <ListSort pathname={list.pathname} searchParams={list.searchParams} controls={list.controls} />
    </div>
    {list.note ? <p className="text-body-sm text-muted">{list.note}</p> : null}
  </div>;
  return <div className="flex flex-col gap-3 border-b border-rule pt-2 pb-4">
    <div className="flex flex-wrap items-center justify-between gap-3">{search}{count}</div>
  </div>;
}

/** Shown instead of rows when a search or filter matches nothing. */
export function SearchEmpty({ list, onClear }: { list: ListView; onClear?: () => void }) {
  const prefix = list.prefix ?? "";
  const clear = listHref(list.pathname, list.searchParams, { [`${prefix}q`]: null });
  const link = onClear
    ? <button type="button" className="muted-link mt-3 inline-block text-body-sm" onClick={onClear}>Clear search</button>
    : <Link className="muted-link mt-3 inline-block text-body-sm" href={clear} scroll={prefix === ""}>Clear search</Link>;
  return <div className="px-4 py-8 text-center"><p className="font-semibold text-ink">{list.emptyText ?? (list.q ? `No records match "${list.q}".` : "No records match this filter.")}</p>{list.q ? link : null}</div>;
}

/** Toolbar, rows (or the right empty message) and pagination footer, shared by tables and lists. */
export function ListFrame({ list, hasRows, empty, children, local }: { list: ListView; hasRows: boolean; empty?: ReactNode; children: ReactNode; local?: LocalHandlers }) {
  const narrowed = Boolean(list.q) || Boolean(list.controls?.count);
  return <>
    <ListToolbar list={list} local={local} />
    <div className="pt-2">{hasRows ? children : narrowed ? <SearchEmpty list={list} onClear={local?.onClear} /> : empty}</div>
    <Pagination pathname={list.pathname} searchParams={list.searchParams} prefix={list.prefix} state={list.state} onPage={local?.onPage} />
  </>;
}

/** A paged `<ul>`-style list (documents, parts, tire history, mileage, payments, audit) in a card. */
export function PagedList({ list, hasRows, empty, children, bare = false }: { list: ListView; hasRows: boolean; empty?: ReactNode; children: ReactNode; bare?: boolean }) {
  const frame = <ListFrame list={list} hasRows={hasRows} empty={empty}>{children}</ListFrame>;
  return bare ? <div className="min-w-0">{frame}</div> : <Card className="min-w-0"><CardContent>{frame}</CardContent></Card>;
}
