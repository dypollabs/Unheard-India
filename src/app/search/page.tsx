import type { Metadata } from 'next';
import Link from 'next/link';
import { getRequestLocale } from '@/lib/server-locale';
import { listCategories, searchPublishedArchive } from '@/server/dal';
import { getIndiaStatesMeta } from '@/server/states';
import { STATUS_LABELS, formatCaseIdDisplay, statusColorClasses, t } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Search Archive',
  description: 'Deep search across Case IDs, titles, official references, people, locations, dates, timelines, and sources.',
  robots: { index: false, follow: true },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    state?: string;
    status?: string;
    yearFrom?: string;
    yearTo?: string;
    documentType?: string;
    issuer?: string;
  }>;
}) {
  const [sp, locale, categories, states] = await Promise.all([
    searchParams,
    getRequestLocale(),
    listCategories(),
    getIndiaStatesMeta(),
  ]);

  const hits = await searchPublishedArchive({
    query: sp.q,
    category: sp.category,
    state: sp.state,
    status: sp.status,
    yearFrom: sp.yearFrom ? Number(sp.yearFrom) : undefined,
    yearTo: sp.yearTo ? Number(sp.yearTo) : undefined,
    documentType: sp.documentType,
    issuer: sp.issuer,
  });

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
      <div className="space-y-2 border-b border-rule pb-6">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">Smart Archive Search</h1>
        <p className="text-sm text-ink-secondary">
          Matches permanent #UI IDs, official references, titles (English and Hindi), people, states, timelines, and approximate spelling variants.
        </p>
      </div>

      <form action="/search" method="get" className="bg-bg-elevated border border-rule rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label htmlFor="search-main-q" className="sr-only">
              Search query
            </label>
            <input
              id="search-main-q"
              name="q"
              type="search"
              defaultValue={sp.q ?? ''}
              placeholder="e.g. UI10DM01, water, Jaipur, wetland, 2021, जल"
              className="w-full h-12 px-4 text-base bg-bg border border-rule-strong rounded-full text-ink"
            />
          </div>
          <button
            type="submit"
            className="h-12 px-6 bg-ink text-bg text-sm font-medium rounded-full hover:bg-saffron transition-colors whitespace-nowrap"
          >
            Search archive
          </button>
        </div>

        <details open={Boolean(sp.category || sp.state || sp.status || sp.yearFrom || sp.yearTo || sp.issuer)}>
          <summary className="text-xs font-medium text-chakra-indigo cursor-pointer select-none py-1">
            Advanced filters (category, state, status, year range, issuer)
          </summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4">
            <select name="category" defaultValue={sp.category ?? ''} aria-label="Filter category" className="h-11 px-3 text-sm bg-bg border border-rule-strong rounded-full">
              <option value="">All categories</option>
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>{t(cat.name, locale)}</option>
              ))}
            </select>
            <select name="state" defaultValue={sp.state ?? ''} aria-label="Filter state" className="h-11 px-3 text-sm bg-bg border border-rule-strong rounded-full">
              <option value="">All States / UTs</option>
              {states.map((st) => (
                <option key={st.slug} value={st.slug}>{st.name}</option>
              ))}
            </select>
            <select name="status" defaultValue={sp.status ?? ''} aria-label="Filter status" className="h-11 px-3 text-sm bg-bg border border-rule-strong rounded-full">
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([k, lbl]) => (
                <option key={k} value={k}>{t(lbl, locale)}</option>
              ))}
            </select>
            <input name="issuer" type="text" defaultValue={sp.issuer ?? ''} placeholder="Issuing authority" aria-label="Issuing authority" className="h-11 px-3 text-sm bg-bg border border-rule-strong rounded-full" />
          </div>
        </details>
      </form>

      <div className="space-y-2">
        <p className="text-xs font-mono text-ink-muted">
          {hits.length} result{hits.length === 1 ? '' : 's'}
          {sp.q ? ` for "${sp.q}"` : ''}
        </p>

        {hits.length === 0 ? (
          <div className="bg-bg-elevated border border-rule rounded-2xl p-8 space-y-2">
            <h2 className="font-display text-2xl text-ink">No matching records</h2>
            <p className="text-sm text-ink-secondary">
              Your query was kept unchanged. Try searching by a shorter keyword, a permanent ID such as #UI10DM01, a state name, or clear the advanced filters.
            </p>
          </div>
        ) : (
          <ul className="bg-bg-elevated border border-rule rounded-2xl divide-y divide-rule">
            {hits.map((hit) => {
              const c = hit.caseRecord;
              return (
                <li key={c.caseId} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-bg-subtle/50">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono text-saffron font-medium">{formatCaseIdDisplay(c.caseId)}</span>
                      <span className={`px-2 py-0.5 border rounded-full ${statusColorClasses(c.status)}`}>
                        {t(STATUS_LABELS[c.status], locale)}
                      </span>
                      {hit.matchType === 'approximate' ? (
                        <span className="px-2 py-0.5 border border-rule bg-bg-subtle rounded-full text-ink-muted">
                          Approximate match
                        </span>
                      ) : null}
                      {c.isDemoFixture ? (
                        <span className="font-mono text-[11px] px-1.5 py-0.5 border border-saffron-border bg-saffron-soft text-saffron rounded-full">
                          DEMO
                        </span>
                      ) : null}
                    </div>
                    <h2 className="font-display text-xl font-medium text-ink">
                      <Link href={`/case/${c.caseId}`} className="hover:text-saffron">
                        {t(c.title, locale)}
                      </Link>
                    </h2>
                    <p className="text-xs text-ink-secondary line-clamp-2">{hit.matchContext}</p>
                    {hit.matchedFields.length > 0 ? (
                      <div className="text-[11px] text-ink-muted">
                        Matched in: {hit.matchedFields.join(', ')}
                      </div>
                    ) : null}
                  </div>
                  <div className="text-xs font-mono text-ink-muted shrink-0 sm:text-right">
                    <div>{c.yearStarted}</div>
                    <div>{Array.from(new Set(c.locations.map((l) => l.stateName))).slice(0, 2).join(', ')}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
