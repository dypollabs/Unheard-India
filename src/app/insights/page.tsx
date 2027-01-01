import type { Metadata } from 'next';
import Link from 'next/link';
import { getRequestLocale } from '@/lib/server-locale';
import { getPublicStatistics, listCategories, listPublishedCases } from '@/server/dal';
import { STATUS_LABELS, formatDateShort, t } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Archive Insights',
  description: 'Data summaries, distribution charts, and accessible tabular breakdowns derived strictly from published records.',
};

export default async function InsightsPage() {
  const [locale, stats, categories, cases] = await Promise.all([
    getRequestLocale(),
    getPublicStatistics(),
    listCategories(),
    listPublishedCases(),
  ]);

  const years = Object.entries(stats.byYear).sort(([a], [b]) => Number(a) - Number(b));
  const maxYear = Math.max(1, ...years.map(([, c]) => c));
  const maxCat = Math.max(1, ...categories.map((c) => c.caseCount));
  const statuses = Object.entries(stats.byStatus);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-10">
      <div className="border-b border-rule pb-6 space-y-2 max-w-3xl">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">India-Wide Archive Insights</h1>
        <p className="text-base text-ink-secondary">
          {stats.isDemoData
            ? 'Counts below reflect the 6 loaded illustrative demo fixtures only and are not real national statistics.'
            : 'Aggregated solely from published records.'}{' '}
          As of <span className="font-mono">{formatDateShort(stats.asOf, locale)}</span>.{' '}
          <Link href="/methodology" className="text-saffron underline underline-offset-2">
            Methodology
          </Link>
        </p>
      </div>

      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Published / loaded records', value: stats.totalCases },
          { label: 'States / UTs represented', value: stats.statesCoveredCount },
          { label: 'Document metadata links', value: stats.totalDocuments },
          { label: 'Archive categories', value: stats.totalCategories },
        ].map((item) => (
          <div key={item.label} className="bg-bg-elevated border border-rule rounded-2xl p-5 space-y-1">
            <dt className="text-xs text-ink-muted">{item.label}</dt>
            <dd className="font-display text-4xl font-semibold text-ink tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="bg-bg-elevated border border-rule rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-2xl font-semibold text-ink">Records initiated by year</h2>
          <div className="space-y-3">
            {years.map(([yr, count]) => (
              <div key={yr} className="grid grid-cols-12 items-center gap-3 text-sm">
                <span className="col-span-2 font-mono text-ink-secondary tabular-nums">{yr}</span>
                <div className="col-span-8 h-4 bg-bg-subtle rounded-2xl overflow-hidden">
                  <div
                    className="h-full bg-saffron rounded-full"
                    style={{ width: `${Math.round((count / maxYear) * 100)}%` }}
                  />
                </div>
                <span className="col-span-2 text-right font-mono tabular-nums text-ink">{count}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-bg-elevated border border-rule rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-2xl font-semibold text-ink">Distribution by category</h2>
          <div className="space-y-3">
            {categories.map((cat) => (
              <div key={cat.slug} className="grid grid-cols-12 items-center gap-3 text-sm">
                <Link href={`/category/${cat.slug}`} className="col-span-5 text-ink hover:text-saffron truncate">
                  {t(cat.name, locale)}
                </Link>
                <div className="col-span-5 h-4 bg-bg-subtle rounded-2xl overflow-hidden">
                  <div
                    className="h-full bg-india-green rounded-full"
                    style={{ width: `${Math.round((cat.caseCount / maxCat) * 100)}%` }}
                  />
                </div>
                <span className="col-span-2 text-right font-mono tabular-nums text-ink">{cat.caseCount}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="bg-bg-elevated border border-rule rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-2xl font-semibold text-ink">Accessible Tabular Breakdown (Status &amp; Records)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <caption className="sr-only">Case counts grouped by editorial status</caption>
            <thead className="bg-bg-subtle text-xs text-ink-secondary">
              <tr>
                <th scope="col" className="p-3 font-medium">Status</th>
                <th scope="col" className="p-3 font-medium text-right">Count</th>
                <th scope="col" className="p-3 font-medium text-right">Share of loaded records</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {statuses.map(([stKey, count]) => {
                const label = STATUS_LABELS[stKey as keyof typeof STATUS_LABELS];
                const share = cases.length > 0 ? `${Math.round((count / cases.length) * 100)}%` : '0%';
                return (
                  <tr key={stKey}>
                    <td className="p-3">
                      <Link href={`/archive?status=${stKey}`} className="text-ink hover:text-saffron font-medium">
                        {label ? t(label, locale) : stKey}
                      </Link>
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums">{count}</td>
                    <td className="p-3 text-right font-mono tabular-nums text-ink-secondary">{share}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
