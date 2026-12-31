import type { Metadata } from "next";
import Link from "next/link";
import { getDocuments } from "@/lib/queries";
import { requirePermission } from "@/lib/admin/session";
import { documentAction } from "@/app/rstmc/actions/cases";
import { ActionForm } from "@/components/admin/action-form";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Document index", robots: { index: false, follow: false } };

export default async function AdminDocumentsPage() {
  await requirePermission("documents.edit");
  const { rows, types } = await getDocuments({});

  return (
    <>
      <div className="admin-topbar">
        <div>
          <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>Archive</p>
          <h1 style={{ fontSize: "var(--text-xl)" }}>Document index</h1>
        </div>
      </div>

      <div className="admin-card">
        <h2>Add document metadata</h2>
        <ActionForm action={documentAction} submitLabel="Add document">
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
              <label htmlFor="doc-publisher">Publisher</label>
              <input id="doc-publisher" name="publisher" type="text" maxLength={200} />
            </div>
            <div className="field">
              <label htmlFor="doc-date">Document date</label>
              <input id="doc-date" name="documentDate" type="date" />
            </div>
          </div>
          <div className="field">
            <label htmlFor="doc-url">External URL (the archive never hosts files)</label>
            <input id="doc-url" name="externalUrl" type="url" required maxLength={500} placeholder="https://" />
          </div>
        </ActionForm>
      </div>

      <div className="admin-card">
        <h2>Indexed documents ({rows.length})</h2>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Type</th>
                <th scope="col">Case</th>
                <th scope="col">Date</th>
                <th scope="col">Link status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.title}</td>
                  <td>{row.doc_type.replace(/_/g, " ")}</td>
                  <td>
                    {row.case_ref ? <Link href={`/case/${row.case_ref.replace(/^#/, "")}`}>{row.case_ref}</Link> : "—"}
                  </td>
                  <td className="mono">{formatDate(row.document_date)}</td>
                  <td>
                    <span className="badge badge-plain" data-kind={row.link_status === "ok" ? "concluded" : "unresolved"}>
                      {row.link_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted" style={{ marginTop: "0.5rem" }}>
          Document types in use: {types.map((type) => `${type.doc_type} (${type.count})`).join(", ") || "none"}.
        </p>
      </div>
    </>
  );
}
