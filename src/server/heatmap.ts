import type { HeatmapFormula, PublicCaseRecord, StateIndicator } from '@/lib/types';

export interface StateMeta {
  slug: string;
  name: string;
  code: string;
  kind: 'State' | 'UT';
}

const SENSITIVITY_WEIGHT: Record<PublicCaseRecord['sensitivity'], number> = {
  low: 0.25,
  medium: 0.6,
  high: 1.0,
};

const OPEN_STATUSES = new Set(['ongoing', 'unresolved', 'under_review', 'paused']);

export function computeStateIndicators(
  states: StateMeta[],
  cases: PublicCaseRecord[],
  formula: HeatmapFormula,
  dateRange?: { startYear?: number; endYear?: number },
  referenceYear = 2027,
): StateIndicator[] {
  const filteredCases = cases.filter((c) => {
    if (dateRange?.startYear && c.yearStarted < dateRange.startYear) return false;
    if (dateRange?.endYear && c.yearStarted > dateRange.endYear) return false;
    return true;
  });

  const weightSum =
    formula.weights.sensitivity + formula.weights.pendingCases + formula.weights.elapsedTime;
  const safeSum = weightSum > 0 ? weightSum : 1;

  return states.map((st) => {
    const matched = filteredCases.filter((c) =>
      c.locations.some((loc) => loc.stateSlug === st.slug),
    );
    if (matched.length === 0) {
      return {
        slug: st.slug,
        name: st.name,
        code: st.code,
        kind: st.kind,
        caseCount: 0,
        pendingCount: 0,
        highSensitivityCount: 0,
        avgElapsedYears: null,
        sensitivityScore: null,
        pendingScore: null,
        elapsedScore: null,
        combinedScore: null,
        coverageStatus: 'no_records_loaded',
      };
    }

    const pendingCount = matched.filter((c) => OPEN_STATUSES.has(c.status)).length;
    const highSensitivityCount = matched.filter((c) => c.sensitivity === 'high').length;
    const avgSensitivity =
      matched.reduce((acc, c) => acc + SENSITIVITY_WEIGHT[c.sensitivity], 0) / matched.length;
    const pendingRatio = pendingCount / matched.length;
    const avgElapsedYears =
      matched.reduce((acc, c) => acc + Math.max(0, referenceYear - c.yearStarted), 0) /
      matched.length;
    const elapsedNormalized = Math.min(1, avgElapsedYears / 10);

    const combined =
      (avgSensitivity * formula.weights.sensitivity +
        pendingRatio * formula.weights.pendingCases +
        elapsedNormalized * formula.weights.elapsedTime) /
      safeSum;

    return {
      slug: st.slug,
      name: st.name,
      code: st.code,
      kind: st.kind,
      caseCount: matched.length,
      pendingCount,
      highSensitivityCount,
      avgElapsedYears: Math.round(avgElapsedYears * 10) / 10,
      sensitivityScore: Math.round(avgSensitivity * 100) / 100,
      pendingScore: Math.round(pendingRatio * 100) / 100,
      elapsedScore: Math.round(elapsedNormalized * 100) / 100,
      combinedScore: Math.round(combined * 100) / 100,
      coverageStatus: matched.length >= 2 ? 'documented' : 'partial',
    };
  });
}

/** Crisp, accessible emerald-to-turmeric-to-coral ramp used solely for documented indicators. */
export function indicatorFillColor(score: number | null, isDark = false): string {
  if (score === null) {
    return isDark ? '#261F33' : '#F3E8DD';
  }
  const clamped = Math.max(0, Math.min(1, score));
  if (isDark) {
    if (clamped < 0.35) return '#0F513D';
    if (clamped < 0.65) return '#854D0E';
    return '#9F1239';
  }
  if (clamped < 0.35) return '#6EE7B7';
  if (clamped < 0.65) return '#FCD34D';
  return '#FDA4AF';
}
