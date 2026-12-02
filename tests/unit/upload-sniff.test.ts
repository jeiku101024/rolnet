import { describe, expect, it } from "vitest";
import { contentProblem, sniffUploadType } from "@/lib/uploads/sniff";

const bytes = (...values: number[]) => new Uint8Array([...values, ...new Array(16).fill(0)].slice(0, 16));
const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0, 0, 0, 0]);
const file = (head: Uint8Array, type: string) => new File([head as BlobPart, new Uint8Array(32) as BlobPart], "upload", { type });

describe("sniffUploadType (feature 026, FR-016)", () => {
  it("names the four allowed types by their first bytes", () => {
    expect(sniffUploadType(bytes(0x25, 0x50, 0x44, 0x46, 0x2d))).toBe("application/pdf");
    expect(sniffUploadType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(sniffUploadType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    expect(sniffUploadType(webp)).toBe("image/webp");
  });
  it("returns null for anything else", () => {
    expect(sniffUploadType(new TextEncoder().encode("hello, not a pdf"))).toBeNull();
    expect(sniffUploadType(bytes(0x4d, 0x5a))).toBeNull(); // a Windows program
    expect(sniffUploadType(new Uint8Array())).toBeNull();
  });
});

describe("contentProblem", () => {
  it("accepts a real PDF that says it is a PDF", async () => {
    expect(await contentProblem(file(bytes(0x25, 0x50, 0x44, 0x46, 0x2d), "application/pdf"), "document")).toBeNull();
  });
  it("refuses a text file renamed to .pdf", async () => {
    expect(await contentProblem(file(new TextEncoder().encode("just some text.."), "application/pdf"), "document")).toMatch(/not a real PDF/);
  });
  it("refuses a file whose content differs from its claimed type", async () => {
    expect(await contentProblem(file(bytes(0xff, 0xd8, 0xff, 0xe0), "application/pdf"), "document")).not.toBeNull();
  });
  it("refuses a PDF as a receipt photo", async () => {
    expect(await contentProblem(file(bytes(0x25, 0x50, 0x44, 0x46, 0x2d), "image/jpeg"), "receipt")).toMatch(/not a real/);
  });
  it("accepts a real photo as a receipt", async () => {
    expect(await contentProblem(file(bytes(0xff, 0xd8, 0xff, 0xe0), "image/jpeg"), "receipt")).toBeNull();
  });
});
