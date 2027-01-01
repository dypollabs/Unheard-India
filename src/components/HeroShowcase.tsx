'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { UiDictionary } from '@/lib/i18n';
import type { Locale, PublicCaseRecord } from '@/lib/types';
import { STATUS_LABELS, formatCaseIdDisplay, statusColorClasses, t } from '@/lib/format';
import { ChakraMandala } from './IndianMotifs';

interface HeroShowcaseProps {
  featuredCases: PublicCaseRecord[];
  locale: Locale;
  dict: UiDictionary;
}

export function HeroShowcase({ featuredCases, locale, dict }: HeroShowcaseProps) {
  const [index, setIndex] = useState(0);
  const current = featuredCases[index];
  const count = featuredCases.length;

  function prev() {
    if (count <= 1) return;
    setIndex((i) => (i - 1 + count) % count);
  }

  function next() {
    if (count <= 1) return;
    setIndex((i) => (i + 1) % count);
  }

  const plateSrc =
    index === 0 ? '/images/hero-archival-india.webp' : (current?.coverImage.src ?? '/images/hero-archival-india.webp');
  const plateAlt =
    index === 0
      ? 'Sunlit Indian archival courtyard and sandstone colonnade with brass reading lamps, teak shelves, and stacked cotton-rag files tied with ribbon.'
      : (current?.coverImage.alt ?? 'Illustrative archival plate');
  const caseHref = current ? (locale === 'hi' ? `/hi/case/${current.caseId}` : `/case/${current.caseId}`) : '/archive';

  return (
    <section className="relative w-full overflow-x-clip bg-bg pt-8 sm:pt-12 lg:pt-14 pb-12 sm:pb-16">
      {/* Scroll-linked rotating 24-spoke Ashoka-inspired mandala */}
      <ChakraMandala className="w-[460px] h-[460px] lg:w-[600px] lg:h-[600px] text-saffron opacity-[0.09] absolute -right-40 top-6" />

      <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-7">
            <h1 className="font-display text-[clamp(2.6rem,5.4vw,4.5rem)] font-bold leading-[1.02] tracking-[-0.025em] text-ink">
              {dict.hero.headline}
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-ink-secondary max-w-[46ch]">
              {dict.hero.lead}
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                href="/archive"
                className="inline-flex items-center justify-center px-8 h-[52px] rounded-full bg-[#C83E17] text-[#FBF4E8] text-sm font-bold shadow-[var(--shadow-card)] hover:bg-[#9E2F10] hover:-translate-y-0.5 transition-transform whitespace-nowrap"
              >
                {dict.hero.primaryCta}
              </Link>
              <Link
                href="/methodology"
                className="inline-flex items-center justify-center px-7 h-[52px] rounded-full border-2 border-[#0F1E3D] text-ink text-sm font-bold hover:bg-[#0F1E3D] hover:text-[#FBF4E8] transition-colors whitespace-nowrap"
              >
                {dict.hero.secondaryCta}
              </Link>
            </div>

            {/* Borderless editorial dossier ticker anchored by a brass hairline rule */}
            {current ? (
              <div className="pt-6 border-t-2 border-rule-strong/70 flex flex-col gap-3 max-w-xl">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-saffron tabular-nums">
                      {formatCaseIdDisplay(current.caseId)}
                    </span>
                    <span className={`px-3 py-0.5 border rounded-full font-semibold ${statusColorClasses(current.status)}`}>
                      {t(STATUS_LABELS[current.status], locale)}
                    </span>
                  </div>
                  {count > 1 ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs text-ink-muted tabular-nums mr-1">
                        0{index + 1} / 0{count}
                      </span>
                      <button
                        type="button"
                        onClick={prev}
                        aria-label={dict.hero.prevFeatured}
                        className="w-10 h-10 inline-flex items-center justify-center rounded-full border border-rule-strong text-ink hover:bg-[#0F1E3D] hover:text-[#FBF4E8] hover:border-[#0F1E3D] transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={next}
                        aria-label={dict.hero.nextFeatured}
                        className="w-10 h-10 inline-flex items-center justify-center rounded-full border border-rule-strong text-ink hover:bg-[#0F1E3D] hover:text-[#FBF4E8] hover:border-[#0F1E3D] transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
                </div>
                <Link
                  href={caseHref}
                  className="font-display text-xl sm:text-2xl font-semibold text-ink hover:text-saffron leading-snug transition-colors"
                >
                  {t(current.title, locale)}
                </Link>
              </div>
            ) : null}
          </div>

          {/* Sculptural Mehrab / Jharokha arched plate with double brass outline + circular seal */}
          <figure className="lg:col-span-6 flex flex-col items-center lg:items-end">
            <div className="relative w-full max-w-[520px] p-3 sm:p-4 arch-ring border-2 border-[#B83214]/65 bg-bg-subtle/60">
              <div className="relative w-full aspect-[4/4.35] mehrab-arch overflow-hidden border-[3px] border-[#0F1E3D] bg-bg-muted shadow-[var(--shadow-card-hover)]">
                <img
                  src={plateSrc}
                  alt={plateAlt}
                  width={1152}
                  height={864}
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Circular Heritage Archive Seal overlapping arch shoulder */}
              <div
                aria-hidden="true"
                className="absolute -bottom-5 -left-3 sm:-left-6 w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#0F1E3D] text-[#FBBF24] border-4 border-bg flex flex-col items-center justify-center text-center shadow-[var(--shadow-card-hover)]"
              >
                <span className="font-mono text-[10px] text-[#5EEAD4] font-semibold leading-none">
                  {locale === 'hi' ? 'अभिलेख' : 'ATLAS'}
                </span>
                <span className="font-display text-2xl sm:text-3xl font-bold leading-none mt-1 tabular-nums text-[#FBF4E8]">
                  36
                </span>
                <span className="text-[10px] font-medium text-[#FBBF24] leading-tight mt-0.5">
                  {locale === 'hi' ? 'राज्य व क्षेत्र' : 'States / UTs'}
                </span>
              </div>
            </div>

            <figcaption className="text-xs text-ink-muted mt-8 max-w-[46ch] text-center lg:text-right">
              {dict.hero.plateCaption}
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
