import type { Metadata } from "next";
import { getAuditEntries } from "@/lib/admin/queries";
import { requirePermission } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Audit log", robots: { index: false, follow: false } };

export default async function AuditPage() {
  await requirePermission("audit.read");
  const rows = await getAuditEntries(300);

  return (
    <>
      <div className="admin-topbar">
        <div>
          <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>Security</p>
          <h1 style={{ fontSize: "var(--text-xl)" }}>Audit log</h1>
        </div>
        <span className="small muted">{rows.length} most recent entries</span>
      </div>

      <div className="notice" data-tone="neutral">
        Append-only: the database rejects UPDATE and DELETE on this table, so entries cannot be edited from within the
        application. Secrets, tokens and submission contents are never written here.
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">When (UTC)</th>
              <th scope="col">Actor</th>
              <th scope="col">Action</th>
              <th scope="col">Target</th>
              <th scope="col">Outcome</th>
              <th scope="col">Metadata</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="mono">{new Date(row.created_at).toISOString().slice(0, 19).replace("T", " ")}</td>
                <td>
                  {row.actor_label ?? row.actor_type}
                  <div className="small muted">{row.actor_type}</div>
                </td>
                <td className="mono">{row.action}</td>
                <td className="mono small">{row.target_type ? `${row.target_type}: ` : ""}{row.target_id ?? "—"}</td>
                <td>{row.outcome}</td>
                <td className="small mono" style={{ maxWidth: 280, wordBreak: "break-all" }}>
                  {row.metadata ? JSON.stringify(row.metadata).slice(0, 160) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length ? <div className="empty-state">No audit entries yet.</div> : null}
    </>
  );
}
