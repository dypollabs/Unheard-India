import type { Metadata } from "next";
import Link from "next/link";
import { getNationalTimeline, getArchiveYears } from "@/lib/queries";

export const metadata: Metadata = {
  title: "National timeline",
  description:
    "A chronological index of documented milestones across the Unheard India archive, linked to the case that holds each record.",
  alternates: { canonical: "/timeline" },
};

export default async function TimelinePage() {
  const [entries, years] = await Promise.all([getNationalTimeline(), getArchiveYears()]);
  const grouped = new Map<number, typeof entries>();
  for (const entry of entries) {
    const list = grouped.get(entry.year) ?? [];
    list.push(entry);
    grouped.set(entry.year, list);
  }

  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem" }}>
      <p className="eyebrow">National timeline · {entries.length} indexed milestones</p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.5rem" }}>
        A chronology of documented milestones
      </h1>
      <p className="muted measure">
        Each entry is a point the archive can document, linked to the case that holds the record. This is not a
        &ldquo;most important events&rdquo; list: inclusion depends on documentation, not significance.
      </p>

      <div className="chips" style={{ marginTop: "1.25rem" }}>
        {years.map((year) => (
          <Link className="chip" key={year.year} href={`/year/${year.year}`}>
            {year.year} <span className="mono muted">{year.case_count}</span>
          </Link>
        ))}
      </div>

      <div className="timeline-strip" tabIndex={0} role="region" aria-label="Horizontal national timeline">
        <div className="timeline-track">
          {entries.map((entry) => (
            <Link
              className="timeline-point"
              key={`${entry.year}-${entry.label_en}`}
              href={entry.permanent_id ? `/case/${entry.permanent_id.replace(/^#/, "")}` : "/timeline"}
            >
              <span className="timeline-year mono">{entry.year}</span>
              <span className="timeline-label">{entry.label_en}</span>
            </Link>
          ))}
        </div>
      </div>

      {[...grouped.entries()].map(([year, items]) => (
        <section className="case-section" key={year} style={{ marginTop: "2rem" }}>
          <h2 style={{ fontFamily: "var(--font-mono)", fontSize: "var(--text-lg)" }}>{year}</h2>
          <ol className="timeline">
            {items.map((item) => (
              <li className="tl-item" key={`${year}-${item.label_en}`}>
                <div className="tl-date">
                  <time>{year}</time>
                </div>
                <h3 className="tl-heading">{item.label_en}</h3>
                {item.permanent_id ? (
                  <Link className="small" href={`/case/${item.permanent_id.replace(/^#/, "")}`}>
                    {item.title_en} · {item.permanent_id}
                  </Link>
                ) : (
                  <p className="small muted" style={{ margin: 0 }}>
                    No case record is attached to this milestone yet.
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>
      ))}
      {!entries.length ? <div className="empty-state">No timeline entries yet.</div> : null}
    </div>
  );
}
