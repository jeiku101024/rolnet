import { beforeEach, describe, expect, it, vi } from "vitest";

// Feature 029 (contracts/preview-routes.md): the year-end distribution file route and its ?view=json variant, in demo mode.

vi.mock("next/server", async () => ({ ...(await vi.importActual<typeof import("next/server")>("next/server")), connection: async () => undefined }));
vi.mock("@/lib/auth/guards", () => ({ getSessionProfile: vi.fn() }));
vi.mock("@/lib/demo/mode", async () => ({ ...(await vi.importActual<typeof import("@/lib/demo/mode")>("@/lib/demo/mode")), demoMode: true }));
vi.mock("@/lib/sinking-fund/queries", () => ({ loadDistributionDetail: vi.fn() }));

import { getSessionProfile } from "@/lib/auth/guards";
import { GET } from "@/app/api/sinking-fund/distributions/[id]/xlsx/route";
import { sheetsToPreview } from "@/lib/reports/sheet-preview";
import type { SheetModel } from "@/lib/reports/xlsx";
import { loadDistributionDetail } from "@/lib/sinking-fund/queries";
import { distributionTotals, sortDistributionRows } from "@/lib/sinking-fund/aggregate";
import { buildDistributionSheet } from "@/lib/sinking-fund/distribution-workbook";
import type { SfDistributionDetail } from "@/lib/sinking-fund/types";

const id = "0b1b6a64-4e8e-4f0a-9a43-1d2a5b0f7c11";
const rows = sortDistributionRows([
  { participant_id: "a", participant_name: "Ana", savings_before_centavos: null, share_centavos: 1250, ended_total_centavos: 50000 },
  { participant_id: "z", participant_name: "Zed", savings_before_centavos: null, share_centavos: 500, ended_total_centavos: 90000 },
]);
const detail: SfDistributionDetail = {
  distribution: { id, dist_date: "2026-12-31", year: 2026, available_before_centavos: 1750, per_participant_centavos: null, participant_count: 2, share_count: 2, total_distributed_centavos: 1750, remainder_centavos: 0, notes: null, voided_at: null, void_reason: null, updated_at: "2026-12-31T00:00:00Z" },
  rows,
  totals: distributionTotals(rows),
};

const profile = (role: "owner" | "staff", accountStatus = "approved") => vi.mocked(getSessionProfile).mockResolvedValue({ role, accountStatus } as Awaited<ReturnType<typeof getSessionProfile>>);
const call = (query = "", routeId = id) => GET(new Request(`http://localhost/api/sinking-fund/distributions/${routeId}/xlsx${query}`), { params: Promise.resolve({ id: routeId }) });
const errorOf = async (response: Response) => (await response.json() as { error: { code: string; message: string } }).error;

beforeEach(() => { profile("owner"); vi.mocked(loadDistributionDetail).mockResolvedValue(detail); });

describe("GET /api/sinking-fund/distributions/[id]/xlsx", () => {
  it("returns the .xlsx when there is no view", async () => {
    const response = await call();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("spreadsheetml");
  });

  it("view=json returns the sheet the file is made from, with no caching", async () => {
    const response = await call("?view=json");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json() as { fileName: string; preparedAt: string; sheets: SheetModel[] };
    expect(body.fileName).toMatch(/^rolnet-.*\.xlsx$/);
    expect(body.sheets).toEqual(JSON.parse(JSON.stringify([buildDistributionSheet(detail)])));
    const table = sheetsToPreview(body.sheets)[0].rows.map((row) => row.cells.filter((cell) => !cell.covered).map((cell) => cell.text));
    expect(table).toContainEqual(["1", "Zed", "900.00", "5"]);
    expect(table).toContainEqual(["2", "Ana", "500.00", "12.50"]);
  });

  it("refuses signed-out, unapproved and staff callers for both variants", async () => {
    for (const query of ["", "?view=json"]) {
      vi.mocked(getSessionProfile).mockResolvedValue(null);
      expect((await call(query)).status).toBe(401);
      profile("owner", "pending");
      expect((await call(query)).status).toBe(403);
      profile("staff");
      const staff = await call(query);
      expect(staff.status).toBe(403);
      expect((await errorOf(staff)).message).toBe("Only the owner can download this.");
    }
  });

  it("validates the id, the view and a missing distribution", async () => {
    expect((await call("?view=json", "not-a-uuid")).status).toBe(400);
    const other = await call("?view=csv");
    expect(other.status).toBe(400);
    expect((await errorOf(other)).message).toBe("Choose a valid view.");
    vi.mocked(loadDistributionDetail).mockResolvedValue(null);
    expect((await call("?view=json")).status).toBe(404);
    expect((await call()).status).toBe(404);
  });
});
