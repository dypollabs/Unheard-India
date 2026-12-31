import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/admin/session";
import { getHealth } from "@/lib/admin/queries";
import { getDatabaseMode, getRunner } from "@/db/client";
import { migrationStatus } from "@/db/migrate";
import { configWarnings, config } from "@/lib/env";

export const metadata: Metadata = { title: "Health & configuration", robots: { index: false, follow: false } };

export default async function HealthPage() {
  await requirePermission("security.read");
  const runner = await getRunner();
  const [mode, migrations, health] = await Promise.all([getDatabaseMode(), migrationStatus(runner), getHealth()]);
  const warnings = configWarnings();
  const startedAt = new Date().toISOString();

  return (
    <>
      <div className="admin-topbar">
        <div>
          <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>Operations</p>
          <h1 style={{ fontSize: "var(--text-xl)" }}>Health &amp; configuration</h1>
        </div>
        <span className="mono small muted">checked {startedAt.slice(0, 19).replace("T", " ")}Z</span>
      </div>

      <div className="admin-grid">
        <div className="admin-card">
          <h2>Runtime</h2>
          <dl className="kv">
            <dt>Database mode</dt>
            <dd>{mode === "embedded" ? "embedded (local)" : "server (Neon)"}</dd>
            <dt>Engine</dt>
            <dd style={{ fontSize: "0.7rem" }}>{health.version.split(" ").slice(0, 2).join(" ")}</dd>
            <dt>Canonical site URL</dt>
            <dd style={{ fontSize: "0.7rem" }}>{config.siteUrl}</dd>
            <dt>MCP write kill switch</dt>
            <dd>{config.mcpWriteDisabled ? "ENGAGED (read-only)" : "off"}</dd>
          </dl>
        </div>

        <div className="admin-card">
          <h2>Migrations</h2>
          <dl className="kv">
            <dt>Applied</dt>
            <dd>{migrations.appliedRows.length}</dd>
            <dt>Pending</dt>
            <dd>{migrations.pending.length}</dd>
          </dl>
          {migrations.pending.length ? (
            <p className="form-message" data-tone="error">Pending: {migrations.pending.join(", ")}</p>
          ) : (
            <p className="small muted">Schema is up to date. Run <span className="mono">npm run db:migrate</span> in CI before deploying.</p>
          )}
        </div>

        <div className="admin-card">
          <h2>Record counts</h2>
          <dl className="kv">
            <dt>Cases</dt>
            <dd>{health.counts?.cases ?? 0}</dd>
            <dt>Timeline events</dt>
            <dd>{health.counts?.events ?? 0}</dd>
            <dt>Sources</dt>
            <dd>{health.counts?.sources ?? 0}</dd>
            <dt>Documents</dt>
            <dd>{health.counts?.documents ?? 0}</dd>
            <dt>Submissions</dt>
            <dd>{health.counts?.submissions ?? 0}</dd>
            <dt>Search documents</dt>
            <dd>{health.counts?.search_docs ?? 0}</dd>
            <dt>Audit entries</dt>
            <dd>{health.counts?.audit ?? 0}</dd>
            <dt>MCP clients</dt>
            <dd>{health.counts?.mcp_clients ?? 0}</dd>
          </dl>
        </div>

        <div className="admin-card">
          <h2>Configuration warnings</h2>
          {warnings.length ? (
            <ul className="small" style={{ paddingLeft: "1rem", color: "var(--ink-soft)" }}>
              {warnings.map((warning) => (
                <li key={warning.key} style={{ marginBottom: "0.4rem" }}>
                  <span className="mono">{warning.key}</span>{" "}
                  <span className="badge badge-plain" data-kind={warning.level === "critical" ? "unresolved" : "ongoing"}>{warning.level}</span>
                  <div>{warning.message}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="small muted">All required configuration is present.</p>
          )}
          <p className="small muted" style={{ marginTop: "0.5rem" }}>
            Environment variable names are documented in <span className="mono">.env.example</span>. Values are never
            displayed here.
          </p>
        </div>
      </div>

      <div className="admin-card">
        <h2>Operational notes</h2>
        <ul className="small" style={{ paddingLeft: "1rem", color: "var(--ink-soft)" }}>
          <li>Search index refresh runs on publish and on document/source changes; a full rebuild is available from the MCP tools or by running the seed helper.</li>
          <li>Exports are generated on demand and recorded with version and hash in <span className="mono">export_jobs</span>.</li>
          <li>Backups are the operator&rsquo;s responsibility: use Neon point-in-time restore, and test a restore before launch. See docs/OPERATIONS.md.</li>
          <li>Health endpoints: <Link href="/api/health">/api/health</Link> (public, no internals).</li>
        </ul>
      </div>
    </>
  );
}
