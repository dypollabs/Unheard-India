import type { Metadata } from "next";
import { getSessionList } from "@/lib/admin/queries";
import { requirePermission } from "@/lib/admin/session";
import { revokeAllAction, revokeOneAction } from "@/app/rstmc/actions/sessions";
import { ActionForm } from "@/components/admin/action-form";

export const metadata: Metadata = { title: "Sessions", robots: { index: false, follow: false } };

export default async function SessionsPage() {
  const session = await requirePermission("security.read");
  const rows = await getSessionList();
  const now = Date.now();

  return (
    <>
      <div className="admin-topbar">
        <div>
          <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>Security</p>
          <h1 style={{ fontSize: "var(--text-xl)" }}>Active sessions</h1>
        </div>
        <span className="small muted">Idle timeout 30 min · absolute limit 12 h</span>
      </div>

      <div className="notice" data-tone="neutral">
        Session cookies are opaque and the database stores only their SHA-256 hash, so a database leak does not yield
        usable sessions. Network addresses are stored as keyed hashes for abuse triage only.
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">User</th>
              <th scope="col">Session</th>
              <th scope="col">Started</th>
              <th scope="col">Last seen</th>
              <th scope="col">Idle expiry</th>
              <th scope="col">Absolute expiry</th>
              <th scope="col">State</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const expired = new Date(row.absolute_expires_at).getTime() < now || new Date(row.idle_expires_at).getTime() < now;
              const state = row.revoked_at ? "revoked" : expired ? "expired" : "active";
              return (
                <tr key={row.id}>
                  <td>
                    {row.username}
                    {row.user_agent ? <div className="small muted" style={{ maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis" }}>{row.user_agent.slice(0, 60)}</div> : null}
                  </td>
                  <td className="mono small">{row.id.slice(0, 10)}…</td>
                  <td className="mono small">{new Date(row.created_at).toISOString().slice(5, 16).replace("T", " ")}</td>
                  <td className="mono small">{new Date(row.last_seen_at).toISOString().slice(5, 16).replace("T", " ")}</td>
                  <td className="mono small">{new Date(row.idle_expires_at).toISOString().slice(5, 16).replace("T", " ")}</td>
                  <td className="mono small">{new Date(row.absolute_expires_at).toISOString().slice(5, 16).replace("T", " ")}</td>
                  <td>
                    <span className="badge badge-plain" data-kind={state === "active" ? "concluded" : "unresolved"}>
                      {state}
                    </span>
                  </td>
                  <td>
                    {state === "active" ? (
                      <ActionForm action={revokeOneAction} submitLabel="Revoke" confirmText="Revoke this session immediately?">
                        <input type="hidden" name="sessionId" value={row.id} />
                      </ActionForm>
                    ) : (
                      <span className="small muted">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!rows.length ? <div className="empty-state">No sessions recorded.</div> : null}

      <div className="admin-card">
        <h2>Revoke every session for an account</h2>
        <p className="small muted">
          Use this after a suspected compromise or when someone leaves the project. The user keeps their account and
          must sign in again.
        </p>
        <ActionForm action={revokeAllAction} submitLabel="Revoke all sessions" confirmText="Revoke every session for this account?">
          <div className="field">
            <label htmlFor="userId">Account</label>
            <select id="userId" name="userId" required defaultValue="">
              <option value="" disabled>Select an account</option>
              {Array.from(new Map(rows.map((row) => [row.user_id, row.username])).entries()).map(([userId, username]) => (
                <option key={userId} value={userId}>
                  {username}
                </option>
              ))}
            </select>
          </div>
        </ActionForm>
        <p className="small muted">
          Current session: <span className="mono">{session.sessionId.slice(0, 10)}…</span> — revoking it signs you out on the
          next request.
        </p>
      </div>
    </>
  );
}
