import type { Metadata } from "next";
import Link from "next/link";
import { getInsights, getStateFacts } from "@/lib/queries";
import { stateName } from "@/lib/india";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "India-wide insights",
  description:
    "Documented counts across categories, states, years and statuses in the Unheard India archive, with definitions, coverage notes and explicit limitations on what the data cannot support.",
  alternates: { canonical: "/insights" },
};

export default async function InsightsPage() {
  const [insights, stateFacts] = await Promise.all([getInsights(), getStateFacts()]);
  const maxCategory = Math.max(...insights.byCategory.map((c) => c.count), 1);
  const maxYear = Math.max(...insights.byYear.map((y) => y.count), 1);

  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem" }}>
      <p className="eyebrow">Insights · computed from published records</p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.5rem" }}>
        The archive in aggregate
      </h1>
      <p className="muted measure">
        Every figure on this page is computed at request time from published records. Nothing is hard-coded, and nothing
        here supports a causal claim about institutions, regions or policy.
      </p>

      <div className="notice" data-tone="neutral" style={{ marginTop: "1.25rem" }}>
        <strong>Coverage and limitations.</strong> The archive holds {formatNumber(insights.stats.publishedCases)}{" "}
        records for a demonstration deployment. Counts describe what is documented here — not the number of such matters
        in India, and not a rate per population. States with fewer than three records are excluded from composite
        indicators. Read the <Link href="/methodology#insights">methodology</Link> before drawing conclusions.
      </div>

      <section className="section">
        <h2 className="section-title" style={{ fontSize: "var(--text-lg)", marginBottom: "0.6rem" }}>
          Cases by category
        </h2>
        <div className="chart" role="img" aria-label="Bar chart of cases by category">
          {insights.byCategory.map((row) => (
            <div className="chart-row" key={row.label}>
              <span>{row.label}</span>
              <span className="chart-bar">
                <span style={{ width: `${Math.round((row.count / maxCategory) * 100)}%` }} />
              </span>
              <span className="chart-value">{row.count}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="section-title" style={{ fontSize: "var(--text-lg)", marginBottom: "0.6rem" }}>
          Cases by year of first documented event
        </h2>
        <div className="table-scroll">
          <table className="data-table">
            <caption className="sr-only">Cases by year started</caption>
            <thead>
              <tr>
                <th scope="col">Year</th>
                <th scope="col">Cases</th>
                <th scope="col">Share</th>
                <th scope="col">Year archive</th>
              </tr>
            </thead>
            <tbody>
              {insights.byYear.map((row) => (
                <tr key={row.year}>
                  <td className="mono">{row.year}</td>
                  <td className="mono">{row.count}</td>
                  <td>
                    <span className="chart-bar" style={{ display: "inline-block", width: 120 }}>
                      <span style={{ width: `${Math.round((row.count / maxYear) * 100)}%`, display: "block", height: "100%", background: "var(--saffron)", borderRadius: 999 }} />
                    </span>
                  </td>
                  <td>
                    <Link href={`/year/${row.year}`}>Open {row.year} →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2 className="section-title" style={{ fontSize: "var(--text-lg)", marginBottom: "0.6rem" }}>
          Cases by state and territory
        </h2>
        <div className="table-scroll">
          <table className="data-table">
            <caption className="sr-only">Cases and coverage by state</caption>
            <thead>
              <tr>
                <th scope="col">State / territory</th>
                <th scope="col">Cases</th>
                <th scope="col">Open</th>
                <th scope="col">Coverage</th>
              </tr>
            </thead>
            <tbody>
              {stateFacts
                .filter((s) => s.caseCount > 0)
                .map((state) => (
                  <tr key={state.stateCode}>
                    <td>{state.nameEn}</td>
                    <td className="mono">{state.caseCount}</td>
                    <td className="mono">{state.pendingCount}</td>
                    <td>{state.coverage}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <p className="small muted" style={{ marginTop: "0.6rem" }}>
          {stateFacts.filter((s) => s.caseCount === 0).length} of {stateFacts.length} regions have no records in this
          deployment. That is a coverage gap, not a finding.
        </p>
      </section>

      <section className="section">
        <h2 className="section-title" style={{ fontSize: "var(--text-lg)", marginBottom: "0.6rem" }}>
          Status distribution
        </h2>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Status</th>
                <th scope="col">Definition</th>
                <th scope="col">Cases</th>
              </tr>
            </thead>
            <tbody>
              {insights.byStatus.map((row) => (
                <tr key={row.label}>
                  <td>
                    <span className="badge" data-kind={row.kind}>
                      {row.label}
                    </span>
                  </td>
                  <td className="small">
                    {row.kind === "concluded"
                      ? "A cited terminal outcome exists."
                      : row.kind === "unresolved"
                        ? "No documented conclusion; the record stays open."
                        : "Documented proceedings are continuing."}
                  </td>
                  <td className="mono">{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section" style={{ borderBottom: 0 }}>
        <h2 className="section-title" style={{ fontSize: "var(--text-lg)", marginBottom: "0.6rem" }}>
          Definitions used on this page
        </h2>
        <dl className="fact-list measure" style={{ color: "var(--ink-soft)" }}>
          <div>
            <dt>Published case</dt>
            <dd>A record whose workflow state is &ldquo;published&rdquo; at the time of the request.</dd>
          </div>
          <div>
            <dt>Open or unresolved</dt>
            <dd>Status kind is ongoing, unresolved or under review. Concluded and reopened are counted separately.</dd>
          </div>
          <div>
            <dt>Elapsed time</dt>
            <dd>Days between the last documented event and today, for open cases only.</dd>
          </div>
          <div>
            <dt>Coverage</dt>
            <dd>
              &ldquo;Sufficient&rdquo; means at least three published records in the region and window. Below that, no
              composite score is calculated and none is imputed.
            </dd>
          </div>
        </dl>
        <p className="small muted" style={{ marginTop: "1rem" }}>
          Outcome data is only shown where a documented outcome exists; the archive does not infer outcomes from the
          absence of updates. See <Link href="/methodology">methodology</Link> for the full set of limitations.
        </p>
      </section>
    </div>
  );
}
