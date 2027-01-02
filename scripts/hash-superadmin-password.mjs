// Feature 035: makes the SUPERADMIN_PASSWORD_HASH and SUPERADMIN_SESSION_SECRET values. Writes no files.
// Usage: node scripts/hash-superadmin-password.mjs            (asks for the password)
//        node scripts/hash-superadmin-password.mjs "<password>" (for scripts; avoid shell history)
import { createInterface } from "node:readline";
import { pbkdf2Sync, randomBytes } from "node:crypto";

const ITERATIONS = 100000; // the most Cloudflare Workers allow for PBKDF2

async function ask(question) {
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  return new Promise((resolve) => rl.question(question, (answer) => { rl.close(); resolve(answer); }));
}

const password = process.argv[2] ?? (await ask("Super admin password: "));
if (!password || password.length < 8) {
  console.error("Use a password of at least 8 characters (a longer one is better).");
  process.exit(1);
}
const salt = randomBytes(16);
const hash = pbkdf2Sync(password, salt, ITERATIONS, 32, "sha256");
console.log(`SUPERADMIN_PASSWORD_HASH=pbkdf2-sha256$${ITERATIONS}$${salt.toString("base64")}$${hash.toString("base64")}`);
console.log(`SUPERADMIN_SESSION_SECRET=${randomBytes(32).toString("base64")}`);
