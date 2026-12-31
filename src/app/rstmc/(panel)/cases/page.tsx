import type { Metadata } from "next";
import Link from "next/link";
import { listAdminCases } from "@/lib/admin/queries";
import { requireSession } from "@/lib/admin/session";
import { roleCan } from "@/lib/admin/rbac";
import { single, type SearchParamsInput } from "@/lib/archive-url";

export const metadata: Metadata = { title: "Cases", robots: { index: false, follow: false } };

export default async function AdminCasesPage({ searchParams }: { searchParams: Promise<SearchParamsInput> }) {
  const params = await searchParams;
  const session = await requireSession();
  const q = single(params.q) ?? "";
  const workflow = single(params.workflow) ?? "";
  const rows = await listAdminCases(q, workflow);

  return (
    <>
      <div className="admin-topbar">
        <div>
          <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>Archive</p>
          <h1 style={{ fontSize: "var(--text-xl)" }}>Cases</h1>
        </div>
        {roleCan(session.role, "content.create") ? (
          <Link className="btn" href="/rstmc/cases/new">
            New draft case
          </Link>
        ) : null}
      </div>

      <form className="filters" method="get" action="/rstmc/cases">
        <div className="field">
          <label htmlFor="q">Search title or Case ID</label>
          <input id="q" name="q" type="search" defaultValue={q} maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="workflow">Workflow state</label>
          <select id="workflow" name="workflow" defaultValue={workflow}>
            <option value="">All</option>
            {["draft", "in_review", "approved", "published", "unpublished", "archived"].map((state) => (
              <option key={state} value={state}>
                {state.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>
        <div className="field" style={{ alignSelf: "end" }}>
          <button className="btn btn-secondary" type="submit">
            Filter
          </button>
        </div>
      </form>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Case ID</th>
              <th scope="col">Title</th>
              <th scope="col">State</th>
              <th scope="col">Status</th>
              <th scope="col">Sensitivity</th>
              <th scope="col">Events</th>
              <th scope="col">Version</th>
              <th scope="col">Updated</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="mono">
                  <Link href={`/rstmc/cases/${row.id}`}>{row.permanent_id}</Link>
                </td>
                <td>{row.title_en}</td>
                <td>{row.workflow_state.replace(/_/g, " ")}</td>
                <td>{row.status_name ?? "—"}</td>
                <td>{row.sensitivity}</td>
                <td className="mono">{row.event_count}</td>
                <td className="mono">v{row.version}</td>
                <td className="mono">{new Date(row.updated_at).toISOString().slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length ? <div className="empty-state">No cases match.</div> : null}
      <p className="small muted" style={{ marginTop: "0.75rem" }}>
        Case IDs are issued on creation and cannot be edited or regenerated. Records sort by last update here only —
        public listings stay chronological.
      </p>
    </>
  );
}
