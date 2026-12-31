import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminCase, getTaxonomies } from "@/lib/admin/queries";
import { requireSession } from "@/lib/admin/session";
import { roleCan } from "@/lib/admin/rbac";
import { listLocations } from "@/lib/admin/cases";
import {
  addEventAction,
  addSourceAction,
  changeLogAction,
  coverAction,
  documentAction,
  locationAction,
  publishCaseAction,
  statusAction,
  unpublishCaseAction,
  updateCaseAction,
} from "@/app/rstmc/actions/cases";
import { ActionForm } from "@/components/admin/action-form";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Case editor", robots: { index: false, follow: false } };

export default async function CaseEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireSession();
  const data = await getAdminCase(id);
  if (!data) notFound();

  const [{ categories, statuses }, locationList] = await Promise.all([getTaxonomies(), listLocations()]);
  const { record } = data;
  const publicPath = `/case/${record.permanent_id.replace(/^#/, "")}`;

  return (
    <>
      <div className="admin-topbar">
        <div>
          <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>
            <Link href="/rstmc/cases">Cases</Link> / {record.permanent_id}
          </p>
          <h1 style={{ fontSize: "var(--text-xl)" }}>{record.title_en}</h1>
          <p className="small muted" style={{ margin: 0 }}>
            {record.workflow_state.replace(/_/g, " ")} · v{record.version} · {record.sensitivity} sensitivity
            {record.is_demo ? " · demonstration record" : ""}
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Link className="btn btn-secondary btn-sm" href={publicPath} target="_blank">
            View public page
          </Link>
          <a className="btn btn-secondary btn-sm" href={`/exports/case/${record.permanent_id.replace(/^#/, "")}`}>
            Download PDF
          </a>
        </div>
      </div>

      <div className="admin-card">
        <h2>Permanent identity</h2>
        <dl className="kv">
          <dt>Case ID</dt>
          <dd>{record.permanent_id}</dd>
          <dt>Canonical path</dt>
          <dd>{publicPath}</dd>
          <dt>Issued</dt>
          <dd>{record.identity_issued_at ? new Date(record.identity_issued_at).toISOString().slice(0, 10) : "—"}</dd>
          <dt>Payload hash</dt>
          <dd style={{ wordBreak: "break-all", fontSize: "0.7rem" }}>{record.identity_hash?.slice(0, 24) ?? "—"}…</dd>
        </dl>
        <p className="small muted">
          The identity payload is pinned at issuance. Editing any field on this page cannot change it; the database
          rejects such an update by trigger. Privileged migrations are the only path, and they are audited.
        </p>
      </div>

      {roleCan(session.role, "content.edit") ? (
        <div className="admin-card">
          <h2>Metadata</h2>
          <ActionForm action={updateCaseAction} submitLabel="Save changes">
            <input type="hidden" name="caseId" value={record.id} />
            <input type="hidden" name="version" value={record.version} />
            <div className="field">
              <label htmlFor="titleEn">Title (English)</label>
              <input id="titleEn" name="titleEn" type="text" defaultValue={record.title_en} required minLength={6} maxLength={200} />
            </div>
            <div className="field">
              <label htmlFor="summaryEn">Summary</label>
              <textarea id="summaryEn" name="summaryEn" rows={3} defaultValue={record.summary_en} required minLength={20} maxLength={600} />
            </div>
            <div className="field">
              <label htmlFor="bodyEn">Editorial overview</label>
              <textarea id="bodyEn" name="bodyEn" rows={8} defaultValue={record.body_en ?? ""} maxLength={20000} />
            </div>
            <div className="admin-grid">
              <div className="field">
                <label htmlFor="categoryId">Category</label>
                <select id="categoryId" name="categoryId" defaultValue={record.category_id ?? ""}>
                  <option value="">Unassigned</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name_en}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="statusId">Status</label>
                <select id="statusId" name="statusId" defaultValue={record.status_id ?? ""}>
                  <option value="">Unassigned</option>
                  {statuses.map((status) => (
                    <option key={status.id} value={status.id}>{status.name_en}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="sensitivity">Sensitivity</label>
                <select id="sensitivity" name="sensitivity" defaultValue={record.sensitivity}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="startedOn">First documented date</label>
                <input id="startedOn" name="startedOn" type="date" defaultValue={record.started_on ?? ""} />
              </div>
            </div>
          </ActionForm>
        </div>
      ) : null}

      {roleCan(session.role, "content.publish") ? (
        <div className="admin-card">
          <h2>Publication</h2>
          <p className="small muted">
            Publishing requires the explicit permission and records a public change-log entry. A human decision is
            required — no automated process or AI agent can publish without this permission.
          </p>
          <ActionForm action={publishCaseAction} submitLabel="Publish record">
            <input type="hidden" name="caseId" value={record.id} />
            <div className="field">
              <label htmlFor="changeSummary">Public change-log summary</label>
              <input id="changeSummary" name="changeSummary" type="text" defaultValue="Initial publication after editorial review." maxLength={400} />
            </div>
          </ActionForm>
          <hr />
          <ActionForm
            action={unpublishCaseAction}
            submitLabel="Unpublish (needs password)"
            danger
            confirmText="Unpublishing removes the record from public listings. Continue?"
          >
            <input type="hidden" name="caseId" value={record.id} />
            <div className="field">
              <label htmlFor="reason">Reason</label>
              <input id="reason" name="reason" type="text" maxLength={300} />
            </div>
            <div className="field">
              <label htmlFor="password">Confirm with your password</label>
              <input id="password" name="password" type="password" autoComplete="current-password" required />
            </div>
          </ActionForm>
        </div>
      ) : null}

      <div className="admin-grid">
        <div className="admin-card">
          <h2>Timeline ({data.events.length})</h2>
          <ul className="timeline-mini" style={{ padding: 0, maxHeight: 320, overflowY: "auto" }}>
            {data.events.map((event) => (
              <li key={event.id}>
                <time>{event.event_date ? formatDate(event.event_date) : event.date_precision}</time>
                <div>
                  {event.title_en}
                  <div className="small muted">
                    {event.confidence} · {event.citation_count} citation{event.citation_count === 1 ? "" : "s"}
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {roleCan(session.role, "timeline.edit") ? (
            <details style={{ marginTop: "0.75rem" }}>
              <summary style={{ cursor: "pointer", fontWeight: 600 }}>Add timeline event</summary>
              <ActionForm action={addEventAction} submitLabel="Add event" className="admin-form" >
                <input type="hidden" name="caseId" value={record.id} />
                <div className="field">
                  <label htmlFor="event-title">Title</label>
                  <input id="event-title" name="titleEn" type="text" required minLength={4} maxLength={200} />
                </div>
                <div className="field">
                  <label htmlFor="event-desc">Description</label>
                  <textarea id="event-desc" name="descriptionEn" rows={3} required minLength={10} maxLength={4000} />
                </div>
                <div className="admin-grid">
                  <div className="field">
                    <label htmlFor="event-date">Date</label>
                    <input id="event-date" name="eventDate" type="date" />
                  </div>
                  <div className="field">
                    <label htmlFor="event-precision">Date precision</label>
                    <select id="event-precision" name="datePrecision" defaultValue="exact">
                      {["exact", "month", "year", "approximate", "unknown"].map((precision) => (
                        <option key={precision} value={precision}>{precision}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="event-label">Date label (if uncertain)</label>
                    <input id="event-label" name="dateLabel" type="text" maxLength={80} placeholder="e.g. c. 1984" />
                  </div>
                  <div className="field">
                    <label htmlFor="event-type">Event type</label>
                    <input id="event-type" name="eventType" type="text" defaultValue="development" maxLength={40} />
                  </div>
                  <div className="field">
                    <label htmlFor="event-confidence">Confidence</label>
                    <select id="event-confidence" name="confidence" defaultValue="reported">
                      {["verified", "reported", "alleged", "disputed", "unverified"].map((state) => (
                        <option key={state} value={state}>{state}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </ActionForm>
            </details>
          ) : null}
        </div>

        <div className="admin-card">
          <h2>Sources ({data.sources.length})</h2>
          <ul className="small" style={{ paddingLeft: "1rem", maxHeight: 240, overflowY: "auto" }}>
            {data.sources.map((source) => (
              <li key={source.id}>
                {source.title} <span className="badge badge-plain">{source.credibility}</span>
              </li>
            ))}
          </ul>

          {roleCan(session.role, "sources.edit") ? (
            <details style={{ marginTop: "0.75rem" }}>
              <summary style={{ cursor: "pointer", fontWeight: 600 }}>Add source</summary>
              <ActionForm action={addSourceAction} submitLabel="Add source">
                <input type="hidden" name="caseId" value={record.id} />
                <div className="field">
                  <label htmlFor="source-title">Title</label>
                  <input id="source-title" name="title" type="text" required minLength={4} maxLength={300} />
                </div>
                <div className="admin-grid">
                  <div className="field">
                    <label htmlFor="source-type">Source type</label>
                    <select id="source-type" name="sourceType" defaultValue="government_report">
                      {["court_record", "government_report", "primary_source", "newspaper", "independent_reporting", "witness_statement", "other"].map((type) => (
                        <option key={type} value={type}>{type.replace(/_/g, " ")}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="source-cred">Credibility label</label>
                    <select id="source-cred" name="credibility" defaultValue="official">
                      {["official", "primary_source", "independent_reporting", "unverified"].map((label) => (
                        <option key={label} value={label}>{label.replace(/_/g, " ")}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="source-publisher">Publisher</label>
                  <input id="source-publisher" name="publisher" type="text" maxLength={200} />
                </div>
                <div className="field">
                  <label htmlFor="source-url">URL</label>
                  <input id="source-url" name="url" type="url" maxLength={500} placeholder="https://" />
                </div>
                <div className="admin-grid">
                  <div className="field">
                    <label htmlFor="source-published">Published</label>
                    <input id="source-published" name="publishedOn" type="date" />
                  </div>
                  <div className="field">
                    <label htmlFor="source-accessed">Accessed</label>
                    <input id="source-accessed" name="accessedOn" type="date" />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="source-note">Note</label>
                  <textarea id="source-note" name="note" rows={2} maxLength={1000} />
                </div>
              </ActionForm>
            </details>
          ) : null}
        </div>
      </div>

      <div className="admin-grid">
        {roleCan(session.role, "content.edit") ? (
          <div className="admin-card">
            <h2>Status change</h2>
            <p className="small muted">
              Every change requires a public explanation, is written to the status history and appears in the change log.
            </p>
            <ActionForm action={statusAction} submitLabel="Change status">
              <input type="hidden" name="caseId" value={record.id} />
              <div className="field">
                <label htmlFor="statusId-change">New status</label>
                <select id="statusId-change" name="statusId" required defaultValue="">
                  <option value="" disabled>Select</option>
                  {statuses.map((status) => (
                    <option key={status.id} value={status.id}>{status.name_en}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="explanation">Public explanation</label>
                <textarea id="explanation" name="explanation" rows={3} required minLength={10} maxLength={1000} />
              </div>
            </ActionForm>
          </div>
        ) : null}

        {roleCan(session.role, "content.edit") ? (
          <div className="admin-card">
            <h2>Change log / correction</h2>
            <ActionForm action={changeLogAction} submitLabel="Add entry">
              <input type="hidden" name="caseId" value={record.id} />
              <div className="field">
                <label htmlFor="kind">Kind</label>
                <select id="kind" name="kind" defaultValue="update">
                  <option value="update">Update</option>
                  <option value="correction">Correction</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="summary">Public summary</label>
                <input id="summary" name="summary" type="text" required minLength={5} maxLength={400} />
              </div>
              <div className="field">
                <label htmlFor="correctionNote">Correction note (what changed and why)</label>
                <textarea id="correctionNote" name="correctionNote" rows={2} maxLength={2000} />
              </div>
            </ActionForm>
          </div>
        ) : null}
      </div>

      <div className="admin-grid">
        {roleCan(session.role, "media.edit") ? (
          <div className="admin-card">
            <h2>Cover image</h2>
            <p className="small muted">
              Use a site asset path (<span className="mono">/assets/covers/…</span>) or an https URL. Illustrative media
              must stay marked as illustrative — it is never presented as evidence.
            </p>
            <ActionForm action={coverAction} submitLabel="Update cover">
              <input type="hidden" name="caseId" value={record.id} />
              <div className="field">
                <label htmlFor="cover-url">Image path or URL</label>
                <input id="cover-url" name="url" type="text" defaultValue={record.cover_image_url ?? ""} required maxLength={500} />
              </div>
              <div className="field">
                <label htmlFor="cover-alt">Alt text (required for accessibility)</label>
                <input id="cover-alt" name="alt" type="text" defaultValue={record.cover_image_alt ?? ""} required maxLength={300} />
              </div>
              <div className="field">
                <label htmlFor="cover-credit">Credit</label>
                <input id="cover-credit" name="credit" type="text" defaultValue={record.cover_image_credit ?? ""} maxLength={200} />
              </div>
              <label className="checkbox">
                <input type="checkbox" name="isIllustrative" defaultChecked={record.cover_is_illustrative} />
                <span>This image is illustrative and must be labelled as such publicly.</span>
              </label>
            </ActionForm>
          </div>
        ) : null}

        <div className="admin-card">
          <h2>Locations</h2>
          <ul className="small" style={{ paddingLeft: "1rem" }}>
            {data.locations.map((location) => (
              <li key={location.id}>
                {location.name_en} <span className="muted">({location.kind}{location.state_code ? `, ${location.state_code}` : ""})</span>
              </li>
            ))}
          </ul>
          <ActionForm action={locationAction} submitLabel="Link location">
            <input type="hidden" name="caseId" value={record.id} />
            <div className="field">
              <label htmlFor="locationId">Location</label>
              <select id="locationId" name="locationId" required defaultValue="">
                <option value="" disabled>Select</option>
                {locationList.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.nameEn} ({location.kind})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="roleEn">Role in record</label>
              <input id="roleEn" name="roleEn" type="text" placeholder="Documented location" maxLength={200} />
            </div>
          </ActionForm>
        </div>
      </div>

      {roleCan(session.role, "documents.edit") ? (
        <div className="admin-card">
          <h2>Add document metadata</h2>
          <p className="small muted">
            Metadata and external links only. There is no upload path: the archive never hosts, mirrors or proxies source
            files.
          </p>
          <ActionForm action={documentAction} submitLabel="Add document">
            <input type="hidden" name="caseId" value={record.id} />
            <div className="admin-grid">
              <div className="field">
                <label htmlFor="doc-title">Title</label>
                <input id="doc-title" name="title" type="text" required maxLength={300} />
              </div>
              <div className="field">
                <label htmlFor="doc-type">Type</label>
                <input id="doc-type" name="docType" type="text" defaultValue="other" maxLength={60} />
              </div>
              <div className="field">
                <label htmlFor="doc-authority">Issuing authority</label>
                <input id="doc-authority" name="issuingAuthority" type="text" maxLength={200} />
              </div>
              <div className="field">
                <label htmlFor="doc-date">Document date</label>
                <input id="doc-date" name="documentDate" type="date" />
              </div>
            </div>
            <div className="field">
              <label htmlFor="doc-url">External URL</label>
              <input id="doc-url" name="externalUrl" type="url" required maxLength={500} placeholder="https://" />
            </div>
          </ActionForm>
        </div>
      ) : null}

      <div className="admin-grid">
        <div className="admin-card">
          <h2>Change log history</h2>
          <ul className="timeline-mini" style={{ padding: 0 }}>
            {data.changeLog.map((entry, index) => (
              <li key={index}>
                <time>{new Date(entry.changed_at).toISOString().slice(0, 10)}</time>
                <div>
                  <span className="badge badge-plain">{entry.kind}</span> {entry.summary}
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="admin-card">
          <h2>Status history</h2>
          <ul className="timeline-mini" style={{ padding: 0 }}>
            {data.statusHistory.map((entry, index) => (
              <li key={index}>
                <time>{new Date(entry.changed_at).toISOString().slice(0, 10)}</time>
                <div>
                  <strong>{entry.name_en}</strong> — {entry.explanation}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {record.is_demo ? (
        <p className="notice" data-tone="warning">
          This is a demonstration record. Publishing it again would publish fictional content: replace it with researched
          material before launch.
        </p>
      ) : null}
    </>
  );
}
