import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { CaseCard } from "@/components/case-card";
import { getYearArchive } from "@/lib/queries";
import { LOCALE_COOKIE, localeFromCookies } from "@/lib/i18n";
import { formatDate } from "@/lib/format";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

interface PageProps {
  params: Promise<{ year: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { year } = await params;
  const numeric = Number(year);
  if (!Number.isInteger(numeric) || numeric < 1900 || numeric > 2100) return { title: "Year not found" };
  return {
    title: `${numeric} in the archive`,
    description: `Documented cases and events from ${numeric}: chronology, monthly navigation, and the records that carry the documentation.`,
    alternates: { canonical: `/year/${numeric}` },
  };
}

export default async function YearPage({ params }: PageProps) {
  const { year } = await params;
  const numeric = Number(year);
  if (!Number.isInteger(numeric) || numeric < 1900 || numeric > 2100) notFound();

  const cookieStore = await cookies();
  const locale = localeFromCookies(cookieStore.get(LOCALE_COOKIE)?.value);
  const data = await getYearArchive(numeric);

  const monthCounts = new Map(data.months.map((m) => [m.month, m.event_count]));

  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem" }}>
      <p className="eyebrow">
        <Link href="/year">Year archive</Link> / {numeric}
      </p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.5rem" }}>
        {numeric}
      </h1>
      <p className="case-deck" style={{ marginTop: 0 }}>
        {data.intro ??
          "No editorial introduction has been published for this year yet. The record below is generated from dated events and cases only."}
      </p>

      <div className="stat-grid" style={{ marginTop: "1.25rem" }}>
        <div className="stat-card">
          <div className="stat-value">{data.cards.length}</div>
          <div className="stat-label">Cases starting or active</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.events.length}</div>
          <div className="stat-label">Documented events</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.months.length}</div>
          <div className="stat-label">Months with records</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.highlights.length}</div>
          <div className="stat-label">Indexed milestones</div>
        </div>
      </div>

      <section className="section">
        <h2 className="section-title" style={{ fontSize: "var(--text-lg)", marginBottom: "0.6rem" }}>
          Monthly navigation
        </h2>
        <div className="state-cloud">
          {MONTHS.map((month, index) => {
            const count = monthCounts.get(index + 1) ?? 0;
            return (
              <span className={`state-chip`} data-empty={count === 0} key={month}>
                {month}
                <span className="mono muted">{count}</span>
              </span>
            );
          })}
        </div>
      </section>

      <section className="section">
        <h2 className="section-title" style={{ fontSize: "var(--text-lg)", marginBottom: "0.6rem" }}>
          Documented events
        </h2>
        {data.events.length ? (
          <ol className="timeline">
            {data.events.map((event) => (
              <li className="tl-item" key={event.id}>
                <div className="tl-date">
                  <time dateTime={event.event_date}>{formatDate(event.event_date)}</time>
                  <span className="badge badge-confidence" data-confidence={event.confidence}>
                    {event.confidence}
                  </span>
                </div>
                <h3 className="tl-heading">{event.title_en}</h3>
                <Link className="small" href={`/case/${event.case_ref.replace(/^#/, "")}#event-${event.id}`}>
                  {event.case_title} · {event.case_ref}
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <div className="empty-state">No events dated to this year.</div>
        )}
        {data.events.length >= 40 ? (
          <p className="small muted">Showing the first 40 events of this year. Filter the archive for a narrower view.</p>
        ) : null}
      </section>

      <section className="section">
        <h2 className="section-title" style={{ fontSize: "var(--text-lg)", marginBottom: "0.6rem" }}>
          Cases
        </h2>
        {data.cards.length ? (
          <div className="case-grid">
            {data.cards.map((item) => (
              <CaseCard key={item.id} item={item} locale={locale} />
            ))}
          </div>
        ) : (
          <div className="empty-state">No cases start or continue in this year.</div>
        )}
        <p className="small muted" style={{ marginTop: "0.75rem" }}>
          <Link href={`/archive?year=${numeric}`}>Open this year in the complete archive →</Link>
        </p>
      </section>

      {data.highlights.length ? (
        <section className="section" style={{ borderBottom: 0 }}>
          <h2 className="section-title" style={{ fontSize: "var(--text-lg)", marginBottom: "0.6rem" }}>
            Major indexed milestones
          </h2>
          <ul style={{ paddingLeft: "1rem", display: "grid", gap: "0.4rem" }}>
            {data.highlights.map((highlight) => (
              <li key={highlight.label_en}>
                {highlight.permanent_id ? (
                  <Link href={`/case/${highlight.permanent_id.replace(/^#/, "")}`}>{highlight.label_en}</Link>
                ) : (
                  highlight.label_en
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
