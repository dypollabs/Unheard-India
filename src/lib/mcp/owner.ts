import { roleCan, type Role } from "@/lib/admin/rbac";

/** Convenience predicate used by the MCP management screens. */
export function isSignedInAsOwner(role: Role): boolean {
  return roleCan(role, "integrations.manage");
}
