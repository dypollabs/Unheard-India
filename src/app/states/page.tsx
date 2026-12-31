import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { StateMap } from "@/components/state-map";
import { getStateFacts, getArchiveStats } from "@/lib/queries";
import { indiaStates, stateByCode } from "@/lib/india";
import { LOCALE_COOKIE, localeFromCookies, t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "States and territories",
  description:
    "Browse the archive by Indian state and union territory: documented case counts, open matters, elapsed time since the last documented event, and an explicit coverage statement for every region.",
  alternates: { canonical: "/states" },
};

export default async function StatesPage() {
  const cookieStore = await cookies();
  const locale = localeFromCookies(cookieStore.get(LOCALE_COOKIE)?.value);
  const [facts, stats] = await Promise.all([getStateFacts(), getArchiveStats()]);

  const tiles = indiaStates.map((state) => ({
    code: state.code,
    nameEn: state.nameEn,
    col: state.tile.col,
    row: state.tile.row,
  }));

  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem" }}>
      <p className="eyebrow">Geography · {facts.filter((f) => f.caseCount > 0).length} of {indiaStates.length} regions covered</p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.5rem" }}>
        {t("home.states", locale)}
      </h1>
      <p className="muted measure">
        The map shows the archive&rsquo;s documented indicators only. It is not a measure of a state&rsquo;s people,
        government or institutions, and missing data is never treated as good performance. Sample sizes and coverage are
        shown for every region.
      </p>

      <div className="notice" data-tone="neutral" style={{ marginTop: "1.25rem" }}>
        <strong>Coverage note.</strong> This deployment holds {stats.publishedCases} demonstration records across{" "}
        {stats.statesCovered} states and territories. States without records are shown hatched and count as no coverage —
        not as an absence of cases.
      </div>

      <div style={{ marginTop: "1.5rem" }}>
        <StateMap
          initial={facts}
          minYear={1995}
          maxYear={new Date().getFullYear()}
          tiles={tiles}
        />
      </div>

      <section className="section" style={{ marginTop: "2rem" }}>
        <h2 className="section-title" style={{ fontSize: "var(--text-lg)" }}>
          Searchable list
        </h2>
        <div className="state-cloud" style={{ marginTop: "0.75rem" }}>
          {facts.map((fact) => (
            <Link className="state-chip" key={fact.stateCode} href={`/states/${fact.stateCode.toLowerCase().replace("in-", "")}`}>
              {fact.nameEn}
              <span className="mono muted">{fact.caseCount}</span>
            </Link>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: "0.75rem" }}>
          Union territories are included as first-class regions. {stateByCode.size} regions modelled in total.
        </p>
      </section>

      <section className="section">
        <h2 className="section-title" style={{ fontSize: "var(--text-lg)" }}>
          How to read this map
        </h2>
        <ul className="measure" style={{ color: "var(--ink-soft)" }}>
          <li>Each indicator is min–max normalised across states with at least three cases; the combined layer is the unweighted mean of the three.</li>
          <li>A composite score is only shown for regions that meet the sample-size threshold, and the formula is published in the <Link href="/methodology#heatmap">methodology</Link>.</li>
          <li>Elapsed time is measured from the last documented event to today, over open cases only. A long gap may mean a dormant case or simply incomplete documentation; the archive does not distinguish between those on the map.</li>
          <li>Comparisons across states with different reporting coverage are not like-for-like, and the archive states so rather than implying otherwise.</li>
        </ul>
      </section>
    </div>
  );
}
