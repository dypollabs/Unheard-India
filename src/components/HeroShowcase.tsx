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
    <section className="relative w-full border-b border-rule overflow-x-clip bg-bg">
      {/* Subtle 24-spoke Ashoka Chakra geometry watermark */}
      <svg
        viewBox="0 0 200 200"
        aria-hidden="true"
        className="pointer-events-none select-none absolute -right-24 -top-24 w-[420px] h-[420px] opacity-[0.045] text-chakra-indigo"
      >
        <circle cx="100" cy="100" r="88" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="100" cy="100" r="14" fill="none" stroke="currentColor" strokeWidth="1.2" />
        {Array.from({ length: 24 }).map((_, i) => {
          const angle = (i * 15 * Math.PI) / 180;
          const x1 = 100 + Math.cos(angle) * 14;
          const y1 = 100 + Math.sin(angle) * 14;
          const x2 = 100 + Math.cos(angle) * 88;
          const y2 = 100 + Math.sin(angle) * 88;
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth="0.9" />;
        })}
      </svg>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.08] tracking-[-0.025em] text-ink">
              {dict.hero.headline}
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-ink-secondary max-w-[46ch]">
              {dict.hero.lead}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/archive"
                className="inline-flex items-center justify-center px-5 h-12 rounded-sm bg-ink text-bg text-sm font-medium hover:bg-saffron transition-colors whitespace-nowrap"
              >
                {dict.hero.primaryCta}
              </Link>
              <Link
                href="/methodology"
                className="inline-flex items-center justify-center px-5 h-12 rounded-sm border border-rule-strong bg-bg-elevated text-ink text-sm font-medium hover:bg-bg-subtle transition-colors whitespace-nowrap"
              >
                {dict.hero.secondaryCta}
              </Link>
            </div>

            {current ? (
              <div className="pt-6 border-t border-rule flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono text-ink-muted tabular-nums">
                      {formatCaseIdDisplay(current.caseId)}
                    </span>
                    <span className={`px-2 py-0.5 border rounded-sm font-medium ${statusColorClasses(current.status)}`}>
                      {t(STATUS_LABELS[current.status], locale)}
                    </span>
                  </div>
                  {count > 1 ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={prev}
                        aria-label={dict.hero.prevFeatured}
                        className="w-11 h-11 inline-flex items-center justify-center rounded-sm border border-rule-strong bg-bg-elevated text-ink hover:bg-bg-subtle"
                      >
                        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={next}
                        aria-label={dict.hero.nextFeatured}
                        className="w-11 h-11 inline-flex items-center justify-center rounded-sm border border-rule-strong bg-bg-elevated text-ink hover:bg-bg-subtle"
                      >
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
                </div>
                <Link href={caseHref} className="font-display text-lg font-medium text-ink hover:text-saffron leading-snug">
                  {t(current.title, locale)}
                </Link>
              </div>
            ) : null}
          </div>

          <figure className="lg:col-span-7 space-y-2.5">
            <div className="relative w-full aspect-[4/3] bg-bg-subtle border border-rule rounded-sm overflow-hidden">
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
            <figcaption className="text-xs text-ink-muted flex flex-wrap items-center justify-between gap-2">
              <span>{dict.hero.plateCaption}</span>
              {current ? (
                <span className="font-mono tabular-nums">
                  {index + 1} / {count}
                </span>
              ) : null}
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
