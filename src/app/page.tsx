import Image from 'next/image';
import Link from 'next/link';
import { getRequestLocale } from '@/lib/server-locale';
import { DICTIONARY } from '@/lib/i18n';
import {
  getPublicStatistics,
  listCategories,
  listPublishedCases,
} from '@/server/dal';
import { getIndiaStatesMeta } from '@/server/states';
import { STATUS_LABELS, formatCaseIdDisplay, formatDateShort, t } from '@/lib/format';
import { HeroShowcase } from '@/components/HeroShowcase';
import { CaseCard } from '@/components/CaseCard';

export default async function HomePage() {
  const [locale, cases, categories, states, stats] = await Promise.all([
    getRequestLocale(),
    listPublishedCases(),
    listCategories(),
    getIndiaStatesMeta(),
    getPublicStatistics(),
  ]);
  const dict = DICTIONARY[locale];

  const featured = cases
    .filter((c) => c.featuredRank !== null)
    .sort((a, b) => (a.featuredRank ?? 99) - (b.featuredRank ?? 99));
  const mainFeatured = featured[0] ?? cases[0];
  const secondaryFeatured = (featured.length > 1 ? featured.slice(1, 3) : cases.slice(1, 3));

  const recentlyUpdated = [...cases]
    .sort((a, b) => b.lastUpdatedAt.localeCompare(a.lastUpdatedAt))
    .slice(0, 3);

  const previewCases = [...cases]
    .sort((a, b) => b.yearStarted - a.yearStarted)
    .slice(0, 4);

  const nationalEvents = cases
    .flatMap((c) =>
      c.timeline.map((ev) => ({
        caseId: c.caseId,
        caseTitle: t(c.title, locale),
        eventId: ev.id,
        year: ev.year ?? c.yearStarted,
        displayDate: ev.displayDate,
        title: t(ev.title, locale),
      })),
    )
    .sort((a, b) => a.year - b.year)
    .slice(0, 6);

  const statusEntries = Object.entries(stats.byStatus);
  const maxStatusCount = Math.max(1, ...statusEntries.map(([, count]) => count));

  const activeStateLinks = states.filter((s) =>
    cases.some((c) => c.locations.some((l) => l.stateSlug === s.slug)),
  );

  return (
    <div className="fade-enter">
      {/* 1. Hero */}
      <HeroShowcase featuredCases={featured.length > 0 ? featured : cases.slice(0, 3)} locale={locale} dict={dict} />

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 space-y-20 py-14 sm:py-20">
        {/* 2. Featured Cases (1 main + 2 secondary, text off imagery) */}
        <section aria-labelledby="featured-heading" className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
            <h2 id="featured-heading" className="font-display text-3xl sm:text-4xl font-semibold text-ink tracking-[-0.015em]">
              {dict.sections.featuredCases}
            </h2>
            <Link href="/archive" className="text-sm font-medium text-saffron hover:underline underline-offset-4">
              {dict.sections.exploreCompleteArchive}
            </Link>
          </div>

          {mainFeatured ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7">
                <CaseCard record={mainFeatured} locale={locale} variant="featured-main" />
              </div>
              <div className="lg:col-span-5 grid grid-cols-1 gap-6">
                {secondaryFeatured.map((c) => (
                  <CaseCard key={c.caseId} record={c} locale={locale} variant="featured-secondary" />
                ))}
              </div>
            </div>
          ) : (
            <div className="p-10 bg-bg-elevated border border-rule rounded-3xl shadow-[var(--shadow-card)] text-center space-y-2">
              <p className="font-display text-2xl text-ink">No published records loaded yet.</p>
              <p className="text-sm text-ink-secondary">
                Connect Neon PostgreSQL and publish verified records from <Link href="/rstmc" className="text-saffron font-medium underline">/rstmc</Link>.
              </p>
            </div>
          )}
        </section>

        {/* 3. Browse by Category and State */}
        <section aria-labelledby="browse-cat-heading" className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
            <h2 id="browse-cat-heading" className="font-display text-3xl sm:text-4xl font-semibold text-ink tracking-[-0.015em]">
              {dict.sections.browseCategoryState}
            </h2>
            <Link href="/states" className="px-4 py-2 rounded-full bg-chakra-soft text-chakra-indigo text-sm font-semibold hover:bg-chakra-indigo hover:text-white transition-colors">
              {dict.sections.statesQuickLink}
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((cat) => {
              const barClass =
                cat.accentToken === 'green'
                  ? 'border-t-india-green-vivid'
                  : cat.accentToken === 'indigo'
                    ? 'border-t-chakra-vivid'
                    : 'border-t-saffron-vivid';
              const countClass =
                cat.accentToken === 'green'
                  ? 'bg-india-green-soft text-india-green'
                  : cat.accentToken === 'indigo'
                    ? 'bg-chakra-soft text-chakra-indigo'
                    : 'bg-saffron-soft text-saffron';
              return (
                <Link
                  key={cat.slug}
                  href={`/category/${cat.slug}`}
                  className={`group bg-bg-elevated border border-rule border-t-4 ${barClass} rounded-3xl shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-0.5 transition-all overflow-hidden flex flex-col`}
                >
                  <div className="aspect-[4/3] w-full bg-bg-subtle overflow-hidden">
                    <Image
                      src={cat.imagePath}
                      alt={`${t(cat.name, locale)} editorial archival illustration`}
                      width={1152}
                      height={864}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5 sm:p-6 flex-1 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-xl font-semibold text-ink group-hover:text-saffron transition-colors">
                        {t(cat.name, locale)}
                      </h3>
                      <span className={`font-mono text-xs font-bold w-8 h-8 rounded-full inline-flex items-center justify-center tabular-nums shrink-0 ${countClass}`}>
                        {cat.caseCount}
                      </span>
                    </div>
                    <p className="text-sm text-ink-secondary leading-relaxed">
                      {t(cat.description, locale)}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="archival-surface border border-rule rounded-3xl p-6 sm:p-7 shadow-[var(--shadow-card)] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-3">
              <h3 className="font-sans text-sm font-bold text-ink">Explore by State / UT</h3>
              <div className="flex flex-wrap gap-2">
                {activeStateLinks.map((st) => (
                  <Link
                    key={st.slug}
                    href={`/state/${st.slug}`}
                    className="px-4 py-2 text-xs font-medium bg-bg-elevated border border-rule-strong rounded-full text-ink hover:border-saffron-vivid hover:bg-saffron-soft hover:text-saffron min-h-[38px] inline-flex items-center transition-colors"
                  >
                    {st.name}
                  </Link>
                ))}
                <Link
                  href="/states"
                  className="px-5 py-2 text-xs font-semibold bg-chakra-indigo text-white rounded-full hover:bg-chakra-vivid min-h-[38px] inline-flex items-center transition-colors shadow-sm"
                >
                  All 36 States &amp; UTs
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Recently Updated Cases (3-column grid) */}
        <section aria-labelledby="recent-heading" className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
            <h2 id="recent-heading" className="font-display text-3xl sm:text-4xl font-semibold text-ink tracking-[-0.015em]">
              {dict.sections.recentlyUpdated}
            </h2>
            <span className="text-xs font-mono px-3 py-1 rounded-full bg-bg-subtle text-ink-secondary">
              {dict.sections.asOfLabel} {formatDateShort(stats.asOf, locale)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recentlyUpdated.map((c) => (
              <div key={c.caseId} className="space-y-2.5 flex flex-col">
                <CaseCard record={c} locale={locale} />
                <p className="text-xs text-ink-secondary px-3 py-2 rounded-2xl bg-bg-subtle/70 border border-rule/70">
                  <strong className="text-saffron">Update:</strong> {t(c.lastUpdateContext, locale)}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Timeline Showcase */}
        <section aria-labelledby="showcase-timeline-heading" className="archival-surface border border-rule rounded-3xl shadow-[var(--shadow-card)] p-7 sm:p-11 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <h2 id="showcase-timeline-heading" className="font-display text-3xl sm:text-4xl font-bold text-ink">
                {dict.sections.timelineShowcase}
              </h2>
              <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                Parallel inquiries, laboratory branches, and contested court filings never collapse into one flat line. Open any case in Immersive Mode to inspect its branching chronology from base to present.
              </p>
            </div>
            <Link
              href="/timeline"
              className="px-7 h-12 inline-flex items-center rounded-full bg-saffron-vivid text-white text-sm font-semibold shadow-[var(--shadow-card)] hover:bg-saffron hover:-translate-y-0.5 transition-all whitespace-nowrap"
            >
              {dict.sections.openFullTimeline}
            </Link>
          </div>
        </section>

        {/* 6. Complete Archive Preview & Grounded Statistics */}
        <section aria-labelledby="archive-preview-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-3">
              <h2 id="archive-preview-heading" className="font-display text-3xl font-semibold text-ink">
                {dict.sections.archivePreview}
              </h2>
              <Link href="/archive" className="px-4 py-1.5 rounded-full bg-saffron-soft text-saffron text-xs font-semibold hover:bg-saffron-vivid hover:text-white transition-colors">
                {dict.sections.exploreCompleteArchive}
              </Link>
            </div>
            <div>
              {previewCases.map((c) => (
                <CaseCard key={c.caseId} record={c} locale={locale} variant="compact" />
              ))}
            </div>
          </div>

          <aside className="lg:col-span-5 bg-bg-elevated border border-rule rounded-3xl shadow-[var(--shadow-card)] p-6 sm:p-7 space-y-6">
            <div className="space-y-1">
              <h3 className="font-display text-2xl font-bold text-ink">{dict.sections.archiveFigures}</h3>
              <p className="text-xs text-ink-muted">
                {stats.isDemoData
                  ? 'Derived strictly from loaded illustrative demonstration fixtures.'
                  : 'Derived from published archive records.'}{' '}
                {dict.sections.asOfLabel} <span className="font-mono">{formatDateShort(stats.asOf, locale)}</span>.
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-4 py-4 border-y border-rule">
              <div className="p-3.5 rounded-2xl bg-saffron-soft/70 flex items-center gap-3">
                <dd className="font-display text-2xl font-bold text-saffron bg-bg-elevated w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 tabular-nums shadow-sm">{stats.totalCases}</dd>
                <dt className="text-xs font-medium text-ink-secondary leading-tight">Loaded records</dt>
              </div>
              <div className="p-3.5 rounded-2xl bg-chakra-soft/80 flex items-center gap-3">
                <dd className="font-display text-2xl font-bold text-chakra-indigo bg-bg-elevated w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 tabular-nums shadow-sm">{stats.statesCoveredCount}</dd>
                <dt className="text-xs font-medium text-ink-secondary leading-tight">States covered</dt>
              </div>
              <div className="p-3.5 rounded-2xl bg-india-green-soft/80 flex items-center gap-3">
                <dd className="font-display text-2xl font-bold text-india-green bg-bg-elevated w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 tabular-nums shadow-sm">{stats.totalCategories}</dd>
                <dt className="text-xs font-medium text-ink-secondary leading-tight">Categories</dt>
              </div>
              <div className="p-3.5 rounded-2xl bg-status-review-soft/80 flex items-center gap-3">
                <dd className="font-display text-2xl font-bold text-status-review bg-bg-elevated w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 tabular-nums shadow-sm">{stats.totalDocuments}</dd>
                <dt className="text-xs font-medium text-ink-secondary leading-tight">Document links</dt>
              </div>
            </dl>

            <div className="space-y-3">
              <h4 className="text-xs font-bold text-ink-secondary">Records by current status</h4>
              <ul className="space-y-2.5">
                {statusEntries.map(([stKey, count]) => {
                  const pct = Math.round((count / maxStatusCount) * 100);
                  const statusLabel = STATUS_LABELS[stKey as keyof typeof STATUS_LABELS];
                  const fillColor =
                    stKey === 'concluded'
                      ? 'bg-india-green-vivid'
                      : stKey === 'unresolved'
                        ? 'bg-status-unresolved'
                        : stKey === 'under_review'
                          ? 'bg-status-review'
                          : stKey === 'ongoing'
                            ? 'bg-saffron-vivid'
                            : 'bg-chakra-vivid';
                  return (
                    <li key={stKey} className="space-y-1">
                      <div className="flex justify-between text-xs text-ink-secondary">
                        <span className="font-medium">{statusLabel ? t(statusLabel, locale) : stKey}</span>
                        <span className="font-mono font-semibold tabular-nums">{count}</span>
                      </div>
                      <div className="h-2.5 w-full bg-bg-subtle rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${fillColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <Link href="/insights" className="px-4 py-2 rounded-full bg-chakra-soft text-chakra-indigo font-semibold hover:bg-chakra-indigo hover:text-white transition-colors">
                Open Insights Dashboard
              </Link>
              <Link href="/methodology" className="text-ink-muted hover:text-saffron font-medium underline underline-offset-4">
                {dict.sections.methodologyLink}
              </Link>
            </div>
          </aside>
        </section>

        {/* 7. National Timeline near bottom, directly above footer */}
        <section aria-labelledby="national-timeline-heading" className="pt-10 border-t border-rule space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="national-timeline-heading" className="font-display text-3xl sm:text-4xl font-semibold text-ink">
              {dict.sections.nationalTimeline}
            </h2>
            <Link href="/timeline" className="px-4 py-2 rounded-full bg-saffron-soft text-saffron text-sm font-semibold hover:bg-saffron-vivid hover:text-white transition-colors">
              {dict.sections.openFullTimeline}
            </Link>
          </div>

          <div className="overflow-x-auto pb-4">
            <ol className="relative flex gap-5 min-w-[760px] pt-6">
              <div className="absolute left-0 right-0 top-[31px] h-[3px] rounded-full bg-[linear-gradient(90deg,var(--saffron-vivid),var(--chakra-vivid),var(--india-green-vivid))]" aria-hidden="true" />
              {nationalEvents.map((ev, idx) => {
                const ring =
                  idx % 3 === 0
                    ? 'border-saffron-vivid'
                    : idx % 3 === 1
                      ? 'border-chakra-vivid'
                      : 'border-india-green-vivid';
                return (
                  <li key={ev.eventId} className="relative flex-1 min-w-[165px] pt-7">
                    <span
                      className={`w-4 h-4 rounded-full bg-bg-elevated border-[3px] ${ring} block absolute top-[1px] left-2 shadow-sm`}
                      aria-hidden="true"
                    />
                    <div className="p-4 rounded-2xl bg-bg-elevated border border-rule shadow-[var(--shadow-card)] h-full space-y-1.5">
                      <div className="font-mono text-xs text-saffron font-semibold tabular-nums">{ev.displayDate}</div>
                      <Link
                        href={`/case/${ev.caseId}#${ev.eventId}`}
                        className="font-display text-base font-semibold text-ink hover:text-saffron block leading-snug transition-colors"
                      >
                        {ev.title}
                      </Link>
                      <div className="font-mono text-[11px] text-ink-muted">{formatCaseIdDisplay(ev.caseId)}</div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      </div>
    </div>
  );
}
