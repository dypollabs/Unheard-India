import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { CaseCard } from "@/components/case-card";
import { getCaseCards, getStatusesWithCounts, getArchiveStats } from "@/lib/queries";
import { LOCALE_COOKIE, localeFromCookies } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "Case status dashboard",
  description:
    "Definitions and counts for every case status in the Unheard India archive — ongoing, unresolved, under review, concluded and reopened — with direct links into each status.",
  alternates: { canonical: "/status" },
};

export default async function StatusPage() {
  const cookieStore = await cookies();
  const locale = localeFromCookies(cookieStore.get(LOCALE_COOKIE)?.value);
  const [statuses, stats, openCases, concludedCases] = await Promise.all([
    getStatusesWithCounts(),
    getArchiveStats(),
    getCaseCards({ status: "unresolved", perPage: 3 }),
    getCaseCards({ status: "concluded", perPage: 3 }),
  ]);

  const max = Math.max(...statuses.map((s) => s.caseCount), 1);

  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem" }}>
      <p className="eyebrow">Status · {formatNumber(stats.publishedCases)} published records</p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.5rem" }}>
        Case status
      </h1>
      <p className="muted measure">
        A status describes the documentation, not the underlying reality. &ldquo;Unresolved&rdquo; means the archive holds
        no documented conclusion — it never implies that the matter has ended, and it is not a judgement about any
        authority&rsquo;s conduct.
      </p>

      <div className="stat-grid" style={{ marginTop: "1.5rem" }}>
        <div className="stat-card">
          <div className="stat-value">{formatNumber(stats.pendingCases)}</div>
          <div className="stat-label">Open or unresolved</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatNumber(stats.concludedCases)}</div>
          <div className="stat-label">Concluded with a documented outcome</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatNumber(stats.publishedCases)}</div>
          <div className="stat-label">Total published</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatNumber(stats.timelineEvents)}</div>
          <div className="stat-label">Documented timeline events</div>
        </div>
      </div>

      <section className="section">
        <h2 className="section-title" style={{ fontSize: "var(--text-lg)", marginBottom: "0.75rem" }}>
          Status definitions and counts
        </h2>
        <div className="table-scroll">
          <table className="data-table">
            <caption className="sr-only">Status definitions, counts and browsing links</caption>
            <thead>
              <tr>
                <th scope="col">Status</th>
                <th scope="col">Definition</th>
                <th scope="col">Cases</th>
                <th scope="col">Browse</th>
              </tr>
            </thead>
            <tbody>
              {statuses.map((status) => (
                <tr key={status.slug} id={status.slug}>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <span className="badge" data-kind={status.kind}>
                      {status.nameEn}
                    </span>
                  </td>
                  <td className="small">{status.definitionEn}</td>
                  <td className="mono">{status.caseCount}</td>
                  <td>
                    <Link href={`/archive?status=${status.slug}`}>Open archive →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="chart" style={{ marginTop: "1.25rem" }} role="img" aria-label="Cases by status">
          {statuses.map((status) => (
            <div className="chart-row" key={`bar-${status.slug}`}>
              <span>{status.nameEn}</span>
              <span className="chart-bar">
                <span style={{ width: `${Math.round((status.caseCount / max) * 100)}%` }} />
              </span>
              <span className="chart-value">{status.caseCount}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2 className="section-title" style={{ fontSize: "var(--text-lg)" }}>
              Unresolved matters
            </h2>
            <p className="section-note">
              These records remain open. Their timelines end on the last documented development rather than on a
              conclusion.
            </p>
          </div>
          <Link className="section-link" href="/archive?status=unresolved">
            View all unresolved →
          </Link>
        </div>
        <div className="case-grid">
          {openCases.items.map((item) => (
            <CaseCard key={item.id} item={item} locale={locale} />
          ))}
        </div>
      </section>

      <section className="section" style={{ borderBottom: 0 }}>
        <div className="section-head">
          <div>
            <h2 className="section-title" style={{ fontSize: "var(--text-lg)" }}>
              Concluded with a cited outcome
            </h2>
            <p className="section-note">
              A conclusion is only recorded where a terminal outcome — judgment, closed inquiry or official finding — is
              cited in the record.
            </p>
          </div>
          <Link className="section-link" href="/archive?status=concluded">
            View all concluded →
          </Link>
        </div>
        <div className="case-grid">
          {concludedCases.items.map((item) => (
            <CaseCard key={item.id} item={item} locale={locale} />
          ))}
        </div>
      </section>
    </div>
  );
}
