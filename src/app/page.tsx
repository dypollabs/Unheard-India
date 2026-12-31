import Link from "next/link";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Hero } from "@/components/hero";
import { CaseCard } from "@/components/case-card";
import { CategoryArt } from "@/components/category-art";
import { stateName } from "@/lib/india";
import { LOCALE_COOKIE, localeFromCookies, t } from "@/lib/i18n";
import {
  getArchiveStats,
  getCategoriesWithCounts,
  getFeaturedCases,
  getNationalTimeline,
  getRecentlyUpdated,
  getStateFacts,
  getCaseCards,
  getInsights,
  getSiteSettings,
} from "@/lib/queries";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "Unheard India — a public-interest case archive",
  description:
    "An evidence-led archive of documented Indian cases, investigations and proceedings: chronological timelines, numbered sources, permanent case identities and stated uncertainty.",
  alternates: {
    canonical: "/",
    languages: { en: "/?lang=en", hi: "/?lang=hi" },
  },
};

export default async function HomePage() {
  const cookieStore = await cookies();
  const locale = localeFromCookies(cookieStore.get(LOCALE_COOKIE)?.value);

  const [featured, categories, stateFacts, recentlyUpdated, preview, stats, timeline, insights, settings] =
    await Promise.all([
      getFeaturedCases(),
      getCategoriesWithCounts(),
      getStateFacts(),
      getRecentlyUpdated(3),
      getCaseCards({ perPage: 6 }),
      getArchiveStats(),
      getNationalTimeline(),
      getInsights(),
      getSiteSettings(),
    ]);

  const statesWithRecords = stateFacts.filter((s) => s.caseCount > 0);
  const statesWithout = stateFacts.filter((s) => s.caseCount === 0);
  const heroItems = featured.hero.slice(0, 3);
  const main = heroItems[0];
  const secondary = featured.hero.slice(1, 3);
  const maxCategory = Math.max(...insights.byCategory.map((c) => c.count), 1);

  return (
    <>
      <Hero
        items={featured.hero}
        locale={locale}
        stats={{
          publishedCases: stats.publishedCases,
          timelineEvents: stats.timelineEvents,
          statesCovered: stats.statesCovered,
        }}
      />

      {settings.archiveNotice.demoData ? (
        <div className="wrap" style={{ paddingTop: "1rem" }}>
          <p className="notice" data-tone="neutral">
            <strong>Demonstration deployment.</strong> Every record on this build is fictional and clearly marked. It
            exists to show the archive, search, timeline and admin workflows end to end — not to report on real events.
          </p>
        </div>
      ) : null}

      {/* 2. Featured cases */}
      <section className="section" aria-labelledby="featured-heading">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 className="section-title" id="featured-heading">
                {t("home.featured", locale)}
              </h2>
              <p className="section-note">{t("home.featured.note", locale)}</p>
            </div>
            <Link className="section-link" href="/archive">
              {t("home.archivePreview.cta", locale)} →
            </Link>
          </div>

          {main ? (
            <div className="featured-grid">
              <div className="featured-main">
                <CaseCard item={main} locale={locale} variant="featured-main" />
              </div>
              <div className="featured-side">
                {secondary.map((item) => (
                  <CaseCard key={item.id} item={item} locale={locale} variant="featured-side" />
                ))}
              </div>
            </div>
          ) : (
            <div className="empty-state">No published cases yet.</div>
          )}
        </div>
      </section>

      {/* 3. Categories and states */}
      <section className="section" aria-labelledby="categories-heading">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 className="section-title" id="categories-heading">
                {t("home.categories", locale)}
              </h2>
              <p className="section-note">
                Counts are derived from published records and recomputed on every request.
              </p>
            </div>
          </div>
          <div className="category-grid">
            {categories.map((category) => (
              <Link className="category-card" href={`/archive?category=${category.slug}`} key={category.slug}>
                <CategoryArt illustration={category.illustration} accent={category.accent} />
                <span>
                  <span className="category-name">{locale === "hi" && category.nameHi ? category.nameHi : category.nameEn}</span>
                  <br />
                  <span className="category-count">
                    {category.caseCount} {category.caseCount === 1 ? "case" : "cases"}
                  </span>
                </span>
              </Link>
            ))}
          </div>

          <div style={{ marginTop: "2.5rem" }}>
            <h3 className="section-title" style={{ fontSize: "var(--text-lg)", marginBottom: "0.35rem" }}>
              {t("home.states", locale)}
            </h3>
            <p className="section-note" style={{ marginTop: 0, marginBottom: "0.85rem" }}>
              Every state and territory is listed. Those without records are shown as uncovered rather than omitted —
              absence of coverage is not evidence of absence of cases.
            </p>
            <div className="state-cloud">
              {statesWithRecords.map((s) => (
                <Link className="state-chip" key={s.stateCode} href={`/states/${s.stateCode.toLowerCase().replace("in-", "")}`}>
                  {s.nameEn}
                  <span className="mono muted">{s.caseCount}</span>
                </Link>
              ))}
              {statesWithout.slice(0, 30).map((s) => (
                <Link
                  className="state-chip"
                  data-empty="true"
                  key={s.stateCode}
                  href={`/states/${s.stateCode.toLowerCase().replace("in-", "")}`}
                  title="No records in this deployment yet"
                >
                  {s.nameEn}
                </Link>
              ))}
            </div>
            <p className="small muted" style={{ marginTop: "0.75rem" }}>
              <Link href="/states">Open the state map and coverage table →</Link>
            </p>
          </div>
        </div>
      </section>

      {/* 4. Recently updated */}
      <section className="section" aria-labelledby="recent-heading">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 className="section-title" id="recent-heading">
                {t("home.recent", locale)}
              </h2>
              <p className="section-note">{t("home.recent.note", locale)}</p>
            </div>
          </div>
          {recentlyUpdated.length ? (
            <div className="case-grid">
              {recentlyUpdated.map((item) => (
                <CaseCard key={item.id} item={item} locale={locale} />
              ))}
            </div>
          ) : (
            <div className="empty-state">No editorial updates recorded yet.</div>
          )}
        </div>
      </section>

      {/* 5. Timeline showcase + 6. Archive preview */}
      <section className="section" aria-labelledby="archive-heading">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 className="section-title" id="archive-heading">
                {t("home.archivePreview", locale)}
              </h2>
              <p className="section-note">
                Chronological by default and only — {formatNumber(stats.publishedCases)} published cases across{" "}
                {stats.yearsCovered} recorded years. Featured and priority never re-order the archive.
              </p>
            </div>
            <Link className="section-link" href="/archive">
              {t("home.archivePreview.cta", locale)} →
            </Link>
          </div>
          <div className="case-grid">
            {preview.items.slice(0, 3).map((item) => (
              <CaseCard key={item.id} item={item} locale={locale} />
            ))}
          </div>

          <div style={{ marginTop: "3rem" }}>
            <h3 className="section-title" style={{ fontSize: "var(--text-lg)", marginBottom: "0.35rem" }}>
              {t("home.stats", locale)}
            </h3>
            <p className="section-note" style={{ marginTop: 0 }}>
              {t("home.stats.note", locale)}
            </p>
            <div className="stat-grid" style={{ marginTop: "1rem" }}>
              <div className="stat-card">
                <div className="stat-value">{formatNumber(stats.publishedCases)}</div>
                <div className="stat-label">Published cases</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{formatNumber(stats.pendingCases)}</div>
                <div className="stat-label">Open or unresolved</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{formatNumber(stats.sources)}</div>
                <div className="stat-label">Cited sources</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{formatNumber(stats.documents)}</div>
                <div className="stat-label">Indexed documents</div>
              </div>
            </div>

            <div className="chart" role="img" aria-label="Cases by category">
              {insights.byCategory.slice(0, 6).map((row) => (
                <div className="chart-row" key={row.label}>
                  <span>{row.label}</span>
                  <span className="chart-bar">
                    <span style={{ width: `${Math.round((row.count / maxCategory) * 100)}%` }} />
                  </span>
                  <span className="chart-value">{row.count}</span>
                </div>
              ))}
            </div>
            <p className="small muted" style={{ marginTop: "0.6rem" }}>
              A data table alternative is available on the <Link href="/insights">insights page</Link>, including
              definitions and coverage limits.
            </p>
          </div>
        </div>
      </section>

      {/* 7. National timeline near the bottom */}
      <section className="section" aria-labelledby="timeline-heading">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 className="section-title" id="timeline-heading">
                {t("home.timeline", locale)}
              </h2>
              <p className="section-note">{t("home.timeline.note", locale)}</p>
            </div>
            <Link className="section-link" href="/timeline">
              {t("common.viewAll", locale)} →
            </Link>
          </div>

          <div className="timeline-strip" tabIndex={0} role="region" aria-label="National timeline, scrollable">
            <div className="timeline-track">
              {timeline.map((entry) => {
                const href = entry.permanent_id ? `/case/${entry.permanent_id.replace(/^#/, "")}` : "/timeline";
                return (
                  <Link className="timeline-point" href={href} key={`${entry.year}-${entry.label_en}`}>
                    <span className="timeline-year mono">{entry.year}</span>
                    <span className="timeline-label">{entry.label_en}</span>
                  </Link>
                );
              })}
            </div>
          </div>
          <p className="small muted">
            Timeline entries link to the record that holds the documentation. Where an entry has no case yet, it links
            to the timeline index.
          </p>
        </div>
      </section>
    </>
  );
}
