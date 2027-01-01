import type { PublicCaseRecord } from '@/lib/types';

export interface SearchFilters {
  query?: string;
  category?: string;
  state?: string;
  status?: string;
  yearFrom?: number;
  yearTo?: number;
  person?: string;
  documentType?: string;
  issuer?: string;
}

export interface SearchHit {
  caseRecord: PublicCaseRecord;
  score: number;
  matchedFields: string[];
  matchContext: string;
  matchType: 'exact_id' | 'exact_term' | 'approximate';
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s#]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function trigramSet(input: string): Set<string> {
  const padded = `  ${input}  `;
  const set = new Set<string>();
  for (let i = 0; i <= padded.length - 3; i += 1) {
    set.add(padded.slice(i, i + 3));
  }
  return set;
}

function trigramSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  const setA = trigramSet(a);
  const setB = trigramSet(b);
  let intersect = 0;
  for (const g of setA) {
    if (setB.has(g)) intersect += 1;
  }
  const union = setA.size + setB.size - intersect;
  return union > 0 ? intersect / union : 0;
}

export function searchCases(cases: PublicCaseRecord[], filters: SearchFilters): SearchHit[] {
  const rawQuery = (filters.query ?? '').trim();
  const normalizedQuery = normalizeText(rawQuery.replace(/^#/, ''));
  const queryTokens = normalizedQuery.split(' ').filter((tok) => tok.length >= 2);

  const results: SearchHit[] = [];

  for (const c of cases) {
    if (filters.category && !c.categorySlugs.includes(filters.category)) continue;
    if (filters.state && !c.locations.some((l) => l.stateSlug === filters.state)) continue;
    if (filters.status && c.status !== filters.status) continue;
    if (filters.yearFrom && c.yearStarted < filters.yearFrom) continue;
    if (filters.yearTo && c.yearStarted > filters.yearTo) continue;
    if (filters.person) {
      const target = normalizeText(filters.person);
      const hasPerson = c.people.some((p) => normalizeText(p.fullName).includes(target) || p.personSlug === filters.person);
      if (!hasPerson) continue;
    }
    if (filters.documentType) {
      const target = normalizeText(filters.documentType);
      if (!c.documents.some((d) => normalizeText(d.documentType).includes(target))) continue;
    }
    if (filters.issuer) {
      const target = normalizeText(filters.issuer);
      if (!c.documents.some((d) => normalizeText(d.issuingAuthority).includes(target)) && !c.sources.some((s) => normalizeText(s.publisher).includes(target))) {
        continue;
      }
    }

    if (!normalizedQuery) {
      results.push({
        caseRecord: c,
        score: 1,
        matchedFields: [],
        matchContext: c.shortDescription.en,
        matchType: 'exact_term',
      });
      continue;
    }

    const idNorm = c.caseId.toLowerCase();
    if (idNorm === normalizedQuery || `#${idNorm}` === rawQuery.toLowerCase()) {
      results.push({
        caseRecord: c,
        score: 100,
        matchedFields: ['Case ID'],
        matchContext: `Exact permanent ID match: #${c.caseId}`,
        matchType: 'exact_id',
      });
      continue;
    }

    const corpusFields: Array<{ label: string; text: string; weight: number }> = [
      { label: 'Case ID', text: c.caseId, weight: 8 },
      { label: 'Title', text: `${c.title.en} ${c.title.hi ?? ''} ${c.alternateTitles.join(' ')}`, weight: 6 },
      { label: 'Official reference', text: c.officialReferences.map((r) => `${r.label} ${r.value}`).join(' '), weight: 5 },
      { label: 'Summary', text: `${c.shortDescription.en} ${c.shortDescription.hi ?? ''} ${c.overview.en}`, weight: 3 },
      { label: 'Location', text: c.locations.map((l) => `${l.name} ${l.nameHi ?? ''} ${l.stateName} ${l.districtName ?? ''}`).join(' '), weight: 4 },
      { label: 'People', text: c.people.map((p) => `${p.fullName} ${p.role}`).join(' '), weight: 4 },
      { label: 'Organisations', text: c.organisations.join(' '), weight: 3 },
      { label: 'Timeline', text: c.timeline.map((e) => `${e.displayDate} ${e.title.en} ${e.title.hi ?? ''} ${e.summary.en}`).join(' '), weight: 3 },
      { label: 'Sources & Documents', text: [...c.sources.map((s) => `${s.title} ${s.publisher}`), ...c.documents.map((d) => `${d.title} ${d.issuingAuthority}`)].join(' '), weight: 3 },
      { label: 'Year', text: String(c.yearStarted), weight: 4 },
    ];

    let totalScore = 0;
    let bestSnippet = c.shortDescription.en;
    const matchedFields: string[] = [];
    let isExact = false;

    for (const field of corpusFields) {
      const hay = normalizeText(field.text);
      if (!hay) continue;
      if (hay.includes(normalizedQuery)) {
        totalScore += field.weight * 4;
        matchedFields.push(field.label);
        bestSnippet = field.text.slice(0, 180);
        isExact = true;
        continue;
      }
      const tokenHits = queryTokens.filter((tok) => hay.includes(tok));
      if (tokenHits.length > 0) {
        totalScore += field.weight * (tokenHits.length / queryTokens.length) * 2.5;
        matchedFields.push(field.label);
        if (!isExact) bestSnippet = field.text.slice(0, 180);
        isExact = true;
        continue;
      }
      const words = hay.split(' ');
      const maxSim = words.reduce((best, w) => Math.max(best, trigramSimilarity(normalizedQuery, w)), 0);
      if (maxSim >= 0.42) {
        totalScore += field.weight * maxSim * 1.5;
        if (!matchedFields.includes(field.label)) {
          matchedFields.push(`${field.label} (approx.)`);
        }
      }
    }

    if (totalScore > 0) {
      results.push({
        caseRecord: c,
        score: Math.round(totalScore * 100) / 100,
        matchedFields: Array.from(new Set(matchedFields)).slice(0, 4),
        matchContext: bestSnippet,
        matchType: isExact ? 'exact_term' : 'approximate',
      });
    }
  }

  return results.sort((a, b) => b.score - a.score || b.caseRecord.yearStarted - a.caseRecord.yearStarted);
}
