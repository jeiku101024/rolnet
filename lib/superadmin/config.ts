import "server-only";

import { demoMode } from "@/lib/demo/mode";
import { timingSafeEqualText } from "@/lib/superadmin/password";

export type SuperAdminConfig = { username: string; passwordHash: string; sessionSecret: string };

/**
 * Feature 035: the reserved super admin lives only in private settings (no database record).
 * Returns null, which turns the whole feature off, when demo mode is on or any setting is missing.
 */
export function getSuperAdminConfig(): SuperAdminConfig | null {
  if (demoMode) return null;
  const username = process.env.SUPERADMIN_USERNAME?.trim();
  const passwordHash = process.env.SUPERADMIN_PASSWORD_HASH?.trim();
  const sessionSecret = process.env.SUPERADMIN_SESSION_SECRET?.trim();
  if (!username || !passwordHash || !sessionSecret) return null;
  return { username, passwordHash, sessionSecret };
}

/** Trimmed, case-insensitive, constant-time comparison with the reserved username. */
export function isReservedUsername(identifier: string, config: SuperAdminConfig | null = getSuperAdminConfig()) {
  if (!config) return false;
  return timingSafeEqualText(identifier.trim().toLowerCase(), config.username.toLowerCase());
}
