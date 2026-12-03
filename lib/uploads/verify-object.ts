import { ActionError } from "@/lib/actions/errors";
import { sniffUploadType } from "@/lib/uploads/sniff";

// Feature 026 (R9, F10): before a record points at an uploaded file, the server looks at the stored file itself.
// The browser uploads straight to storage, so what it reports (type, size) is only a claim until checked here.

type StorageClient = {
  storage: { from(bucket: string): {
    createSignedUrl(path: string, expiresIn: number): PromiseLike<{ data: { signedUrl: string } | null; error: unknown }>;
    remove(paths: string[]): PromiseLike<unknown>;
  } };
};

export const uploadMismatchMessage = "The uploaded file does not match what was chosen. Choose the file again.";

/** Confirms the stored object exists, is the size the browser reported, and starts like the type it claims. */
export async function verifyStoredObject(
  supabase: StorageClient,
  input: { bucket: "documents" | "receipts"; path: string; declaredType: string; sizeBytes: number },
  fetcher: typeof fetch = fetch,
) {
  const bucket = supabase.storage.from(input.bucket);
  const reject = async (message: string): Promise<never> => {
    // Best effort: some buckets only let the owner delete. The file is unreachable without a record pointing at it.
    try { await bucket.remove([input.path]); } catch { /* ignored */ }
    throw new ActionError("UPLOAD_MISMATCH", message);
  };

  const signed = await bucket.createSignedUrl(input.path, 60);
  if (signed.error || !signed.data) throw new ActionError("UPLOAD_MISSING", "The file was not uploaded. Check your connection and try again.");
  let response: Response;
  try { response = await fetcher(signed.data.signedUrl, { headers: { Range: "bytes=0-15" } }); }
  catch { throw new ActionError("UPLOAD_MISSING", "The file could not be checked. Try again."); }
  if (response.status !== 200 && response.status !== 206) throw new ActionError("UPLOAD_MISSING", "The file was not uploaded. Check your connection and try again.");

  const body = new Uint8Array(await response.arrayBuffer());
  const total = Number(/\/(\d+)\s*$/.exec(response.headers.get("content-range") ?? "")?.[1] ?? (response.status === 200 ? body.length : Number.NaN));
  if (!Number.isFinite(total) || total !== input.sizeBytes) return reject(uploadMismatchMessage);
  if (sniffUploadType(body.slice(0, 16)) !== input.declaredType) return reject(uploadMismatchMessage);
}
