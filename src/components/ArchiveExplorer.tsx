'use client';

import { useMemo, useState } from 'react';
import { LayoutGrid, List } from 'lucide-react';
import type { CategoryRecord, Locale, PublicCaseRecord } from '@/lib/types';
import { STATUS_LABELS, t } from '@/lib/format';
import { CaseCard } from './CaseCard';

interface ArchiveExplorerProps {
  cases: PublicCaseRecord[];
  categories: CategoryRecord[];
  states: { slug: string; name: string }[];
  locale: Locale;
  initialCategory?: string;
  initialState?: string;
  initialStatus?: string;
  initialYear?: string;
}

export function ArchiveExplorer({
  cases,
  categories,
  states,
  locale,
  initialCategory = '',
  initialState = '',
  initialStatus = '',
  initialYear = '',
}: ArchiveExplorerProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [stateSlug, setStateSlug] = useState(initialState);
  const [status, setStatus] = useState(initialStatus);
  const [year, setYear] = useState(initialYear);
  const [view, setView] = useState<'grid' | 'list'>('grid');

  const years = useMemo(
    () => Array.from(new Set(cases.map((c) => c.yearStarted))).sort((a, b) => b - a),
    [cases],
  );

  // Chronological sorting only (priority score sorting is prohibited publicly per Section 6.1)
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases
      .filter((c) => {
        if (category && !c.categorySlugs.includes(category)) return false;
        if (stateSlug && !c.locations.some((l) => l.stateSlug === stateSlug)) return false;
        if (status && c.status !== status) return false;
        if (year && String(c.yearStarted) !== year) return false;
        if (q) {
          const hay = `${c.caseId} ${c.title.en} ${c.title.hi ?? ''} ${c.shortDescription.en} ${c.locations
            .map((l) => `${l.name} ${l.stateName}`)
            .join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.yearStarted - a.yearStarted || b.lastUpdatedAt.localeCompare(a.lastUpdatedAt));
  }, [cases, query, category, stateSlug, status, year]);

  function resetFilters() {
    setQuery('');
    setCategory('');
    setStateSlug('');
    setStatus('');
    setYear('');
  }

  return (
    <div className="space-y-6">
      <div className="bg-bg-elevated border border-rule rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2">
            <label htmlFor="archive-q" className="text-xs font-medium text-ink-secondary block mb-1">
              Keyword or #UI ID
            </label>
            <input
              id="archive-q"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter title, ID, location"
              className="w-full h-11 px-3 text-base sm:text-sm bg-bg border border-rule-strong rounded-full text-ink"
            />
          </div>

          <div>
            <label htmlFor="archive-cat" className="text-xs font-medium text-ink-secondary block mb-1">
              Category
            </label>
            <select
              id="archive-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-11 px-2.5 text-base sm:text-sm bg-bg border border-rule-strong rounded-full text-ink"
            >
              <option value="">All categories</option>
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {t(cat.name, locale)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="archive-state" className="text-xs font-medium text-ink-secondary block mb-1">
              State / UT
            </label>
            <select
              id="archive-state"
              value={stateSlug}
              onChange={(e) => setStateSlug(e.target.value)}
              className="w-full h-11 px-2.5 text-base sm:text-sm bg-bg border border-rule-strong rounded-full text-ink"
            >
              <option value="">All States/UTs</option>
              {states.map((st) => (
                <option key={st.slug} value={st.slug}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="archive-status" className="text-xs font-medium text-ink-secondary block mb-1">
              Status
            </label>
            <select
              id="archive-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full h-11 px-2.5 text-base sm:text-sm bg-bg border border-rule-strong rounded-full text-ink"
            >
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {t(label, locale)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-rule">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <label htmlFor="archive-year" className="text-xs font-medium text-ink-secondary">
              Year:
            </label>
            <select
              id="archive-year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="h-10 px-2.5 text-sm bg-bg border border-rule-strong rounded-full text-ink"
            >
              <option value="">All years</option>
              {years.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
            <span className="text-xs text-ink-muted font-mono tabular-nums">
              {filtered.length} record{filtered.length === 1 ? '' : 's'} (chronological)
            </span>
            {query || category || stateSlug || status || year ? (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-saffron font-medium hover:underline underline-offset-4 min-h-[32px]"
              >
                Reset filters
              </button>
            ) : null}
          </div>

          <div role="group" aria-label="Archive display layout" className="inline-flex border border-rule-strong rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setView('grid')}
              aria-pressed={view === 'grid'}
              aria-label="Grid view"
              className={`px-3 h-10 inline-flex items-center gap-1.5 text-xs ${
                view === 'grid' ? 'bg-ink text-bg' : 'bg-bg-elevated text-ink-secondary hover:bg-bg-subtle'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => setView('list')}
              aria-pressed={view === 'list'}
              aria-label="List view"
              className={`px-3 h-10 inline-flex items-center gap-1.5 text-xs border-l border-rule-strong ${
                view === 'list' ? 'bg-ink text-bg' : 'bg-bg-elevated text-ink-secondary hover:bg-bg-subtle'
              }`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              List
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-bg-elevated border border-rule rounded-2xl p-10 text-center space-y-3">
          <h2 className="font-display text-2xl font-medium text-ink">No matching records found</h2>
          <p className="text-sm text-ink-secondary">
            Try clearing one or more filters or broadening the search term. Unheard India never hides empty results behind invented records.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 h-11 text-sm font-medium bg-ink text-bg rounded-full hover:bg-saffron"
          >
            Clear all filters
          </button>
        </div>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((c) => (
            <CaseCard key={c.caseId} record={c} locale={locale} />
          ))}
        </div>
      ) : (
        <div className="bg-bg-elevated border border-rule rounded-2xl px-5 divide-y divide-rule">
          {filtered.map((c) => (
            <CaseCard key={c.caseId} record={c} locale={locale} variant="compact" />
          ))}
        </div>
      )}
    </div>
  );
}
