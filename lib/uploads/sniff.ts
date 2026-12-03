// Feature 026 (R9, FR-016): a file is accepted by what it contains, not by the name or type it claims.

export type SniffedType = "application/pdf" | "image/jpeg" | "image/png" | "image/webp";

/** Looks at the first bytes of a file and names its type, or returns null when it is none of the allowed ones. */
export function sniffUploadType(bytes: Uint8Array): SniffedType | null {
  const at = (offset: number, ...expected: number[]) => expected.every((value, index) => bytes[offset + index] === value);
  if (at(0, 0x25, 0x50, 0x44, 0x46, 0x2d)) return "application/pdf"; // %PDF-
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp"; // RIFF....WEBP
  return null;
}

/** The first bytes of a file or blob, enough to tell its type. */
export async function readHead(blob: Blob, length = 16) {
  const part = blob.slice(0, length);
  if (typeof part.arrayBuffer === "function") return new Uint8Array(await part.arrayBuffer());
  // Older engines (and the jsdom test environment) have no Blob.arrayBuffer.
  return new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(part);
  });
}

const documentTypes: SniffedType[] = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const receiptTypes: SniffedType[] = ["image/jpeg", "image/png", "image/webp"];

/**
 * A plain-language problem when the file's content is not what it claims (or not allowed), otherwise null.
 * `declaredType` is the type the browser reported for the file.
 */
export async function contentProblem(file: Blob & { type: string }, kind: "document" | "receipt") {
  const sniffed = sniffUploadType(await readHead(file));
  if (kind === "receipt") {
    if (!sniffed || !receiptTypes.includes(sniffed)) return "This file is not a real JPG, PNG or WebP photo. Take the photo again or choose another file.";
    return null;
  }
  if (!sniffed || !documentTypes.includes(sniffed) || sniffed !== file.type) return "This file is not a real PDF, JPG, PNG or WebP. Choose another file.";
  return null;
}
