import type { Metadata } from "next";
import Link from "next/link";
import { getDocuments, getArchiveYears, getStateFacts } from "@/lib/queries";
import { formatDate } from "@/lib/format";
import { single, type SearchParamsInput } from "@/lib/archive-url";

export const metadata: Metadata = {
  title: "Document index",
  description:
    "A metadata index of documents cited by the archive, linking to the original publisher. Files are never hosted, mirrored or proxied by Unheard India.",
  alternates: { canonical: "/documents" },
};

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<SearchParamsInput> }) {
  const params = await searchParams;
  const docType = single(params.type);
  const q = single(params.q);
  const yearParam = single(params.year);
  const year = yearParam ? Number(yearParam) : undefined;
  const [data, years, stateFacts] = await Promise.all([getDocuments({ docType, q, year }), getArchiveYears(), getStateFacts()]);

  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem" }}>
      <p className="eyebrow">Documents · metadata only</p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.5rem" }}>
        Document index
      </h1>
      <p className="muted measure">
        The archive stores metadata and provenance, never the file. Every entry links to the original publisher. Broken
        links are recorded as such and can be updated by an editor, with the change audited.
      </p>

      <form className="filters" method="get" action="/documents" style={{ marginTop: "1.25rem" }}>
        <div className="field">
          <label htmlFor="doc-q">Search titles or issuing authority</label>
          <input id="doc-q" name="q" type="search" defaultValue={q ?? ""} maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="doc-type">Document type</label>
          <select id="doc-type" name="type" defaultValue={docType ?? ""}>
            <option value="">All types</option>
            {data.types.map((type) => (
              <option key={type.doc_type} value={type.doc_type}>
                {type.doc_type.replace(/_/g, " ")} ({type.count})
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="doc-year">Year</label>
          <select id="doc-year" name="year" defaultValue={year ? String(year) : ""}>
            <option value="">All years</option>
            {years.map((y) => (
              <option key={y.year} value={y.year}>
                {y.year}
              </option>
            ))}
          </select>
        </div>
        <div className="field" style={{ alignSelf: "end" }}>
          <button className="btn" type="submit">
            Apply
          </button>
        </div>
      </form>

      <div className="chips">
        <span className="small muted">State filter is applied from the state pages.</span>
        {stateFacts
          .filter((s) => s.caseCount > 0)
          .slice(0, 5)
          .map((s) => (
            <Link className="chip" key={s.stateCode} href={`/states/${s.stateCode.toLowerCase().replace("in-", "")}`}>
              {s.nameEn}
            </Link>
          ))}
      </div>

      {data.rows.length ? (
        <div className="table-scroll">
          <table className="data-table">
            <caption className="sr-only">Indexed documents</caption>
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Type</th>
                <th scope="col">Issuing authority</th>
                <th scope="col">Date</th>
                <th scope="col">Case</th>
                <th scope="col">Source link</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((doc) => (
                <tr key={doc.id} id={`doc-${doc.id}`}>
                  <td>{doc.title}</td>
                  <td>{doc.doc_type.replace(/_/g, " ")}</td>
                  <td>{doc.issuing_authority ?? doc.publisher ?? "—"}</td>
                  <td className="mono">{formatDate(doc.document_date)}</td>
                  <td>
                    {doc.case_ref ? (
                      <Link href={`/case/${doc.case_ref.replace(/^#/, "")}`}>{doc.case_title}</Link>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td>
                    <a href={doc.external_url} target="_blank" rel="noopener noreferrer nofollow">
                      Publisher ↗
                    </a>
                    {doc.link_status !== "ok" ? <span className="small muted"> ({doc.link_status})</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state">No documents match these filters.</div>
      )}

      <p className="small muted" style={{ marginTop: "1rem" }}>
        Please report a broken or incorrect link through the <Link href="/contact">contact page</Link>. The archive does
        not host source files: no mirror, proxy or re-upload is offered, by design.
      </p>
    </div>
  );
}
