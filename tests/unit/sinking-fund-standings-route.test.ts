import { beforeEach, describe, expect, it, vi } from "vitest";

// Feature 019 (contracts/sinking-fund-standings.md): the standings download route, in demo mode.

vi.mock("next/server", async () => ({ ...(await vi.importActual<typeof import("next/server")>("next/server")), connection: async () => undefined }));
vi.mock("@/lib/auth/guards", () => ({ getSessionProfile: vi.fn() }));
vi.mock("@/lib/demo/mode", async () => ({ ...(await vi.importActual<typeof import("@/lib/demo/mode")>("@/lib/demo/mode")), demoMode: true }));

import { getSessionProfile } from "@/lib/auth/guards";
import { fleetToday } from "@/lib/dates/fleet-date";
import { GET } from "@/app/api/sinking-fund/standings/route";
import { sheetsToPreview } from "@/lib/reports/sheet-preview";
import type { SheetModel } from "@/lib/reports/xlsx";
import { readWorkbook } from "@/tests/support/xlsx-read";

const profile = (role: "owner" | "staff", accountStatus = "approved") => vi.mocked(getSessionProfile).mockResolvedValue({ role, accountStatus } as Awaited<ReturnType<typeof getSessionProfile>>);
const month = fleetToday().slice(0, 7);
const call = (query: string) => GET(new Request(`http://localhost/api/sinking-fund/standings?${query}`));
const errorOf = async (response: Response) => (await response.json() as { error: { code: string; message: string } }).error;

beforeEach(() => { profile("owner"); });

describe("GET /api/sinking-fund/standings", () => {
  it("refuses signed-out, unapproved and staff callers", async () => {
    vi.mocked(getSessionProfile).mockResolvedValue(null);
    expect((await call(`month=${month}`)).status).toBe(401);
    profile("owner", "pending");
    expect((await call(`month=${month}`)).status).toBe(403);
    profile("staff");
    const staff = await call(`month=${month}`);
    expect(staff.status).toBe(403);
    expect((await errorOf(staff)).message).toBe("Only the owner can download this.");
  });

  it("rejects a missing, malformed, future or very old month", async () => {
    for (const query of ["", "month=2026-13", "month=nope", `month=${Number(month.slice(0, 4)) + 1}-01`, "month=2001-01"]) {
      const response = await call(query);
      expect(response.status).toBe(400);
      expect((await errorOf(response)).message).toBe("Choose a valid month.");
    }
  });

  it("returns the workbook for the owner with the file name and no caching", async () => {
    const response = await call(`month=${month}`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toBe(`attachment; filename="rolnet-sinking-fund-standings-${month}.xlsx"`);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const workbook = readWorkbook(new Uint8Array(await response.arrayBuffer()));
    expect(workbook.sheets.map((sheet) => sheet.name)).toEqual(["Standings"]);
    const names = [...workbook.sheets[0].cells].filter(([ref]) => /^B\d+$/.test(ref)).map(([, cell]) => cell.value);
    expect(names).toContain("Ana Reyes");
    expect(names).not.toContain("Iris Ortiz");
  });

  it("builds a past month as of its last day", async () => {
    const response = await call(`month=${Number(month.slice(0, 4)) - 1}-01`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toContain(`rolnet-sinking-fund-standings-${Number(month.slice(0, 4)) - 1}-01.xlsx`);
  });

  it("builds the file quickly", async () => {
    const started = performance.now();
    const response = await call(`month=${month}`);
    await response.arrayBuffer();
    expect(performance.now() - started).toBeLessThan(1000);
  });

  // Feature 029 (contracts/preview-routes.md): ?view=json returns the sheet the file is made from.
  describe("view=json (report preview)", () => {
    it("returns the same sheet the file holds, as JSON, with no caching", async () => {
      const file = readWorkbook(new Uint8Array(await (await call(`month=${month}`)).arrayBuffer()));
      const response = await call(`month=${month}&view=json`);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("application/json");
      expect(response.headers.get("cache-control")).toBe("no-store");
      const body = await response.json() as { fileName: string; preparedAt: string; sheets: SheetModel[] };
      expect(body.fileName).toBe(`rolnet-sinking-fund-standings-${month}.xlsx`);
      expect(Number.isNaN(Date.parse(body.preparedAt))).toBe(false);
      expect(body.sheets.map((sheet) => sheet.name)).toEqual(file.sheets.map((sheet) => sheet.name));
      const names = sheetsToPreview(body.sheets)[0].rows.filter((row) => row.kind === "data").map((row) => row.cells[1].text);
      const fileNames = [...file.sheets[0].cells].filter(([ref]) => /^B\d+$/.test(ref)).map(([, cell]) => String(cell.value)).filter((value) => !["null", "", "Participant"].includes(value));
      expect(names).toContain("Ana Reyes");
      expect(names).not.toContain("Iris Ortiz");
      expect(names).toEqual(fileNames);
    });

    it("refuses signed-out, unapproved and staff callers exactly as the file does", async () => {
      vi.mocked(getSessionProfile).mockResolvedValue(null);
      expect((await call(`month=${month}&view=json`)).status).toBe(401);
      profile("owner", "pending");
      expect((await call(`month=${month}&view=json`)).status).toBe(403);
      profile("staff");
      const staff = await call(`month=${month}&view=json`);
      expect(staff.status).toBe(403);
      expect((await errorOf(staff)).message).toBe("Only the owner can download this.");
    });

    it("validates the month and the view", async () => {
      expect((await call("month=2026-13&view=json")).status).toBe(400);
      const other = await call(`month=${month}&view=csv`);
      expect(other.status).toBe(400);
      expect((await errorOf(other)).message).toBe("Choose a valid view.");
    });

    it("leaves the file response alone when there is no view", async () => {
      expect((await call(`month=${month}`)).headers.get("content-type")).toContain("spreadsheetml");
    });
  });
});
