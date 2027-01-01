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
import {
  ArchitecturalFrieze,
  BranchingTimelineArt,
  RadialGaugeRing,
} from '@/components/IndianMotifs';
import { CategoryIndianIcon } from '@/components/IndianIcons';
import { MiniIndiaMap } from '@/components/MiniIndiaMap';

const CATEGORY_RING_STYLES = [
  { ring: 'border-[#B83214]', badge: 'bg-[#B83214] text-[#FBF4E8]', iconBg: 'bg-[#FCE5D8] text-[#B33214]' },
  { ring: 'border-[#0A5E5A]', badge: 'bg-[#0A5E5A] text-[#FBF4E8]', iconBg: 'bg-[#D6F0EC] text-[#0A5E5A]' },
  { ring: 'border-[#2563EB]', badge: 'bg-[#1D4ED8] text-[#FBF4E8]', iconBg: 'bg-[#DCE6F7] text-[#1E3A8A]' },
  { ring: 'border-[#941B3E]', badge: 'bg-[#941B3E] text-[#FBF4E8]', iconBg: 'bg-[#FDE4EC] text-[#941B3E]' },
  { ring: 'border-[#9A4A00]', badge: 'bg-[#F59E0B] text-[#1B1424]', iconBg: 'bg-[#FEF3C7] text-[#9A4A00]' },
  { ring: 'border-[#1D4ED8]', badge: 'bg-[#1D4ED8] text-[#FBF4E8]', iconBg: 'bg-[#DBEAFE] text-[#1E3A8A]' },
];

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
  const secondaryFeatured = featured.length > 1 ? featured.slice(1, 3) : cases.slice(1, 3);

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
      {/* CHAPTER 1: Khadi Paper Hero with Sculptural Mehrab Arch & Rotating Chakra Seal */}
      <HeroShowcase
        featuredCases={featured.length > 0 ? featured : cases.slice(0, 3)}
        locale={locale}
        dict={dict}
      />

      {/* Mehrab architectural transition into Ajrakh Indigo */}
      <ArchitecturalFrieze topColor="var(--bg)" bottomColor="var(--band-indigo)" accentColor="#FBBF24" variant="arch" />

      {/* CHAPTER 2: Full-Bleed Ajrakh Indigo Chamber — Featured Records (Zero floating white cards) */}
      <section aria-labelledby="featured-heading" className="w-full ajrakh-pattern text-[#FBF4E8] py-16 sm:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 space-y-10 chapter-lift">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#FBBF24]/30 pb-5">
            <h2 id="featured-heading" className="font-display text-3xl sm:text-5xl font-bold text-[#FBF4E8] tracking-[-0.02em]">
              {dict.sections.featuredCases}
            </h2>
            <Link
              href="/archive"
              className="px-5 py-2.5 rounded-full bg-[#FBBF24] text-[#0F1E3D] text-sm font-bold hover:bg-[#FCD34D] transition-colors whitespace-nowrap"
            >
              {dict.sections.exploreCompleteArchive}
            </Link>
          </div>

          {mainFeatured ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              <div className="lg:col-span-7">
                <CaseCard record={mainFeatured} locale={locale} variant="chamber-main" />
              </div>
              <div className="lg:col-span-5 lg:border-l lg:border-[#FBF4E8]/15 lg:pl-10">
                {secondaryFeatured.map((c) => (
                  <CaseCard key={c.caseId} record={c} locale={locale} variant="chamber-side" />
                ))}
              </div>
            </div>
          ) : (
            <div className="py-12 text-center space-y-2 border-y border-[#FBF4E8]/15">
              <p className="font-display text-2xl text-[#FBF4E8]">No published records loaded yet.</p>
              <p className="text-sm text-[#D6DCEB]">
                Connect Neon PostgreSQL and publish verified records from{' '}
                <Link href="/rstmc" className="text-[#FBBF24] underline">/rstmc</Link>.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Stepwell baori frieze transitioning from Ajrakh Indigo to Warm Marigold-Khadi */}
      <ArchitecturalFrieze topColor="var(--band-indigo)" bottomColor="var(--band-marigold)" accentColor="#B83214" variant="stepwell" />

      {/* CHAPTER 3: Sculptural Categories Gallery — Alternating Dome Arches & Circular Medallions */}
      <section aria-labelledby="browse-cat-heading" className="w-full py-16 sm:py-20" style={{ backgroundColor: 'var(--band-marigold)' }}>
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 space-y-12 chapter-lift">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule-strong/60 pb-5">
            <h2 id="browse-cat-heading" className="font-display text-3xl sm:text-5xl font-bold text-ink tracking-[-0.02em]">
              {dict.sections.browseCategoryState}
            </h2>
            <Link
              href="/categories"
              className="px-5 py-2.5 rounded-full bg-[#0F1E3D] text-[#FBF4E8] text-sm font-semibold hover:bg-[#C83E17] transition-colors whitespace-nowrap"
            >
              {locale === 'hi' ? 'सभी श्रेणियाँ देखें' : 'All categories'}
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-14">
            {categories.map((cat, idx) => {
              const style = CATEGORY_RING_STYLES[idx % CATEGORY_RING_STYLES.length]!;
              const isCircle = idx % 2 === 1;
              return (
                <Link
                  key={cat.slug}
                  href={`/category/${cat.slug}`}
                  className="group flex flex-col items-center text-center gap-4"
                >
                  <div className="relative flex items-center justify-center">
                    <div
                      className={`overflow-hidden border-[3px] ${style.ring} bg-bg-subtle transition-transform duration-500 group-hover:scale-[1.03] ${
                        isCircle
                          ? 'w-56 h-56 sm:w-60 sm:h-60 rounded-full'
                          : 'w-60 h-60 sm:w-64 sm:h-60 mehrab-arch'
                      }`}
                    >
                      <Image
                        src={cat.imagePath}
                        alt={`${t(cat.name, locale)} editorial archival illustration`}
                        width={1152}
                        height={864}
                        sizes="(max-width: 640px) 260px, 280px"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span
                      className={`absolute -top-2 right-2 w-10 h-10 rounded-full border-2 border-bg font-mono text-sm font-bold inline-flex items-center justify-center tabular-nums shadow-md ${style.badge}`}
                    >
                      {cat.caseCount}
                    </span>
                    <span
                      className={`absolute -bottom-3 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full border-2 border-bg inline-flex items-center justify-center shadow-sm ${style.iconBg}`}
                    >
                      <CategoryIndianIcon slug={cat.slug} className="w-5 h-5" />
                    </span>
                  </div>

                  <div className="pt-2 space-y-1.5 max-w-[28ch]">
                    <h3 className="font-display text-2xl font-bold text-ink group-hover:text-saffron transition-colors">
                      {t(cat.name, locale)}
                    </h3>
                    <p className="text-sm text-ink-secondary leading-relaxed">
                      {t(cat.description, locale)}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Lotus wave transition into Peacock Teal Atlas Band */}
      <ArchitecturalFrieze topColor="var(--band-marigold)" bottomColor="var(--band-teal)" accentColor="#FBBF24" variant="lotus" />

      {/* CHAPTER 4: Full-Bleed Peacock Teal Atlas Band with Server-Rendered India Map */}
      <section aria-labelledby="atlas-heading" className="w-full teal-jali-pattern text-[#FBF4E8] py-16 sm:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 chapter-lift">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 flex justify-center">
              <MiniIndiaMap activeSlugs={activeStateLinks.map((s) => s.slug)} />
            </div>

            <div className="lg:col-span-7 space-y-6">
              <h2 id="atlas-heading" className="font-display text-3xl sm:text-5xl font-bold text-[#FBF4E8] leading-[1.08]">
                {locale === 'hi' ? 'राज्यों और केंद्र शासित प्रदेशों का मानचित्र' : 'Mapped across India’s 36 States & Union Territories'}
              </h2>
              <p className="text-sm sm:text-base text-[#C7ECE9] leading-relaxed max-w-[58ch]">
                {locale === 'hi'
                  ? 'अप्रकाशित राज्यों को शून्य नहीं दिखाया जाता; केवल प्रलेखित अभिलेखों वाले क्षेत्र ही पीले रंग में चिह्नित हैं।'
                  : 'States shaded in marigold carry loaded records. Unrecorded regions stay neutral rather than imputed as zero.'}
              </p>

              <div className="flex flex-wrap gap-2.5">
                {activeStateLinks.map((st) => (
                  <Link
                    key={st.slug}
                    href={`/state/${st.slug}`}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold bg-[#0B1324]/45 border border-[#5EEAD4]/40 rounded-full text-[#FBF4E8] hover:bg-[#FBBF24] hover:text-[#0B1E1D] hover:border-[#FBBF24] min-h-[40px] inline-flex items-center transition-colors"
                  >
                    {st.name}
                  </Link>
                ))}
              </div>

              <div className="pt-2">
                <Link
                  href="/states"
                  className="inline-flex items-center justify-center px-8 h-[52px] rounded-full bg-[#FBBF24] text-[#0B1E1D] text-sm font-bold hover:bg-[#FCD34D] transition-colors"
                >
                  {locale === 'hi' ? 'इंटरैक्टिव भारत मानचित्र खोलें' : 'Open Interactive India Map'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stepwell transition back to Khadi canvas */}
      <ArchitecturalFrieze topColor="var(--band-teal)" bottomColor="var(--bg)" accentColor="#F59E0B" variant="stepwell" />

      {/* CHAPTER 5: Recently Updated — Open Borderless Broadsheet Strip with Circular Stamps */}
      <section aria-labelledby="recent-heading" className="w-full bg-bg py-16 sm:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 space-y-10 chapter-lift">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule-strong/60 pb-5">
            <h2 id="recent-heading" className="font-display text-3xl sm:text-5xl font-bold text-ink tracking-[-0.02em]">
              {dict.sections.recentlyUpdated}
            </h2>
            <span className="font-mono text-xs text-saffron font-semibold tabular-nums">
              {dict.sections.asOfLabel} {formatDateShort(stats.asOf, locale)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {recentlyUpdated.map((c, idx) => (
              <div
                key={c.caseId}
                className={`space-y-3 flex flex-col ${idx > 0 ? 'md:border-l md:border-rule md:pl-8' : ''}`}
              >
                <CaseCard
                  record={c}
                  locale={locale}
                  variant="broadsheet"
                  indexNumber={`0${idx + 1}`}
                />
                <p className="text-xs text-ink-muted pt-1">
                  <strong className="text-ink-secondary">Update note:</strong> {t(c.lastUpdateContext, locale)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mehrab frieze transitioning into Jaipur Kumkum Crimson chapter */}
      <ArchitecturalFrieze topColor="var(--bg)" bottomColor="var(--band-kumkum)" accentColor="#FCD34D" variant="arch" />

      {/* CHAPTER 6: Branching Timeline Showcase — Jaipur Kumkum Chamber with Animated SVG */}
      <section aria-labelledby="showcase-timeline-heading" className="w-full kumkum-pattern text-[#FBF4E8] py-16 sm:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 chapter-lift">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <h2 id="showcase-timeline-heading" className="font-display text-3xl sm:text-5xl font-bold text-[#FBF4E8] leading-[1.08]">
                {dict.sections.timelineShowcase}
              </h2>
              <p className="text-sm sm:text-base text-[#F9D5DE] leading-relaxed max-w-[52ch]">
                Parallel inquiries, laboratory branches, and contested court filings never collapse into one flat line. Open any case in Immersive Mode to inspect its branching chronology from base to present.
              </p>
              <Link
                href="/timeline"
                className="inline-flex items-center justify-center px-8 h-[52px] rounded-full bg-[#FCD34D] text-[#1B1424] text-sm font-bold hover:bg-[#FDE68A] transition-colors"
              >
                {dict.sections.openFullTimeline}
              </Link>
            </div>
            <div className="lg:col-span-6">
              <BranchingTimelineArt />
            </div>
          </div>
        </div>
      </section>

      {/* Lotus frieze returning to Khadi paper */}
      <ArchitecturalFrieze topColor="var(--band-kumkum)" bottomColor="var(--bg)" accentColor="#D9643A" variant="lotus" />

      {/* CHAPTER 7: Complete Archive Ledger + Circular Radial Gauge Dials */}
      <section aria-labelledby="archive-preview-heading" className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-16 sm:py-20 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-3">
              <h2 id="archive-preview-heading" className="font-display text-3xl sm:text-4xl font-bold text-ink">
                {dict.sections.archivePreview}
              </h2>
              <Link href="/archive" className="text-sm font-bold text-saffron hover:underline underline-offset-4">
                {dict.sections.exploreCompleteArchive}
              </Link>
            </div>
            <div>
              {previewCases.map((c) => (
                <CaseCard key={c.caseId} record={c} locale={locale} variant="compact" />
              ))}
            </div>
          </div>

          <aside className="lg:col-span-5 ajrakh-pattern text-[#FBF4E8] rounded-[2rem] border-2 border-[#FBBF24]/50 p-7 sm:p-9 space-y-8 shadow-[var(--shadow-card-hover)]">
            <div className="space-y-1.5 border-b border-[#FBF4E8]/15 pb-4">
              <h3 className="font-display text-3xl font-bold text-[#FBF4E8]">{dict.sections.archiveFigures}</h3>
              <p className="text-xs text-[#D6DCEB]">
                {stats.isDemoData
                  ? 'Derived strictly from loaded illustrative demonstration fixtures.'
                  : 'Derived from published archive records.'}{' '}
                {dict.sections.asOfLabel} <span className="font-mono text-[#FBBF24]">{formatDateShort(stats.asOf, locale)}</span>.
              </p>
            </div>

            {/* Genuine SVG circular radial gauge rings */}
            <div className="grid grid-cols-2 gap-6 justify-items-center">
              <RadialGaugeRing value={stats.totalCases} max={Math.max(10, stats.totalCases)} color="#FBBF24" label="Loaded records" />
              <RadialGaugeRing value={stats.statesCoveredCount} max={36} color="#5EEAD4" label="States of 36" />
              <RadialGaugeRing value={stats.totalCategories} max={6} color="#FB923C" label="Categories" />
              <RadialGaugeRing value={stats.totalDocuments} max={Math.max(6, stats.totalDocuments)} color="#F9A8B8" label="Document links" />
            </div>

            <div className="space-y-2.5 pt-4 border-t border-[#FBF4E8]/15">
              <h4 className="text-xs font-bold text-[#FBBF24]">Status breakdown</h4>
              <ul className="space-y-2 text-xs">
                {statusEntries.map(([stKey, count]) => {
                  const pct = Math.round((count / maxStatusCount) * 100);
                  const statusLabel = STATUS_LABELS[stKey as keyof typeof STATUS_LABELS];
                  const fillColor =
                    stKey === 'concluded'
                      ? '#5EEAD4'
                      : stKey === 'unresolved'
                        ? '#FDA4AF'
                        : stKey === 'under_review'
                          ? '#FDE68A'
                          : stKey === 'paused'
                            ? '#93C5FD'
                            : '#FB923C';
                  return (
                    <li key={stKey} className="flex items-center gap-3">
                      <span className="w-24 shrink-0 text-[#D6DCEB] truncate">
                        {statusLabel ? t(statusLabel, locale) : stKey}
                      </span>
                      <span className="flex-1 h-2 rounded-full bg-[#FBF4E8]/12 overflow-hidden">
                        <span className="block h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: fillColor }} />
                      </span>
                      <span className="font-mono font-bold text-[#FBF4E8] w-5 text-right tabular-nums">{count}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
              <Link href="/insights" className="px-4 py-2 rounded-full bg-[#FBBF24] text-[#0F1E3D] font-bold hover:bg-[#FCD34D] transition-colors">
                Open Insights Dashboard
              </Link>
              <Link href="/methodology" className="text-[#D6DCEB] hover:text-[#FBBF24] underline underline-offset-4">
                {dict.sections.methodologyLink}
              </Link>
            </div>
          </aside>
        </div>

        {/* CHAPTER 8: National Timeline Heritage Scroll (Open, Zero Card Boxes) */}
        <section aria-labelledby="national-timeline-heading" className="pt-10 border-t-2 border-rule-strong/50 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="national-timeline-heading" className="font-display text-3xl sm:text-5xl font-bold text-ink">
              {dict.sections.nationalTimeline}
            </h2>
            <Link href="/timeline" className="text-sm font-bold text-saffron hover:underline underline-offset-4">
              {dict.sections.openFullTimeline}
            </Link>
          </div>

          <div className="overflow-x-auto pb-4">
            <ol className="relative flex gap-8 min-w-[780px] pt-6">
              <div
                className="absolute left-0 right-0 top-[34px] h-[3px] rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, #C83E17 0%, #F59E0B 35%, #0F1E3D 68%, #0A5E5A 100%)',
                }}
                aria-hidden="true"
              />
              {nationalEvents.map((ev, idx) => {
                const seal =
                  idx % 3 === 0
                    ? 'bg-[#C83E17] text-[#FBF4E8]'
                    : idx % 3 === 1
                      ? 'bg-[#0F1E3D] text-[#FBBF24]'
                      : 'bg-[#0A5E5A] text-[#FBF4E8]';
                return (
                  <li key={ev.eventId} className="relative flex-1 min-w-[175px] pt-9">
                    <span
                      className={`w-6 h-6 rounded-full border-2 border-bg font-mono text-[10px] font-bold inline-flex items-center justify-center absolute top-0 left-0 shadow-sm ${seal}`}
                      aria-hidden="true"
                    >
                      {idx + 1}
                    </span>
                    <div className="font-mono text-xs text-saffron font-bold tabular-nums">{ev.displayDate}</div>
                    <Link
                      href={`/case/${ev.caseId}#${ev.eventId}`}
                      className="font-display text-lg font-bold text-ink hover:text-saffron block mt-1 leading-snug transition-colors"
                    >
                      {ev.title}
                    </Link>
                    <div className="font-mono text-[11px] text-ink-muted mt-1">{formatCaseIdDisplay(ev.caseId)}</div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      </section>
    </div>
  );
}
