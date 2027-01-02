import Link from "next/link";
import { requireApprovedSession } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fleetToday, formatMediumDate } from "@/lib/dates/fleet-date";
import { currentDriversOn, type TodayDriver } from "@/lib/assignments/current-drivers";
import { demoMode, demoUnits } from "@/lib/demo/mode";
import { LocalTable, type LocalRow } from "@/components/ui/local-table";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/feedback";
import { unitStatusLabel, unitStatusTone, type UnitStatus } from "@/lib/status/record-status";
import { finishListPage, parseListPage, type SearchParams } from "@/lib/pagination/list-page";
import { applyFilters, applySort, controlRows, controlsView, parseControls, prepareSpec } from "@/lib/pagination/list-controls";
import { listControlSpecs } from "@/lib/pagination/list-control-specs";
import { unitStatusLabels } from "@/lib/pagination/search-specs";
import { listView } from "@/components/ui/paged-list";
import { parseUnitsView } from "@/lib/units/view-params";
import { buildAssignmentBoard, roleLabel } from "@/lib/units/assignment-board";
import { loadAssignmentRows } from "@/lib/units/assignment-query";
import { UnitsViewToggle } from "@/components/units/units-view-toggle";
import { AssignmentView } from "@/components/units/assignment-view";
import { AddUnitDialog } from "@/components/units/add-unit-dialog";
import { SetAllInServiceDialog } from "@/components/units/set-all-in-service-dialog";
import { UnitRowMenu } from "@/components/units/unit-row-menu";

type Supabase = Awaited<ReturnType<typeof createSupabaseServerClient>>;

function CurrentDriverCell({ driver }: { driver?: TodayDriver }) {
  if (!driver) return <span className="text-muted">Unassigned</span>;
  return <span className="inline-flex flex-wrap items-center gap-2"><Link className="muted-link" href={`/drivers/${driver.driverId}`}>{driver.driverName}</Link>{driver.role === "backup" ? <StatusBadge label={roleLabel(driver.role)} /> : null}</span>;
}

/**
 * Units (feature 010): List view (owner) and the Daily assignment view (owner and staff), switched
 * by `?view=` without a reload (FR-001). Staff always get the Daily assignment view (FR-056).
 */
export default async function UnitsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const profile = await requireApprovedSession();
  const isOwner = profile.role === "owner";
  const params = await searchParams;
  const today = fleetToday();
  const { view, date } = parseUnitsView(params, today, isOwner);
  const supabase = demoMode ? null : await createSupabaseServerClient();
  const header = <PageHeader eyebrow="Fleet register" title="Units" description="Keep every tricycle’s identity, status, and mileage easy to scan." action={isOwner ? <UnitsViewToggle view={view} /> : undefined} />;

  if (view === "daily") {
    const board = buildAssignmentBoard({ date, today, rows: await loadAssignmentRows(supabase, date, today) });
    return <section className="workspace">{header}<div className="mt-8 min-w-0"><AssignmentView key={board.date} board={board} isOwner={isOwner} /></div></section>;
  }
  return <section className="workspace">{header}<div className="mt-8 min-w-0"><UnitsList supabase={supabase} params={params} today={today} /></div></section>;
}

async function UnitsList({ supabase, params, today }: { supabase: Supabase | null; params: SearchParams; today: string }) {
  const request = parseListPage(params);
  const showArchived = params.archived === "1";
  // Sort and filter (US8); the dashboard's "View all" opens this with status=in_repair.
  const controls = parseControls(params, prepareSpec(listControlSpecs.units));
  // The fleet is small, so every unit is loaded once and the search box filters them in the browser.
  const [allUnits, archivedCount] = await Promise.all([
    supabase
      ? (async () => {
        let query = supabase.from("units").select("id, name, body_number, plate_number, make_model, status, current_mileage, archived, created_at, in_service_from, updated_at").is("deleted_at", null);
        if (!showArchived) query = query.eq("archived", false);
        query = applyFilters(query, controls);
        const { data, error } = await applySort(query, controls);
        if (error) throw error;
        return data ?? [];
      })()
      : Promise.resolve(controlRows(demoUnits.filter((unit) => showArchived || !unit.archived).map((unit) => ({ ...unit, updated_at: unit.created_at })), controls)),
    supabase
      ? supabase.from("units").select("id", { count: "exact", head: true }).eq("archived", true).is("deleted_at", null).then(({ count, error }) => { if (error) throw error; return count ?? 0; })
      : Promise.resolve(demoUnits.filter((unit) => unit.archived).length),
  ]);
  const units = allUnits;
  const drivers = await currentDriversOn(supabase, units.map((unit) => unit.id), today);
  const list = listView("/units", params, request, finishListPage(units.length, request.page), {
    searchLabel: "Search units", controls: controlsView(controls),
    action: <div className="flex flex-wrap gap-2"><SetAllInServiceDialog /><AddUnitDialog /></div>,
    toggles: [{ param: "archived", label: `Show archived (${archivedCount})`, chip: "Archived: shown", on: showArchived }],
  });
  const rows: LocalRow[] = units.map((unit) => ({
    key: unit.id,
    text: `${unit.name} ${unit.body_number} ${unit.plate_number} ${unit.make_model} ${unitStatusLabels[unit.status as UnitStatus]}`.toLowerCase(),
    node: <tr data-record-id={unit.id} className={unit.archived ? "opacity-60" : undefined}>
      <td className="whitespace-nowrap font-semibold"><span className="inline-flex items-center gap-2"><Link className="muted-link" href={`/units/${unit.id}`}>{unit.name}</Link>{unit.archived ? <StatusBadge label="Archived" /> : null}</span></td>
      <td className="whitespace-nowrap font-data">{unit.body_number}</td>
      <td className="font-data">{unit.plate_number}</td>
      <td>{unit.make_model}</td>
      <td className="whitespace-nowrap font-data">{formatMediumDate(unit.in_service_from)}</td>
      <td><CurrentDriverCell driver={drivers.get(unit.id)} /></td>
      <td className="whitespace-nowrap font-data">{unit.current_mileage.toLocaleString()} km</td>
      <td><StatusBadge label={unitStatusLabel(unit.status as UnitStatus)} tone={unitStatusTone(unit.status as UnitStatus)} /></td>
      <td><UnitRowMenu unit={{ id: unit.id, name: unit.name, updatedAt: unit.updated_at, archived: unit.archived }} /></td>
    </tr>,
  }));
  // A new sort, filter or archived choice brings fresh rows, so the table starts again from them.
  const resetKey = JSON.stringify([controls.values, controls.sort.value, showArchived]);
  return <LocalTable key={resetKey} list={list} headers={["Unit", "Body number", "Plate", "Motorcycle", "In service from", "Current driver", "Mileage", "Status", "Options"]} rows={rows} empty={<p className="p-6 text-muted">No units recorded yet.</p>} />;
}
