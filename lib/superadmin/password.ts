import "server-only";

// Feature 035 (research R2): PBKDF2-SHA256 with the 100,000-iteration ceiling Cloudflare Workers allow.
// Stored form: pbkdf2-sha256$100000$<salt base64>$<hash base64>. Made by scripts/hash-superadmin-password.mjs.

const encoder = new TextEncoder();

function fromBase64(value: string) {
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

/** Constant-time text comparison: the work done does not depend on where the texts first differ. */
export function timingSafeEqualText(a: string, b: string) {
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) diff |= (left[index] ?? 0) ^ (right[index] ?? 0);
  return diff === 0;
}

/** True only when `plain` matches `stored`; a malformed stored value never matches. */
export async function verifyPassword(plain: string, stored: string) {
  const [scheme, iterationText, saltText, hashText] = stored.split("$");
  const iterations = Number(iterationText);
  if (scheme !== "pbkdf2-sha256" || !Number.isInteger(iterations) || iterations < 1 || !saltText || !hashText) return false;
  try {
    const salt = fromBase64(saltText);
    const expected = fromBase64(hashText);
    const key = await crypto.subtle.importKey("raw", encoder.encode(plain), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, expected.length * 8);
    const actual = new Uint8Array(bits);
    let diff = actual.length ^ expected.length;
    for (let index = 0; index < expected.length; index += 1) diff |= (actual[index] ?? 0) ^ expected[index];
    return diff === 0;
  } catch {
    return false;
  }
}
