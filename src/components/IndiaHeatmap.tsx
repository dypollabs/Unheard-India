'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { geoMercator, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import { X } from 'lucide-react';
import type { HeatmapFormula, PublicCaseRecord, StateIndicator } from '@/lib/types';
import { computeStateIndicators, indicatorFillColor, type StateMeta } from '@/server/heatmap';
import type { IndiaStatesGeoCollection } from '@/server/states';

type LayerKey = 'combined' | 'sensitivity' | 'pending' | 'elapsed';

interface IndiaHeatmapProps {
  geo: IndiaStatesGeoCollection;
  cases: PublicCaseRecord[];
  formula: HeatmapFormula;
}

const LAYER_LABELS: Record<LayerKey, { label: string; description: string }> = {
  combined: {
    label: 'Combined score',
    description: 'Weighted blend of sensitivity, pending ratio, and elapsed time (versioned formula).',
  },
  sensitivity: {
    label: 'Sensitivity',
    description: 'Average editorial sensitivity classification of documented records.',
  },
  pending: {
    label: 'Pending cases',
    description: 'Proportion of records currently ongoing, unresolved, paused, or under review.',
  },
  elapsed: {
    label: 'Elapsed time',
    description: 'Average years elapsed since start year, normalized against a 10-year scale.',
  },
};

export function IndiaHeatmap({ geo, cases, formula }: IndiaHeatmapProps) {
  const [layer, setLayer] = useState<LayerKey>('combined');
  const [startYear, setStartYear] = useState(2015);
  const [endYear, setEndYear] = useState(2027);
  const [searchTerm, setSearchTerm] = useState('');
  const [selected, setSelected] = useState<StateIndicator | null>(null);
  const [isDark, setIsDark] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const syncTheme = () => setIsDark(document.documentElement.getAttribute('data-theme') === 'dark');
    syncTheme();
    const obs = new MutationObserver(syncTheme);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selected) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [selected]);

  const statesMeta: StateMeta[] = useMemo(() => geo.features.map((f) => f.properties), [geo]);

  const indicators = useMemo(
    () =>
      computeStateIndicators(statesMeta, cases, formula, {
        startYear: Math.min(startYear, endYear),
        endYear: Math.max(startYear, endYear),
      }),
    [statesMeta, cases, formula, startYear, endYear],
  );

  const indicatorMap = useMemo(() => new Map(indicators.map((i) => [i.slug, i])), [indicators]);

  const pathGenerator = useMemo(() => {
    const proj = geoMercator().fitExtent(
      [
        [18, 16],
        [522, 584],
      ],
      geo as unknown as GeoPermissibleObjects,
    );
    return geoPath(proj);
  }, [geo]);

  function scoreForLayer(ind: StateIndicator | undefined): number | null {
    if (!ind) return null;
    if (layer === 'sensitivity') return ind.sensitivityScore;
    if (layer === 'pending') return ind.pendingScore;
    if (layer === 'elapsed') return ind.elapsedScore;
    return ind.combinedScore;
  }

  const filteredTable = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return indicators
      .filter((st) => (!q ? true : st.name.toLowerCase().includes(q) || st.code.toLowerCase().includes(q)))
      .sort((a, b) => b.caseCount - a.caseCount || a.name.localeCompare(b.name));
  }, [indicators, searchTerm]);

  const documentedStatesCount = indicators.filter((i) => i.caseCount > 0).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule pb-4">
        <div role="tablist" aria-label="Map indicator layer" className="flex flex-wrap gap-2">
          {(Object.keys(LAYER_LABELS) as LayerKey[]).map((key) => {
            const active = layer === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setLayer(key)}
                className={`px-3.5 h-11 text-sm rounded-full border transition-colors ${
                  active
                    ? 'bg-[#0F1E3D] text-[#FBBF24] border-[#0F1E3D] font-bold'
                    : 'bg-bg-elevated text-ink-secondary border-rule-strong hover:bg-bg-subtle hover:text-ink'
                }`}
              >
                {LAYER_LABELS[key].label}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-ink-muted max-w-md">{LAYER_LABELS[layer].description}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-bg-elevated border border-rule rounded-2xl p-4 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <span>
              Formula <strong className="font-mono text-ink">{formula.version}</strong> (effective {formula.effectiveDate})
            </span>
            <span className="tabular-nums">
              {documentedStatesCount} of {statesMeta.length} States/UTs with loaded records
            </span>
          </div>

          <div className="w-full overflow-hidden">
            <svg
              viewBox="0 0 540 600"
              role="img"
              aria-label="Interactive India map showing documented public-interest archive indicators by State and Union Territory"
              className="w-full max-w-[560px] mx-auto h-auto block"
            >
              {geo.features.map((feat) => {
                const ind = indicatorMap.get(feat.properties.slug);
                const val = scoreForLayer(ind);
                const fill = indicatorFillColor(val, isDark);
                const d = pathGenerator(feat as unknown as GeoPermissibleObjects) ?? '';
                const isSelected = selected?.slug === feat.properties.slug;
                return (
                  <path
                    key={feat.properties.slug}
                    d={d}
                    fill={fill}
                    stroke={isSelected ? 'var(--saffron-vivid)' : isDark ? '#54446B' : '#9B7A67'}
                    strokeWidth={isSelected ? 2.2 : 0.8}
                    tabIndex={0}
                    role="button"
                    aria-label={`${feat.properties.name}: ${ind?.caseCount ?? 0} loaded records, ${
                      val === null ? 'unrecorded' : `indicator ${val}`
                    }`}
                    onClick={() => ind && setSelected(ind)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (ind) setSelected(ind);
                      }
                    }}
                    className="cursor-pointer transition-opacity hover:opacity-85 focus:outline-none focus-visible:stroke-[var(--saffron)] focus-visible:stroke-[2px]"
                  />
                );
              })}
            </svg>
          </div>

          {/* Dual-handle horizontal date range timeline slider */}
          <div className="pt-4 border-t border-rule space-y-3">
            <div className="flex items-center justify-between text-xs text-ink-secondary font-mono tabular-nums">
              <label htmlFor="map-year-start">Start: {Math.min(startYear, endYear)}</label>
              <span>Selected range: {Math.min(startYear, endYear)} to {Math.max(startYear, endYear)}</span>
              <label htmlFor="map-year-end">End: {Math.max(startYear, endYear)}</label>
            </div>
            <div className="relative h-8 flex items-center">
              <div className="w-full h-1.5 bg-bg-muted rounded-full relative">
                <div
                  className="absolute h-full bg-saffron rounded-full"
                  style={{
                    left: `${((Math.min(startYear, endYear) - 2015) / 12) * 100}%`,
                    right: `${100 - ((Math.max(startYear, endYear) - 2015) / 12) * 100}%`,
                  }}
                />
              </div>
              <input
                id="map-year-start"
                type="range"
                min={2015}
                max={2027}
                value={startYear}
                onChange={(e) => setStartYear(Number(e.target.value))}
                className="dual-range-input absolute inset-0 w-full h-full"
                aria-label="Filter start year"
              />
              <input
                id="map-year-end"
                type="range"
                min={2015}
                max={2027}
                value={endYear}
                onChange={(e) => setEndYear(Number(e.target.value))}
                className="dual-range-input absolute inset-0 w-full h-full"
                aria-label="Filter end year"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-ink-secondary pt-1">
            <span className="inline-flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full inline-block border border-rule-strong" style={{ background: indicatorFillColor(0.2, isDark) }} />
              Lower indicator
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full inline-block border border-rule-strong" style={{ background: indicatorFillColor(0.5, isDark) }} />
              Moderate indicator
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full inline-block border border-rule-strong" style={{ background: indicatorFillColor(0.85, isDark) }} />
              Higher indicator
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full inline-block border border-rule-strong" style={{ background: indicatorFillColor(null, isDark) }} />
              No records loaded (not zero)
            </span>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Indicators visualize archive documentation metrics only. They are not safety, moral, or political rankings of any state, population, or government.
          </p>
        </div>

        {/* Accessible searchable state & UT list/table equivalent */}
        <div className="lg:col-span-5 bg-bg-elevated border border-rule rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="space-y-2">
            <label htmlFor="state-filter-input" className="text-sm font-medium text-ink block">
              Search States and Union Territories
            </label>
            <input
              id="state-filter-input"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by state name or code (e.g. Rajasthan, KL)"
              className="w-full h-11 px-3 text-base sm:text-sm bg-bg border border-rule-strong rounded-full text-ink placeholder:text-ink-muted"
            />
          </div>

          <div className="overflow-x-auto max-h-[540px] overflow-y-auto border-t border-rule">
            <table className="w-full text-sm text-left">
              <caption className="sr-only">State and Union Territory archive indicator counts</caption>
              <thead className="sticky top-0 bg-bg-subtle text-xs text-ink-secondary">
                <tr>
                  <th scope="col" className="py-2.5 px-2 font-medium">State / UT</th>
                  <th scope="col" className="py-2.5 px-2 font-medium text-right">Records</th>
                  <th scope="col" className="py-2.5 px-2 font-medium text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {filteredTable.map((st) => {
                  const sc = scoreForLayer(st);
                  return (
                    <tr key={st.slug} className="hover:bg-bg-subtle">
                      <td className="py-2.5 px-2">
                        <button
                          type="button"
                          onClick={() => setSelected(st)}
                          className="text-left text-ink hover:text-saffron font-medium"
                        >
                          {st.name}
                        </button>
                        <div className="text-xs text-ink-muted">{st.kind}</div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-ink-secondary">
                        {st.caseCount > 0 ? st.caseCount : '0'}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-xs text-ink-muted">
                        {sc !== null ? sc.toFixed(2) : 'Unrecorded'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Native accessible modal popup for quick state stats */}
      <dialog
        ref={dialogRef}
        onClose={() => setSelected(null)}
        aria-labelledby="state-dialog-title"
        className="w-[calc(100%-2rem)] max-w-md bg-bg-elevated text-ink border border-rule-strong rounded-2xl p-6 m-auto shadow-[var(--shadow-card)]"
      >
        {selected ? (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="state-dialog-title" className="font-display text-2xl font-semibold text-ink">
                  {selected.name}
                </h2>
                <p className="text-xs text-ink-muted">{selected.kind} · Code {selected.code}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close state summary"
                className="w-11 h-11 inline-flex items-center justify-center rounded-full border border-rule-strong text-ink hover:bg-bg-subtle"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-sm border-y border-rule py-4">
              <div>
                <dt className="text-xs text-ink-muted">Loaded records</dt>
                <dd className="font-mono text-lg font-medium tabular-nums">{selected.caseCount}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Pending / open</dt>
                <dd className="font-mono text-lg font-medium tabular-nums">
                  {selected.caseCount > 0 ? selected.pendingCount : 'Unrecorded'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">High sensitivity</dt>
                <dd className="font-mono text-lg font-medium tabular-nums">
                  {selected.caseCount > 0 ? selected.highSensitivityCount : 'Unrecorded'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Avg. elapsed</dt>
                <dd className="font-mono text-lg font-medium tabular-nums">
                  {selected.avgElapsedYears !== null ? `${selected.avgElapsedYears} yr` : 'Unrecorded'}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="px-4 h-11 text-sm border border-rule-strong rounded-full text-ink hover:bg-bg-subtle"
              >
                Close
              </button>
              <Link
                href={`/state/${selected.slug}`}
                className="px-4 h-11 inline-flex items-center text-sm font-medium bg-ink text-bg rounded-full hover:bg-saffron transition-colors"
              >
                Explore state archive
              </Link>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
