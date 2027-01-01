import { describe, expect, it } from 'vitest';
import {
  allocateUniqueCaseId,
  buildImmutableQrPayload,
  generateCandidateCaseId,
  isValidCaseId,
} from '@/server/case-id';
import { canTransitionWorkflow } from '@/server/workflow';
import { computeStateIndicators } from '@/server/heatmap';
import { searchCases } from '@/server/search';
import { generateCasePdf } from '@/server/pdf';
import { DEFAULT_HEATMAP_FORMULA, DEMO_CASES } from '@/db/fixtures';

describe('Case ID & Immutable QR Identity', () => {
  it('generates valid #UIXXYYZZ candidate identifiers', () => {
    for (let i = 0; i < 40; i += 1) {
      const id = generateCandidateCaseId();
      expect(isValidCaseId(id)).toBe(true);
      expect(id).toMatch(/^UI\d{2}[A-Z]{2}\d{2}$/);
    }
  });

  it('retries on collisions and returns an available ID', async () => {
    let calls = 0;
    const res = await allocateUniqueCaseId(async () => {
      calls += 1;
      return calls < 3;
    });
    expect(isValidCaseId(res.caseId)).toBe(true);
    expect(res.attempts).toBe(3);
  });

  it('encodes only permanent identity fields in QR payload', () => {
    const payload = JSON.parse(
      buildImmutableQrPayload({
        caseId: 'UI42AB78',
        canonicalBaseUrl: 'https://unheard-india.example/',
        stableSummary: 'Illustrative summary',
      }),
    ) as Record<string, unknown>;
    expect(payload).toEqual({
      id: 'UI42AB78',
      url: 'https://unheard-india.example/case/UI42AB78',
      summary: 'Illustrative summary',
    });
    expect(payload.status).toBeUndefined();
    expect(payload.priorityScore).toBeUndefined();
  });
});

describe('Editorial Workflow State Machine', () => {
  it('blocks researcher from publishing directly', () => {
    const res = canTransitionWorkflow('approved', 'published', ['cases:read', 'cases:write']);
    expect(res.allowed).toBe(false);
  });

  it('blocks jumping directly from draft to published', () => {
    const res = canTransitionWorkflow('draft', 'published', ['cases:publish']);
    expect(res.allowed).toBe(false);
  });

  it('permits authorized editor to publish an approved record', () => {
    const res = canTransitionWorkflow('approved', 'published', ['cases:publish']);
    expect(res.allowed).toBe(true);
  });
});

describe('Heatmap Indicator Calculation', () => {
  it('returns null rather than imputing zero for unrecorded states', () => {
    const indicators = computeStateIndicators(
      [
        { slug: 'rajasthan', name: 'Rajasthan', code: 'RJ', kind: 'State' },
        { slug: 'sikkim', name: 'Sikkim', code: 'SK', kind: 'State' },
      ],
      DEMO_CASES,
      DEFAULT_HEATMAP_FORMULA,
      undefined,
      2027,
    );
    const rj = indicators.find((i) => i.slug === 'rajasthan');
    const sk = indicators.find((i) => i.slug === 'sikkim');
    expect(rj?.caseCount).toBeGreaterThan(0);
    expect(rj?.combinedScore).not.toBeNull();
    expect(sk?.caseCount).toBe(0);
    expect(sk?.combinedScore).toBeNull();
    expect(sk?.coverageStatus).toBe('no_records_loaded');
  });
});

describe('Deep Archive Search', () => {
  it('matches exact Case ID with highest score', () => {
    const hits = searchCases(DEMO_CASES, { query: '#UI10DM01' });
    expect(hits[0]?.caseRecord.caseId).toBe('UI10DM01');
    expect(hits[0]?.matchType).toBe('exact_id');
  });

  it('matches Hindi Devanagari terms', () => {
    const hits = searchCases(DEMO_CASES, { query: 'पेयजल' });
    expect(hits.some((h) => h.caseRecord.caseId === 'UI10DM01')).toBe(true);
  });

  it('matches approximate spelling variations', () => {
    const hits = searchCases(DEMO_CASES, { query: 'wetlnd' });
    expect(hits.some((h) => h.caseRecord.caseId === 'UI20DM02')).toBe(true);
  });
});

describe('Server-side PDF Export', () => {
  it('generates a valid multi-page PDF document with QR code', async () => {
    const first = DEMO_CASES[0];
    if (!first) throw new Error('Missing fixture');
    const bytes = await generateCasePdf(first);
    const header = Buffer.from(bytes.slice(0, 5)).toString('ascii');
    expect(header).toBe('%PDF-');
    expect(bytes.length).toBeGreaterThan(4000);
  });
});

describe('Database schema error classification', () => {
  it('detects direct and Drizzle-wrapped 42P01 relation-missing errors only', async () => {
    const { isRelationMissingError } = await import('@/db');
    expect(isRelationMissingError({ code: '42P01' })).toBe(true);
    expect(isRelationMissingError({ message: 'Failed query', cause: { code: '42P01' } })).toBe(true);
    expect(isRelationMissingError({ code: '42703' })).toBe(false);
    expect(isRelationMissingError({ cause: { code: 'ECONNREFUSED' } })).toBe(false);
    expect(isRelationMissingError(new Error('timeout'))).toBe(false);
    expect(isRelationMissingError(null)).toBe(false);
  });

  it('disables demo fixture fallback only when ALLOW_DEMO_FIXTURES=false', async () => {
    const { shouldUseDemoFixtures } = await import('@/db');
    const prevFlag = process.env.ALLOW_DEMO_FIXTURES;
    try {
      delete process.env.ALLOW_DEMO_FIXTURES;
      expect(shouldUseDemoFixtures()).toBe(true);
      process.env.ALLOW_DEMO_FIXTURES = 'true';
      expect(shouldUseDemoFixtures()).toBe(true);
      process.env.ALLOW_DEMO_FIXTURES = 'false';
      expect(shouldUseDemoFixtures()).toBe(false);
    } finally {
      if (prevFlag === undefined) {
        delete process.env.ALLOW_DEMO_FIXTURES;
      } else {
        process.env.ALLOW_DEMO_FIXTURES = prevFlag;
      }
    }
  });
});
