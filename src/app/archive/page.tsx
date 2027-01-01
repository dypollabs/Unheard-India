import type { Metadata } from 'next';
import Link from 'next/link';
import { getRequestLocale } from '@/lib/server-locale';
import { listCategories, listPublishedCases } from '@/server/dal';
import { getIndiaStatesMeta } from '@/server/states';
import { ArchiveExplorer } from '@/components/ArchiveExplorer';

export const metadata: Metadata = {
  title: 'Complete Case Archive',
  description: 'Unified searchable archive of public-interest records filtered by category, state, status, and year.',
};

export default async function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; state?: string; status?: string; year?: string }>;
}) {
  const [locale, cases, categories, states, sp] = await Promise.all([
    getRequestLocale(),
    listPublishedCases(),
    listCategories(),
    getIndiaStatesMeta(),
    searchParams,
  ]);

  const years = Array.from(new Set(cases.map((c) => c.yearStarted))).sort((a, b) => b - a);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
      <div className="border-b border-rule pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink tracking-[-0.02em]">
            {locale === 'hi' ? 'संपूर्ण अभिलेखागार' : 'Complete Case Archive'}
          </h1>
          <p className="text-base text-ink-secondary leading-relaxed">
            Chronologically ordered public-interest records across India. Priority scores remain internal and are never exposed as public ranking.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {years.map((y) => (
            <Link
              key={y}
              href={`/archive/year/${y}`}
              className="font-mono text-xs px-3 h-10 inline-flex items-center border border-rule-strong rounded-full bg-bg-elevated text-ink hover:border-saffron hover:text-saffron"
            >
              {y}
            </Link>
          ))}
        </div>
      </div>

      <ArchiveExplorer
        cases={cases}
        categories={categories}
        states={states.map((s) => ({ slug: s.slug, name: s.name }))}
        locale={locale}
        initialCategory={sp.category}
        initialState={sp.state}
        initialStatus={sp.status}
        initialYear={sp.year}
      />
    </div>
  );
}
