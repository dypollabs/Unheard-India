'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { UiDictionary } from '@/lib/i18n';
import type { Locale, PublicCaseRecord } from '@/lib/types';
import { STATUS_LABELS, formatCaseIdDisplay, statusColorClasses, t } from '@/lib/format';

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

  const plateSrc = index === 0 ? '/images/hero-archival-india.webp' : (current?.coverImage.src ?? '/images/hero-archival-india.webp');
  const plateAlt =
    index === 0
      ? 'Sunlit Indian archival courtyard and sandstone colonnade with brass reading lamps, teak shelves, and stacked cotton-rag files tied with ribbon.'
      : (current?.coverImage.alt ?? 'Illustrative archival plate');
  const caseHref = current ? (locale === 'hi' ? `/hi/case/${current.caseId}` : `/case/${current.caseId}`) : '/archive';

  return (
    <section className="relative w-full border-b border-rule overflow-x-clip bg-bg hero-aura">
      {/* Vibrant 24-spoke Ashoka Chakra watermark with soft circular glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute -right-28 -top-28 w-[460px] h-[460px] rounded-full bg-[radial-gradient(circle,rgba(234,88,12,0.12)_0%,rgba(37,99,235,0.08)_45%,transparent_72%)]"
      />
      <svg
        viewBox="0 0 200 200"
        aria-hidden="true"
        className="pointer-events-none select-none absolute -right-24 -top-24 w-[420px] h-[420px] opacity-[0.085] text-chakra-indigo"
      >
        <circle cx="100" cy="100" r="88" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="100" cy="100" r="14" fill="none" stroke="currentColor" strokeWidth="1.6" />
        {Array.from({ length: 24 }).map((_, i) => {
          const angle = (i * 15 * Math.PI) / 180;
          const x1 = 100 + Math.cos(angle) * 14;
          const y1 = 100 + Math.sin(angle) * 14;
          const x2 = 100 + Math.cos(angle) * 88;
          const y2 = 100 + Math.sin(angle) * 88;
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth="1.1" />;
        })}
      </svg>

      <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.06] tracking-[-0.025em] text-ink">
              {dict.hero.headline}
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-ink-secondary max-w-[46ch]">
              {dict.hero.lead}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/archive"
                className="inline-flex items-center justify-center px-7 h-12 rounded-full bg-saffron-vivid text-white text-sm font-semibold shadow-[var(--shadow-card)] hover:bg-saffron hover:-translate-y-0.5 transition-all whitespace-nowrap"
              >
                {dict.hero.primaryCta}
              </Link>
              <Link
                href="/methodology"
                className="inline-flex items-center justify-center px-6 h-12 rounded-full border border-chakra-indigo/30 bg-chakra-soft text-chakra-indigo text-sm font-semibold hover:bg-bg-elevated transition-colors whitespace-nowrap"
              >
                {dict.hero.secondaryCta}
              </Link>
            </div>

            {current ? (
              <div className="p-5 rounded-3xl bg-bg-elevated border border-rule shadow-[var(--shadow-card)] flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono px-2.5 py-1 rounded-full bg-bg-subtle text-ink-secondary tabular-nums font-medium">
                      {formatCaseIdDisplay(current.caseId)}
                    </span>
                    <span className={`px-3 py-1 border rounded-full font-semibold ${statusColorClasses(current.status)}`}>
                      {t(STATUS_LABELS[current.status], locale)}
                    </span>
                  </div>
                  {count > 1 ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={prev}
                        aria-label={dict.hero.prevFeatured}
                        className="w-10 h-10 inline-flex items-center justify-center rounded-full border border-rule-strong bg-bg-subtle text-ink hover:bg-saffron-soft hover:text-saffron hover:border-saffron-border transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={next}
                        aria-label={dict.hero.nextFeatured}
                        className="w-10 h-10 inline-flex items-center justify-center rounded-full border border-rule-strong bg-bg-subtle text-ink hover:bg-saffron-soft hover:text-saffron hover:border-saffron-border transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
                </div>
                <Link href={caseHref} className="font-display text-lg font-semibold text-ink hover:text-saffron leading-snug transition-colors">
                  {t(current.title, locale)}
                </Link>
              </div>
            ) : null}
          </div>

          <figure className="lg:col-span-7 space-y-3">
            <div className="relative w-full aspect-[4/3] bg-bg-subtle border-2 border-bg-elevated rounded-[2rem] shadow-[var(--shadow-card-hover)] overflow-hidden">
              {/* Native eager img with fetchpriority="high" for hero LCP */}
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
            <figcaption className="text-xs text-ink-muted flex flex-wrap items-center justify-between gap-2 px-2">
              <span>{dict.hero.plateCaption}</span>
              {current && count > 1 ? (
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {featuredCases.map((fc, dotIdx) => (
                      <button
                        key={fc.caseId}
                        type="button"
                        tabIndex={-1}
                        onClick={() => setIndex(dotIdx)}
                        className={`h-2.5 rounded-full transition-all ${
                          dotIdx === index
                            ? 'w-7 bg-saffron-vivid'
                            : 'w-2.5 bg-rule-strong/60 hover:bg-saffron-border'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-mono tabular-nums text-ink-secondary font-medium">
                    {index + 1} / {count}
                  </span>
                </div>
              ) : null}
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
