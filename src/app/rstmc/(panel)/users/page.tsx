import type { Metadata } from "next";
import { getAdminUsers } from "@/lib/admin/queries";
import { requirePermission } from "@/lib/admin/session";
import { ROLE_LABELS, roleCan, type Role } from "@/lib/admin/rbac";
import { changeRoleAction, createUserAction, toggleActiveAction } from "@/app/rstmc/actions/users";
import { ActionForm } from "@/components/admin/action-form";

export const metadata: Metadata = { title: "Users & roles", robots: { index: false, follow: false } };

const ROLES = Object.keys(ROLE_LABELS) as Role[];

const CAPABILITIES: Record<Role, string> = {
  owner: "Full control, including roles, users, integrations and maintenance.",
  administrator: "Editorial plus settings, security views and audit. Cannot manage users or roles.",
  editor: "Create, edit, enrich and publish records; review submissions.",
  researcher: "Create and enrich drafts and sources. Cannot publish.",
  reviewer: "Read records, review submissions and publish. Cannot create or edit content.",
  auditor: "Read-only: records, submissions, audit and security views.",
};

export default async function UsersPage() {
  const session = await requirePermission("users.manage");
  const users = await getAdminUsers();

  return (
    <>
      <div className="admin-topbar">
        <div>
          <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>Access control</p>
          <h1 style={{ fontSize: "var(--text-xl)" }}>Users &amp; roles</h1>
        </div>
        <span className="small muted">Signed in as {session.username}</span>
      </div>

      <div className="admin-card">
        <h2>Create an account</h2>
        <p className="small muted">
          New accounts get a generated temporary password, shown once. The user must enrol an authenticator before any
          panel access is granted. Administrator accounts can only be created by an owner.
        </p>
        <ActionForm action={createUserAction} submitLabel="Create account">
          <div className="admin-grid">
            <div className="field">
              <label htmlFor="new-username">Username</label>
              <input id="new-username" name="username" type="text" required pattern="[a-z0-9._\-]{4,40}" autoComplete="off" />
            </div>
            <div className="field">
              <label htmlFor="new-display">Display name</label>
              <input id="new-display" name="displayName" type="text" required maxLength={120} />
            </div>
            <div className="field">
              <label htmlFor="new-email">Email (optional)</label>
              <input id="new-email" name="email" type="email" maxLength={200} />
            </div>
            <div className="field">
              <label htmlFor="new-role">Role</label>
              <select id="new-role" name="role" defaultValue="researcher">
                {ROLES.map((role) => (
                  <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                ))}
              </select>
            </div>
          </div>
        </ActionForm>
      </div>

      <div className="admin-card">
        <h2>Role matrix</h2>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Role</th>
                <th scope="col">Capabilities</th>
              </tr>
            </thead>
            <tbody>
              {ROLES.map((role) => (
                <tr key={role}>
                  <td>{ROLE_LABELS[role]}</td>
                  <td>{CAPABILITIES[role]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted">
          Permissions are enforced in every server action, not in the interface. Hiding a button is a courtesy, never a
          control.
        </p>
      </div>

      {users.map((user) => (
        <div className="admin-card" key={user.id}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
            <div>
              <strong>{user.display_name}</strong> <span className="mono small muted">{user.username}</span>
              <div className="small muted">
                {ROLE_LABELS[user.role as Role] ?? user.role} · created{" "}
                {new Date(user.created_at).toISOString().slice(0, 10)} ·{" "}
                {user.totp_confirmed_at ? "authenticator enrolled" : "enrolment pending"} · {user.active_sessions} active session
                {user.active_sessions === 1 ? "" : "s"}
              </div>
            </div>
            <span className="badge badge-plain" data-kind={user.is_active ? "concluded" : "unresolved"}>
              {user.is_active ? "active" : "deactivated"}
            </span>
          </div>

          {roleCan(session.role, "roles.manage") ? (
            <ActionForm action={changeRoleAction} submitLabel="Update role" >
              <input type="hidden" name="userId" value={user.id} />
              <div className="field">
                <label htmlFor={`role-${user.id}`}>Role</label>
                <select id={`role-${user.id}`} name="role" defaultValue={user.role}>
                  {ROLES.map((role) => (
                    <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                  ))}
                </select>
              </div>
            </ActionForm>
          ) : null}

          <ActionForm
            action={toggleActiveAction}
            submitLabel={user.is_active ? "Deactivate account" : "Reactivate account"}
            danger={user.is_active}
            confirmText={user.is_active ? "Deactivate this account and revoke its sessions?" : undefined}
          >
            <input type="hidden" name="userId" value={user.id} />
            <input type="hidden" name="activate" value={user.is_active ? "false" : "true"} />
            {user.is_active ? (
              <div className="field">
                <label htmlFor={`pw-${user.id}`}>Confirm with your password</label>
                <input id={`pw-${user.id}`} name="password" type="password" autoComplete="current-password" required />
              </div>
            ) : null}
          </ActionForm>
        </div>
      ))}
      {!users.length ? <div className="empty-state">No accounts yet. Run the bootstrap flow at /rstmc/login.</div> : null}
    </>
  );
}
