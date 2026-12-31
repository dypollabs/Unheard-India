import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Methodology",
  description:
    "How the Unheard India archive selects, documents, verifies, corrects and publishes cases; how sensitivity, pending-case and elapsed-time indicators are calculated; and what the data cannot support.",
  alternates: { canonical: "/methodology" },
};

export default function MethodologyPage() {
  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem", maxWidth: 900 }}>
      <p className="eyebrow">Methodology</p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.5rem" }}>
        How this archive works
      </h1>
      <p className="case-deck" style={{ marginTop: 0 }}>
        Publication standards, indicator definitions, and the limits of what a documentation archive can claim.
      </p>

      <section className="case-section" id="selection" style={{ marginTop: "2rem" }}>
        <h2>Case selection</h2>
        <div className="prose">
          <p>
            A case enters the archive when at least one primary or official document can be cited for its core chronology,
            and when it can be documented without exposing a private individual to harm that publication would not serve.
            Selection favours matters with a documentary trail over matters with attention value.
          </p>
          <p>
            Priority scoring exists internally — it weighs pending developments, documented public significance and
            urgency. It is used only to sequence editorial work. It is never exposed publicly, never exported, and never
            used to order the archive or any listing a visitor sees.
          </p>
        </div>
      </section>

      <section className="case-section" id="research">
        <h2>Research and documentation</h2>
        <div className="prose">
          <p>
            Every timeline event records what happened, when, on whose record, and how confident the archive is that the
            description is accurate. Where a date is uncertain, the precision field records that: exact, month-level,
            year-level, approximate or unknown. Where an event sequence is disputed, the record says so rather than
            silently choosing one account.
          </p>
          <p>
            The archive describes documents and proceedings. It does not conduct investigations, does not obtain
            non-public material, and does not publish material whose provenance it cannot establish.
          </p>
        </div>
      </section>

      <section className="case-section" id="claims">
        <h2>Facts, allegations, disputes and interpretation</h2>
        <div className="prose">
          <p>Every timeline event carries one of five confidence states:</p>
          <ul>
            <li><strong>Verified / documented</strong> — established by a cited primary or official record.</li>
            <li><strong>Reported</strong> — stated in reporting or a secondary account the archive treats as credible but which is not itself the primary record.</li>
            <li><strong>Alleged</strong> — asserted by a party to the matter; the archive makes no finding on whether it is true.</li>
            <li><strong>Disputed</strong> — contested between documented parties, with both positions on record.</li>
            <li><strong>Unverified</strong> — material whose provenance the archive could not establish. It is displayed as such and never relied on.</li>
          </ul>
          <p>
            Person roles are labelled separately: confirmed, alleged or disputed. A role label has no legal meaning and is
            not a finding. Where the archive offers editorial interpretation it is labelled, and it is kept short.
          </p>
          <p>
            Source labels — Official, Primary Source, Independent Reporting, Unverified — describe the source&rsquo;s type
            and status. They are not a guarantee that every statement inside a source is accurate.
          </p>
        </div>
      </section>

      <section className="case-section" id="sensitivity">
        <h2>Sensitivity classification</h2>
        <div className="prose">
          <p>
            Cases are classified low, medium or high for the risk publication may create for the people named or the
            material involved — for example, protected identities, sexual violence, minors or active proceedings where
            detail could prejudice a hearing. Visitors see the level only; the internal reasoning is not published.
            Classification is reviewed by an editor, and changes are recorded.
          </p>
        </div>
      </section>

      <section className="case-section" id="heatmap">
        <h2>State map indicators</h2>
        <div className="prose">
          <p>The map on the <Link href="/states">states page</Link> uses three indicators, each computed from published records only:</p>
          <ul>
            <li><strong>Pending cases</strong> — count of cases whose status kind is ongoing, unresolved or under review.</li>
            <li><strong>Elapsed time</strong> — mean number of days between the last documented event and today, over open cases only.</li>
            <li><strong>Sensitivity</strong> — mean of published sensitivity levels, weighted high = 3, medium = 2, low = 1.</li>
          </ul>
          <p>
            Each indicator is min–max normalised across states and union territories with at least three published cases
            in the selected window. The combined layer is the unweighted mean of the three normalised values. States below
            the threshold are shown as insufficient coverage and are excluded from normalisation rather than imputed.
          </p>
          <p>
            The date-range control filters cases to those that began on or before the window end and have a documented
            event on or after the window start, or no later event recorded at all. Sample size, coverage and the window
            are always displayed with the visualisation.
          </p>
          <p>
            <strong>The map describes the archive&rsquo;s holdings, not the region.</strong> It must never be read as a
            statement that a state&rsquo;s population, culture, government or institutions are better or worse. Missing
            data is not evidence of good performance; states with thin coverage cannot be meaningfully compared with states
            that have deep coverage, and the interface says so next to the visualisation.
          </p>
          <p>
            A composite score is published only because its formula is documented here and its threshold is explicit. It
            is a descriptive index of archive holdings, not a validated social indicator, and it carries no causal
            meaning.
          </p>
        </div>
      </section>

      <section className="case-section" id="insights">
        <h2>Aggregate statistics</h2>
        <div className="prose">
          <p>
            Counts are computed at request time from published records — no total is hard-coded. Category, status, year and
            region counts describe the archive. They are not rates, are not adjusted for population, and cannot be used to
            compare regions with different documentation coverage. The archive does not publish causal claims about
            outcomes, because its data cannot support them.
          </p>
        </div>
      </section>

      <section className="case-section" id="search">
        <h2>Search</h2>
        <div className="prose">
          <p>
            Search combines full-text ranking with trigram similarity over a normalised index of published content, so
            partial names, common misspellings and transliteration variants still match. Permanent Case IDs and official
            identifiers are matched exactly first. Results state which kind of match produced them. Similar names are never
            merged: a person and a case are returned as distinct records even when their names overlap.
          </p>
        </div>
      </section>

      <section className="case-section" id="corrections">
        <h2>Corrections and review</h2>
        <div className="prose">
          <p>
            Every change to a published record is recorded in its public change log with a short explanation, and
            corrections carry an additional note describing what changed and why. Private reviewer notes are held
            separately and are never published. Anyone can submit a correction through the{" "}
            <Link href="/contact">contact page</Link>; submissions are moderated by a person before any change is made.
          </p>
        </div>
      </section>

      <section className="case-section" id="limitations">
        <h2>Limitations</h2>
        <div className="prose">
          <p>
            This is a documentation archive, not a court, regulator or statistical agency. Absence of a record is not
            evidence that nothing happened. Coverage is uneven across states and years, court records are often incomplete
            or inaccessible, and the archive updates only as documents become available. Where the record is incomplete,
            the interface says so.
          </p>
          <p>
            The current deployment runs on fictional demonstration records. Until that dataset is replaced with researched
            content, nothing here should be cited as fact about any real case or person.
          </p>
        </div>
      </section>

      <p className="small muted">
        Questions about method should go to the <Link href="/contact">editorial desk</Link>. Corrections are documented
        publicly in each case&rsquo;s change log.
      </p>
    </div>
  );
}
