import { auditActionLabels } from "@/lib/pagination/search-specs";

type Event = { id: number; occurred_at: string; action: string; entity_type: string; actor_user_id?: string | null; changed_fields?: unknown };

/**
 * Feature 035: an account the super admin created has no acting user. The Auth admin API writes the role in a
 * second step, so the entry is either the profile insert or the update that first sets the provisioned marker.
 */
type ProvisionFields = { before?: { provisioned_by_super_admin?: boolean }; after?: { provisioned_by_super_admin?: boolean } };

function isSuperAdminCreation(e: Pick<Event, "action" | "entity_type" | "actor_user_id" | "changed_fields">) {
  if (e.entity_type !== "profiles" || e.actor_user_id) return false;
  const fields = e.changed_fields as ProvisionFields | null | undefined;
  if (fields?.after?.provisioned_by_super_admin !== true) return false;
  return e.action === "insert" || (e.action === "update" && fields.before?.provisioned_by_super_admin !== true);
}

export function auditActorLabel(e: Pick<Event, "action" | "entity_type" | "actor_user_id" | "changed_fields">) {
  return isSuperAdminCreation(e) ? "Super admin" : null;
}

export function AuditHistory({ events }: { events: Event[] }) {
  return <ul className="divide-y divide-rule">{events.map((e) => <li className="grid gap-1 py-3 text-body-sm sm:grid-cols-[12rem_1fr]" key={e.id}><span className="font-data text-muted">{e.occurred_at}</span><span>{isSuperAdminCreation(e) ? "Created" : auditActionLabels[e.action] ?? e.action} · {e.entity_type.replaceAll("_", " ")}{auditActorLabel(e) ? ` · by ${auditActorLabel(e)}` : ""}</span></li>)}</ul>;
}
