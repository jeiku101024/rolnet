import { describe, expect, it } from "vitest";
import { auditActorLabel } from "@/components/audit/audit-history";

const base = { action: "insert", entity_type: "profiles", actor_user_id: null, changed_fields: { before: {}, after: { provisioned_by_super_admin: true, role: "owner" } } };

describe("audit actor label", () => {
  it("names the super admin for a provisioned profile with no acting user", () => expect(auditActorLabel(base)).toBe("Super admin"));
  it("names the super admin for the update that first sets the marker", () => {
    expect(auditActorLabel({ ...base, action: "update", changed_fields: { before: { provisioned_by_super_admin: false }, after: { provisioned_by_super_admin: true } } })).toBe("Super admin");
    expect(auditActorLabel({ ...base, action: "update", changed_fields: { before: { provisioned_by_super_admin: true }, after: { provisioned_by_super_admin: true } } })).toBeNull();
  });
  it("names nobody when a user acted, the profile was not provisioned, or it is another record", () => {
    expect(auditActorLabel({ ...base, actor_user_id: "u1" })).toBeNull();
    expect(auditActorLabel({ ...base, changed_fields: { after: { provisioned_by_super_admin: false } } })).toBeNull();
    expect(auditActorLabel({ ...base, entity_type: "units" })).toBeNull();
    expect(auditActorLabel({ ...base, action: "soft_delete" })).toBeNull();
    expect(auditActorLabel({ ...base, changed_fields: null })).toBeNull();
  });
});
