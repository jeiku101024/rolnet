import { describe, expect, it, vi } from "vitest";
import { verifyStoredObject } from "@/lib/uploads/verify-object";

const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, ...new Array(11).fill(0)]);
const text = new TextEncoder().encode("plain text, not a pdf");

function setup(body: Uint8Array, init: { status?: number; total?: number } = {}) {
  const remove = vi.fn(async () => ({}));
  const supabase = { storage: { from: () => ({ createSignedUrl: async () => ({ data: { signedUrl: "https://files.test/x" }, error: null }), remove }) } };
  const fetcher = vi.fn(async () => new Response(body as BodyInit, { status: init.status ?? 206, headers: init.total === undefined ? {} : { "content-range": `bytes 0-15/${init.total}` } })) as unknown as typeof fetch;
  return { supabase, fetcher, remove };
}
const input = { bucket: "documents" as const, path: "documents/a/b.pdf", declaredType: "application/pdf", sizeBytes: 4096 };

describe("verifyStoredObject (feature 026, FR-016)", () => {
  it("accepts a stored PDF of the reported size", async () => {
    const { supabase, fetcher, remove } = setup(pdf, { total: 4096 });
    await expect(verifyStoredObject(supabase, input, fetcher)).resolves.toBeUndefined();
    expect(remove).not.toHaveBeenCalled();
  });
  it("refuses a file whose content is not the claimed type, and removes it", async () => {
    const { supabase, fetcher, remove } = setup(text, { total: 4096 });
    await expect(verifyStoredObject(supabase, input, fetcher)).rejects.toMatchObject({ code: "UPLOAD_MISMATCH" });
    expect(remove).toHaveBeenCalledWith([input.path]);
  });
  it("refuses a file whose stored size differs from the reported size", async () => {
    const { supabase, fetcher } = setup(pdf, { total: 999_999 });
    await expect(verifyStoredObject(supabase, input, fetcher)).rejects.toMatchObject({ code: "UPLOAD_MISMATCH" });
  });
  it("reports a missing file plainly", async () => {
    const { supabase } = setup(pdf);
    const fetcher = (async () => new Response("", { status: 404 })) as unknown as typeof fetch;
    await expect(verifyStoredObject(supabase, input, fetcher)).rejects.toMatchObject({ code: "UPLOAD_MISSING" });
  });
  it("uses the body length when the server ignores the range request", async () => {
    const { supabase, fetcher } = setup(pdf, { status: 200 });
    await expect(verifyStoredObject(supabase, { ...input, sizeBytes: pdf.length }, fetcher)).resolves.toBeUndefined();
  });
});
