import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { CaseCard } from "@/components/case-card";
import { getCaseCards, getStateFacts, getStateDetail } from "@/lib/queries";
import { stateBySlug } from "@/lib/india";
import { LOCALE_COOKIE, localeFromCookies } from "@/lib/i18n";

interface PageProps {
  params: Promise<{ state: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { state } = await params;
  const match = stateBySlug.get(state);
  if (!match) return { title: "State not found" };
  return {
    title: `${match.nameEn} — state archive`,
    description: `Cases documented in ${match.nameEn}: chronology, status, documented locations and coverage notes from the Unheard India archive.`,
    alternates: { canonical: `/states/${match.slug}` },
  };
}

export default async function StatePage({ params }: PageProps) {
  const { state } = await params;
  const match = stateBySlug.get(state);
  if (!match) notFound();
  const cookieStore = await cookies();
  const locale = localeFromCookies(cookieStore.get(LOCALE_COOKIE)?.value);

  const [cards, detail, allFacts] = await Promise.all([
    getCaseCards({ state: match.code, perPage: 24 }),
    getStateDetail(match.code),
    getStateFacts(),
  ]);
  const facts = allFacts.find((f) => f.stateCode === match.code);
  const neighbours = allFacts.filter((f) => f.caseCount > 0 && f.stateCode !== match.code).slice(0, 6);

  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem" }}>
      <p className="eyebrow">
        <Link href="/states">States &amp; territories</Link> / {match.isUnionTerritory ? "Union territory" : "State"}
      </p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.4rem" }}>
        {match.nameEn}
      </h1>
      <p className="muted measure">
        {cards.total === 0
          ? `No records in ${match.nameEn} are published in this deployment. This is a statement about the archive's coverage, not about the state.`
          : `${cards.total} published ${cards.total === 1 ? "record" : "records"} carry a documented location in ${match.nameEn}. Cases that span multiple states appear here and on each other state's page.`}
      </p>

      <div className="stat-grid" style={{ marginTop: "1.25rem" }}>
        <div className="stat-card">
          <div className="stat-value">{facts?.caseCount ?? 0}</div>
          <div className="stat-label">Published cases</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{facts?.pendingCount ?? 0}</div>
          <div className="stat-label">Open / unresolved</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{facts?.highSensitivityCount ?? 0}</div>
          <div className="stat-label">High sensitivity</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{facts?.meanElapsedDays ?? "—"}</div>
          <div className="stat-label">Mean days since last event</div>
        </div>
      </div>

      {detail.places.length ? (
        <section className="section" style={{ paddingBottom: 0 }}>
          <h2 className="section-title" style={{ fontSize: "var(--text-lg)", marginBottom: "0.5rem" }}>
            Documented districts and cities
          </h2>
          <div className="state-cloud">
            {detail.places.map((place) => (
              <span className="state-chip" key={`${place.kind}-${place.name}`}>
                {place.name}
                <span className="mono muted">{place.case_count}</span>
              </span>
            ))}
          </div>
        </section>
      ) : null}

      <section className="section">
        <h2 className="section-title" style={{ fontSize: "var(--text-lg)", marginBottom: "0.75rem" }}>
          Chronological archive
        </h2>
        {cards.items.length ? (
          <div className="case-grid">
            {cards.items.map((item) => (
              <CaseCard key={item.id} item={item} locale={locale} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p style={{ margin: 0 }}>No published records for this region yet.</p>
            <Link className="btn btn-secondary" href="/archive">
              Browse the complete archive
            </Link>
          </div>
        )}
      </section>

      {neighbours.length ? (
        <section className="section" style={{ borderBottom: 0 }}>
          <h2 className="section-title" style={{ fontSize: "var(--text-lg)", marginBottom: "0.5rem" }}>
            Elsewhere in the archive
          </h2>
          <div className="state-cloud">
            {neighbours.map((n) => (
              <Link className="state-chip" key={n.stateCode} href={`/states/${n.stateCode.toLowerCase().replace("in-", "")}`}>
                {n.nameEn}
                <span className="mono muted">{n.caseCount}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
