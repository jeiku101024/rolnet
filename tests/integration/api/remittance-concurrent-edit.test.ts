import { beforeEach, describe, expect, it, vi } from "vitest";

// Feature 026 (R1, F01): two devices open the same remittance card at ₱100, and both save ₱180.
// Only one save may add the extra ₱80. The fake database below keeps the same rules the real one has:
// every update to a remittance bumps updated_at, and a payment insert changes the remittance too.

type Payment = { id: string; remittance_id: string; amount_centavos: number; deleted_at: string | null; idempotency_key: string };
const state = {
  clock: 0,
  remittance: { id: "", service_date: "2026-12-01", notes: "", updated_at: "", deposit_centavos: 0, deleted_at: null as string | null },
  payments: [] as Payment[],
};
const stamp = () => new Date(Date.UTC(2026, 11, 1, 1, 0, 0, ++state.clock)).toISOString();

class Query {
  private op: "select" | "update" | "insert" = "select";
  private values: Record<string, unknown> = {};
  private filters: Array<[string, unknown]> = [];
  private columns = "";
  constructor(private table: string) {}
  select(columns = "") { this.columns = columns; return this; }
  update(values: Record<string, unknown>) { this.op = "update"; this.values = values; return this; }
  insert(values: Record<string, unknown>) { this.op = "insert"; this.values = values; return this; }
  eq(column: string, value: unknown) { this.filters.push([column, value]); return this; }
  is() { return this; }
  maybeSingle() { return this.run(); }
  single() { return this.run(); }
  then<T>(resolve: (value: unknown) => T) { return this.run().then(resolve); }
  private filter(column: string) { return this.filters.find(([name]) => name === column)?.[1]; }
  private async run(): Promise<{ data: unknown; error: null }> {
    const { remittance, payments } = state;
    if (this.table === "remittances" && this.op === "select") {
      if (this.filter("id") !== remittance.id) return { data: null, error: null };
      const active = payments.filter((payment) => payment.remittance_id === remittance.id);
      return { data: this.columns.includes("remittance_payments") ? { ...remittance, remittance_payments: active } : { updated_at: remittance.updated_at, deposit_centavos: remittance.deposit_centavos }, error: null };
    }
    if (this.table === "remittances" && this.op === "update") {
      if (this.filter("id") !== remittance.id || this.filter("updated_at") !== remittance.updated_at) return { data: null, error: null };
      remittance.notes = String(this.values.notes ?? "");
      remittance.updated_at = stamp();
      return { data: { updated_at: remittance.updated_at }, error: null };
    }
    if (this.table === "remittance_payments" && this.op === "select") {
      const found = payments.find((payment) => payment.idempotency_key === this.filter("idempotency_key"));
      return { data: found ? { id: found.id } : null, error: null };
    }
    if (this.table === "remittance_payments" && this.op === "insert") {
      payments.push({ id: crypto.randomUUID(), remittance_id: String(this.values.remittance_id), amount_centavos: Number(this.values.amount_centavos), deleted_at: null, idempotency_key: String(this.values.idempotency_key) });
      remittance.deposit_centavos = payments.reduce((sum, payment) => sum + payment.amount_centavos, 0);
      remittance.updated_at = stamp();
      return { data: null, error: null };
    }
    throw new Error(`unexpected query: ${this.table} ${this.op}`);
  }
}

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => ({ from: (table: string) => new Query(table), rpc: async () => ({ data: null, error: null }) }) }));
vi.mock("@/lib/auth/guards", () => ({ requireApprovedSession: async () => ({ userId: "u1", role: "staff", accountStatus: "approved" }) }));
vi.mock("@/lib/demo/mode", async () => ({ ...(await vi.importActual<typeof import("@/lib/demo/mode")>("@/lib/demo/mode")), demoMode: false }));

import { editDailyRemittance } from "@/app/actions/remittances";

const total = () => state.payments.reduce((sum, payment) => sum + payment.amount_centavos, 0);
const save = (expectedUpdatedAt: string, target: number, notes = "") => editDailyRemittance({
  remittanceId: state.remittance.id, expectedUpdatedAt, notes, targetPaymentCentavos: target, paymentKey: crypto.randomUUID(),
});

beforeEach(() => {
  state.clock = 0;
  state.remittance.id = crypto.randomUUID();
  state.remittance.notes = "";
  state.remittance.updated_at = stamp();
  state.payments.length = 0;
  state.payments.push({ id: crypto.randomUUID(), remittance_id: state.remittance.id, amount_centavos: 10_000, deleted_at: null, idempotency_key: crypto.randomUUID() });
  state.remittance.deposit_centavos = 10_000;
});

describe("editDailyRemittance with two devices on the same card", () => {
  it("lets one save add the ₱80 and tells the other the card changed", async () => {
    const opened = state.remittance.updated_at;
    const first = await save(opened, 18_000);
    const second = await save(opened, 18_000);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.code).toBe("STALE_RECORD");
    expect(total()).toBe(18_000);
  });

  it("also protects a payment-only change when the notes did not change", async () => {
    const opened = state.remittance.updated_at;
    await save(opened, 15_000, "");
    const late = await save(opened, 18_000, "");
    expect(late.ok).toBe(false);
    expect(total()).toBe(15_000);
  });

  it("still saves normally when the card is current", async () => {
    const first = await save(state.remittance.updated_at, 12_000);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const next = await save(first.data.updatedAt, 14_000);
    expect(next.ok).toBe(true);
    expect(total()).toBe(14_000);
  });
});
