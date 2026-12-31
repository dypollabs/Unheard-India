/**
 * Role-based access control.
 *
 * Permissions are checked on the server for every action — the UI hides what a
 * principal cannot do, but hiding is never the control. The matrix is
 * intentionally explicit: adding a permission means deciding which roles get it.
 */
export const PERMISSIONS = [
  "content.read",
  "content.create",
  "content.edit",
  "content.publish",
  "content.delete",
  "timeline.edit",
  "media.edit",
  "sources.edit",
  "documents.edit",
  "submissions.read",
  "submissions.review",
  "exports.generate",
  "audit.read",
  "security.read",
  "integrations.read",
  "integrations.manage",
  "users.manage",
  "roles.manage",
  "settings.manage",
  "system.maintenance",
] as const;

export type Permission = (typeof PERMISSIONS)[number];
export type Role = "owner" | "administrator" | "editor" | "researcher" | "reviewer" | "auditor";

const MATRIX: Record<Role, Permission[]> = {
  owner: [...PERMISSIONS],
  administrator: [
    "content.read",
    "content.create",
    "content.edit",
    "content.publish",
    "timeline.edit",
    "media.edit",
    "sources.edit",
    "documents.edit",
    "submissions.read",
    "submissions.review",
    "exports.generate",
    "audit.read",
    "security.read",
    "integrations.read",
    "settings.manage",
  ],
  editor: [
    "content.read",
    "content.create",
    "content.edit",
    "content.publish",
    "timeline.edit",
    "media.edit",
    "sources.edit",
    "documents.edit",
    "submissions.read",
    "submissions.review",
    "exports.generate",
    "audit.read",
  ],
  researcher: [
    "content.read",
    "content.create",
    "content.edit",
    "timeline.edit",
    "media.edit",
    "sources.edit",
    "documents.edit",
    "exports.generate",
  ],
  reviewer: ["content.read", "content.publish", "submissions.read", "submissions.review", "exports.generate", "audit.read"],
  auditor: ["content.read", "audit.read", "security.read", "integrations.read", "submissions.read"],
};

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Owner / Super Admin",
  administrator: "Administrator",
  editor: "Editor",
  researcher: "Researcher",
  reviewer: "Reviewer / Fact checker",
  auditor: "Read-only auditor",
};

export function permissionsForRole(role: Role): Permission[] {
  return MATRIX[role] ?? [];
}

export function roleCan(role: Role, permission: Permission): boolean {
  return permissionsForRole(role).includes(permission);
}

/** Scopes granted to MCP API keys, mapped onto admin permissions. */
export const MCP_SCOPES = {
  "archive:read": ["content.read", "audit.read"],
  "draft:write": ["content.create", "content.edit", "timeline.edit", "sources.edit", "media.edit", "documents.edit"],
  "submissions:read": ["submissions.read"],
  "submissions:review": ["submissions.review"],
  "export:generate": ["exports.generate"],
  "integrations:manage": ["integrations.manage", "integrations.read"],
  "admin:read": ["security.read", "audit.read"],
} as const satisfies Record<string, Permission[]>;

export type McpScope = keyof typeof MCP_SCOPES;

/** A principal can only delegate scopes it could itself exercise. */
export function canDelegateScope(role: Role, scope: McpScope): boolean {
  return MCP_SCOPES[scope].every((permission) => roleCan(role, permission));
}
