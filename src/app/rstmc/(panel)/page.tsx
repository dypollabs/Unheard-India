import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/lib/admin/session";
import { getDatabaseMode, getRunner } from "@/db/client";
import { configWarnings } from "@/lib/env";
import { migrationStatus } from "@/db/migrate";
import { ROLE_LABELS, permissionsForRole } from "@/lib/admin/rbac";

export const metadata: Metadata = { title: "Overview", robots: { index: false, follow: false } };

export default async function AdminDashboard() {
  const session = await getSession();
  const runner = await getRunner();
  const mode = await getDatabaseMode();

  const [caseCounts, submissionCounts, recentAudit, migrations, consistency] = await Promise.all([
    runner.query<{ workflow_state: string; count: number }>(
      "select workflow_state, count(*)::int as count from cases group by 1 order by 2 desc",
    ),
    runner.query<{ status: string; count: number }>(
      "select status, count(*)::int as count from submissions group by 1 order by 2 desc",
    ),
    permissionsForRole(session!.role).includes("audit.read")
      ? runner.query<{ created_at: Date; actor_type: string; actor_label: string | null; action: string; outcome: string; target_id: string | null }>(
          "select created_at, actor_type, actor_label, action, outcome, target_id from audit_log order by created_at desc limit 10",
        )
      : Promise.resolve({ rows: [] }),
    migrationStatus(runner),
    runner.query<{ unpublished_drafts: number; stale_sources: number; broken_documents: number; unidentified_events: number }>(
      `select
         (select count(*) from cases where workflow_state in ('draft','in_review'))::int as unpublished_drafts,
         (select count(*) from timeline_events e join cases c on c.id = e.case_id
             where c.workflow_state = 'published' and e.is_public
               and not exists (select 1 from citations ci where ci.event_id = e.id))::int as stale_sources,
         (select count(*) from documents where link_status <> 'ok' and is_public)::int as broken_documents,
         (select count(*) from timeline_events where event_date is null and date_precision <> 'unknown')::int as unidentified_events`,
    ),
  ]);

  const warnings = configWarnings();
  const checks = consistency.rows[0];

  return (
    <>
      <div className="admin-topbar">
        <div>
          <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>Control panel</p>
          <h1 style={{ fontSize: "var(--text-xl)" }}>Overview</h1>
        </div>
        <div className="small muted">
          Signed in as <strong>{session!.displayName}</strong> · {ROLE_LABELS[session!.role]}
        </div>
      </div>

      <div className="admin-grid">
        <div className="admin-card">
          <h2>Cases by workflow state</h2>
          <dl className="kv">
            {caseCounts.rows.map((row) => (
              <div key={row.workflow_state} style={{ display: "contents" }}>
                <dt>{row.workflow_state.replace(/_/g, " ")}</dt>
                <dd>{row.count}</dd>
              </div>
            ))}
            {!caseCounts.rows.length ? <dd className="muted">No cases yet.</dd> : null}
          </dl>
          <Link className="btn btn-sm" href="/rstmc/cases" style={{ marginTop: "0.75rem" }}>
            Manage cases
          </Link>
        </div>

        <div className="admin-card">
          <h2>Submission queue</h2>
          <dl className="kv">
            {submissionCounts.rows.map((row) => (
              <div key={row.status} style={{ display: "contents" }}>
                <dt>{row.status.replace(/_/g, " ")}</dt>
                <dd>{row.count}</dd>
              </div>
            ))}
            {!submissionCounts.rows.length ? <dd className="muted">Queue is empty.</dd> : null}
          </dl>
          <Link className="btn btn-sm" href="/rstmc/submissions" style={{ marginTop: "0.75rem" }}>
            Open queue
          </Link>
        </div>

        <div className="admin-card">
          <h2>Data-quality checks</h2>
          <dl className="kv">
            <dt>Unpublished drafts</dt>
            <dd>{checks?.unpublished_drafts ?? 0}</dd>
            <dt>Published events without a citation</dt>
            <dd>{checks?.stale_sources ?? 0}</dd>
            <dt>Documents with a broken link</dt>
            <dd>{checks?.broken_documents ?? 0}</dd>
            <dt>Events missing a date</dt>
            <dd>{checks?.unidentified_events ?? 0}</dd>
          </dl>
          <p className="small muted" style={{ marginTop: "0.5rem" }}>
            These are editorial prompts, not errors — an uncited event is a gap to close, not a violation.
          </p>
        </div>

        <div className="admin-card">
          <h2>Configuration</h2>
          <dl className="kv">
            <dt>Database mode</dt>
            <dd>{mode === "embedded" ? "embedded local" : "Neon / server"}</dd>
            <dt>Pending migrations</dt>
            <dd>{migrations.pending.length}</dd>
            <dt>Warnings</dt>
            <dd>{warnings.length}</dd>
          </dl>
          {warnings.length ? (
            <ul className="small" style={{ paddingLeft: "1rem", marginTop: "0.5rem", color: "var(--ink-soft)" }}>
              {warnings.slice(0, 4).map((warning) => (
                <li key={warning.key}>
                  <span className="mono">{warning.key}</span> — {warning.message}
                </li>
              ))}
            </ul>
          ) : (
            <p className="small muted" style={{ marginTop: "0.5rem" }}>No configuration warnings.</p>
          )}
          <Link className="btn btn-sm btn-secondary" href="/rstmc/health" style={{ marginTop: "0.75rem" }}>
            Health detail
          </Link>
        </div>
      </div>

      {permissionsForRole(session!.role).includes("audit.read") ? (
        <div className="admin-card">
          <h2>Recent administrative activity</h2>
          {recentAudit.rows.length ? (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">When</th>
                    <th scope="col">Actor</th>
                    <th scope="col">Action</th>
                    <th scope="col">Outcome</th>
                    <th scope="col">Target</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAudit.rows.map((row, index) => (
                    <tr key={index}>
                      <td className="mono">{new Date(row.created_at).toISOString().slice(0, 16).replace("T", " ")}</td>
                      <td>{row.actor_label ?? row.actor_type}</td>
                      <td className="mono">{row.action}</td>
                      <td>{row.outcome}</td>
                      <td className="mono small">{row.target_id ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="small muted">No audit entries yet.</p>
          )}
          <Link className="small" href="/rstmc/audit">Full audit log →</Link>
        </div>
      ) : null}
    </>
  );
}
