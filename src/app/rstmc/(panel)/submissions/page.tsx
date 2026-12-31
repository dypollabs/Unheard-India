import type { Metadata } from "next";
import Link from "next/link";
import { listSubmissions } from "@/lib/admin/queries";
import { requirePermission } from "@/lib/admin/session";
import { reviewSubmissionAction } from "@/app/rstmc/actions/submissions";
import { ActionForm } from "@/components/admin/action-form";
import { single, type SearchParamsInput } from "@/lib/archive-url";

export const metadata: Metadata = { title: "Submissions", robots: { index: false, follow: false } };

export default async function SubmissionsPage({ searchParams }: { searchParams: Promise<SearchParamsInput> }) {
  await requirePermission("submissions.read");
  const params = await searchParams;
  const status = single(params.status) ?? "new";
  const rows = await listSubmissions(status === "all" ? "" : status);

  return (
    <>
      <div className="admin-topbar">
        <div>
          <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>Editorial workflow</p>
          <h1 style={{ fontSize: "var(--text-xl)" }}>Submission queue</h1>
        </div>
        <div className="chips" style={{ margin: 0 }}>
          {["new", "in_review", "clarification", "approved", "rejected", "duplicate", "all"].map((option) => (
            <Link className="chip" key={option} href={`/rstmc/submissions?status=${option}`} aria-current={status === option ? "true" : undefined}>
              {option.replace(/_/g, " ")}
            </Link>
          ))}
        </div>
      </div>

      <div className="notice" data-tone="neutral">
        Submissions are private. Approving one does not publish anything — publication requires a separate editorial
        action on a case, with source verification. Network addresses are stored only as keyed hashes.
      </div>

      {rows.map((row) => (
        <div className="admin-card" key={row.id}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
            <div>
              <strong>{row.kind.replace(/_/g, " ")}</strong>{" "}
              <span className="mono small muted">{row.reference}</span>
            </div>
            <span className="badge badge-plain" data-kind={row.status === "approved" ? "concluded" : row.status === "rejected" ? "unresolved" : "under_review"}>
              {row.status.replace(/_/g, " ")}
            </span>
          </div>
          <p className="small" style={{ marginTop: "0.5rem", whiteSpace: "pre-wrap" }}>{row.message}</p>
          <dl className="kv small" style={{ marginTop: "0.5rem" }}>
            <dt>From</dt>
            <dd style={{ fontFamily: "var(--font-body)" }}>{row.name ?? "anonymous"}{row.email ? ` · ${row.email}` : ""}</dd>
            <dt>Case reference</dt>
            <dd>{row.case_reference ?? "—"}</dd>
            <dt>Supporting link</dt>
            <dd style={{ fontFamily: "var(--font-body)", wordBreak: "break-all" }}>{row.supporting_url ?? "—"}</dd>
            <dt>Received</dt>
            <dd>{new Date(row.created_at).toISOString().slice(0, 16).replace("T", " ")}</dd>
          </dl>

          <ActionForm action={reviewSubmissionAction} submitLabel="Record decision">
            <input type="hidden" name="id" value={row.id} />
            <div className="admin-grid">
              <div className="field">
                <label htmlFor={`decision-${row.id}`}>Decision</label>
                <select id={`decision-${row.id}`} name="decision" defaultValue="in_review">
                  <option value="in_review">Mark in review</option>
                  <option value="clarification">Request clarification</option>
                  <option value="approved">Approve (editorial use)</option>
                  <option value="rejected">Reject</option>
                  <option value="duplicate">Duplicate</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor={`notes-${row.id}`}>Private reviewer notes</label>
                <textarea id={`notes-${row.id}`} name="notes" rows={2} maxLength={4000} />
              </div>
            </div>
          </ActionForm>
        </div>
      ))}
      {!rows.length ? <div className="empty-state">Nothing in this queue.</div> : null}
    </>
  );
}
