import { connection, NextResponse } from "next/server";
import { getSessionProfile } from "@/lib/auth/guards";
import { fleetToday } from "@/lib/dates/fleet-date";
import { isApproved } from "@/lib/permissions/roles";
import { isDownloadableMonth } from "@/lib/reports/download-years";
import { jsonError } from "@/lib/reports/http";
import { monthRange } from "@/lib/reports/periods";
import { xlsxContentType } from "@/lib/reports/xlsx";
import { loadStandings } from "@/lib/sinking-fund/queries";
import { buildStandingsSheet, buildStandingsWorkbook, standingsFileName } from "@/lib/sinking-fund/standings-workbook";

// Feature 019 (contracts/sinking-fund-standings.md): the monthly standings Excel file, owner only. As in the
// distribution download, `connection()` comes first and outside the try so a prerender ends instead of being logged
// as a failure. The sheet has a few dozen rows, so the file is built here.

export async function GET(request: Request) {
  await connection();
  try {
    const profile = await getSessionProfile();
    if (!profile) return jsonError(401, "UNAUTHENTICATED", "Sign in to download this file.");
    if (!isApproved(profile.accountStatus)) return jsonError(403, "ACCOUNT_NOT_APPROVED", "Your account is not approved yet.");
    if (profile.role !== "owner") return jsonError(403, "FORBIDDEN", "Only the owner can download this.");

    const today = fleetToday();
    const params = new URL(request.url).searchParams;
    const month = params.get("month");
    const view = params.get("view");
    if (view !== null && view !== "json") return jsonError(400, "INVALID_QUERY", "Choose a valid view.");
    if (!isDownloadableMonth(month, today)) return jsonError(400, "INVALID_QUERY", "Choose a valid month.");

    const lastDay = monthRange(month).to;
    const isCurrentMonth = month === today.slice(0, 7);
    const asOf = lastDay < today ? lastDay : today;
    const standings = await loadStandings(asOf);
    // Feature 029 (contracts/preview-routes.md): the same sheet the file is made from, as JSON for the Preview step.
    if (view === "json") {
      return NextResponse.json({ fileName: standingsFileName(month), preparedAt: new Date().toISOString(), sheets: [buildStandingsSheet(standings, { month, asOf, isCurrentMonth })] }, { headers: { "cache-control": "no-store" } });
    }
    const bytes = await buildStandingsWorkbook(standings, { month, asOf, isCurrentMonth });
    return new Response(bytes as BodyInit, {
      headers: {
        "content-type": xlsxContentType,
        "content-disposition": `attachment; filename="${standingsFileName(month)}"`,
        "cache-control": "no-store",
      },
    });
  } catch (reason) {
    console.error("Standings download failed", reason);
    return jsonError(500, "UNEXPECTED", "The file could not be created. Try again.");
  }
}
