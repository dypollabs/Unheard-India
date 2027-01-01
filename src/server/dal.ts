import { cache } from 'react';
import { desc, eq } from 'drizzle-orm';
import { getDb, isRelationMissingError, schema, shouldUseDemoFixtures } from '@/db';
import {
  DEFAULT_HEATMAP_FORMULA,
  DEMO_CASES,
  DEMO_CATEGORIES,
  DEMO_DOCUMENTS,
  DEMO_FAQS,
  DEMO_PEOPLE,
} from '@/db/fixtures';
import type {
  CaseStatus,
  CategoryRecord,
  ClaimClassification,
  DataSourceBanner,
  DatePrecision,
  DocumentRecord,
  FaqEntry,
  HeatmapFormula,
  PersonRecord,
  PublicCaseRecord,
  SensitivityLevel,
  SourceCredibility,
  SourceType,
} from '@/lib/types';
import { computeStateIndicators } from './heatmap';
import { searchCases, type SearchFilters, type SearchHit } from './search';
import { getIndiaStatesMeta } from './states';

let loggedMissingSchemaWarning = false;

function handleUnmigratedRead<T>(error: unknown, scope: string, fallback: T): T {
  if (isRelationMissingError(error)) {
    if (!loggedMissingSchemaWarning) {
      loggedMissingSchemaWarning = true;
      console.warn(
        `[dal] Database table missing (PostgreSQL 42P01) while reading ${scope}. Run "npm run db:migrate" against DATABASE_URL_DIRECT to initialize the schema.`,
      );
    }
    return fallback;
  }
  throw error;
}

function buildBanner(mode: DataSourceBanner['mode'], asOf: string): DataSourceBanner {
  if (mode === 'postgres') {
    return {
      mode,
      asOf,
      isDemoData: false,
      message: 'Connected to live PostgreSQL archive.',
    };
  }
  if (mode === 'demo_fixtures') {
    return {
      mode,
      asOf,
      isDemoData: true,
      message: 'Illustrative demo fixture mode. No live published case records are loaded yet.',
    };
  }
  return {
    mode,
    asOf,
    isDemoData: false,
    message: 'Archive awaiting database connection or published records.',
  };
}

function demoFallbackCases(): { mode: DataSourceBanner['mode']; cases: PublicCaseRecord[] } {
  if (shouldUseDemoFixtures()) {
    return { mode: 'demo_fixtures', cases: DEMO_CASES };
  }
  return { mode: 'empty_production', cases: [] };
}

/**
 * Loads strictly published public DTOs along with their true provenance mode
 * (cached per request so layout banner and page content always agree).
 */
const loadPublishedCasesState = cache(async (): Promise<{ mode: DataSourceBanner['mode']; cases: PublicCaseRecord[] }> => {
  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select()
        .from(schema.cases)
        .where(eq(schema.cases.workflowState, 'published'))
        .orderBy(desc(schema.cases.yearStarted), desc(schema.cases.lastUpdatedAt));

      if (rows.length > 0) {
      const [allCats, allLocs, allCaseLocs, allPeople, allCasePeople, allSources, allDocs, allMedia, allBranches, allEvents, allHistory, allVersions, allRels] =
        await Promise.all([
          db.select().from(schema.caseCategories),
          db.select().from(schema.locations),
          db.select().from(schema.caseLocations),
          db.select().from(schema.people),
          db.select().from(schema.casePeople),
          db.select().from(schema.sources),
          db.select().from(schema.documents),
          db.select().from(schema.mediaAssets),
          db.select().from(schema.timelineBranches),
          db.select().from(schema.timelineEvents),
          db.select().from(schema.caseStatusHistory),
          db.select().from(schema.caseVersions),
          db.select().from(schema.caseRelationships),
        ]);

      const locBySlug = new Map(allLocs.map((l) => [l.slug, l]));
      const personById = new Map(allPeople.map((p) => [p.id, p]));
      const mediaById = new Map(allMedia.map((m) => [m.id, m]));
      const caseTitleById = new Map(rows.map((r) => [r.caseId, r.titleEn]));

      const mapped: PublicCaseRecord[] = rows.map((r) => {
        const media = r.coverMediaId ? mediaById.get(r.coverMediaId) : undefined;
        const caseLocRows = allCaseLocs.filter((cl) => cl.caseId === r.caseId).sort((a, b) => a.routeOrder - b.routeOrder);
        const mappedLocations = caseLocRows
          .map((cl) => {
            const loc = locBySlug.get(cl.locationSlug);
            if (!loc || !loc.isPublic) return null;
            return {
              slug: loc.slug,
              name: loc.name,
              nameHi: loc.nameHi,
              kind: loc.kind as 'state' | 'ut' | 'district' | 'city' | 'site',
              stateSlug: loc.stateSlug,
              stateName: loc.stateName,
              districtSlug: loc.districtSlug,
              districtName: loc.districtName,
              latitude: loc.latitude,
              longitude: loc.longitude,
              routeOrder: cl.routeOrder,
              roleLabel: cl.roleLabel,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);

        const mappedPeople = allCasePeople
          .filter((cp) => cp.caseId === r.caseId)
          .map((cp) => {
            const p = personById.get(cp.personId);
            if (!p || !p.isPublic) return null;
            return { personSlug: p.slug, fullName: p.fullName, role: cp.role };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);

        const caseSources = allSources
          .filter((s) => s.caseId === r.caseId)
          .sort((a, b) => a.citationNumber - b.citationNumber)
          .map((s) => ({
            id: s.id,
            citationNumber: s.citationNumber,
            title: s.title,
            publisher: s.publisher,
            sourceType: s.sourceType as SourceType,
            credibility: s.credibility as SourceCredibility,
            publishedDate: s.publishedDate,
            url: s.url,
            accessNote: s.accessNote,
          }));

        const caseDocs = allDocs
          .filter((d) => d.isPublic && d.caseIds.includes(r.caseId))
          .map((d) => ({
            id: d.id,
            title: d.title,
            documentType: d.documentType,
            issuingAuthority: d.issuingAuthority,
            publishedDate: d.publishedDate,
            externalUrl: d.externalUrl,
            accessLimitation: d.accessLimitation,
            attribution: d.attribution,
            caseIds: d.caseIds,
            stateSlugs: d.stateSlugs,
            isDemoFixture: d.isDemoFixture,
          }));

        const events = allEvents
          .filter((e) => e.caseId === r.caseId)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((e) => ({
            id: e.id,
            caseId: e.caseId,
            branchKey: e.branchKey,
            parentEventId: e.parentEventId,
            sortOrder: e.sortOrder,
            eventDate: e.eventDate,
            endDate: e.endDate,
            datePrecision: e.datePrecision as DatePrecision,
            displayDate: e.displayDate,
            year: e.year,
            title: { en: e.titleEn, hi: e.titleHi },
            summary: { en: e.summaryEn, hi: e.summaryHi },
            details: { en: e.detailsEn, hi: e.detailsHi },
            eventType: e.eventType,
            claimType: e.claimType as ClaimClassification,
            locationSlug: e.locationSlug,
            locationLabel: e.locationLabel,
            peopleNames: e.peopleNames,
            organisations: e.organisations,
            sourceIds: e.sourceIds,
            documentIds: e.documentIds,
            mediaIds: e.mediaIds,
            statusRelevance: e.statusRelevance,
          }));

        const branches = allBranches
          .filter((b) => b.caseId === r.caseId)
          .map((b) => ({
            id: b.id,
            key: b.key,
            label: { en: b.labelEn, hi: b.labelHi },
            description: b.description,
            isMain: b.isMain,
            colorToken: b.colorToken as 'indigo' | 'saffron' | 'green' | 'unresolved',
            parentBranchKey: b.parentBranchKey,
            splitFromEventId: b.splitFromEventId,
            rejoinToEventId: b.rejoinToEventId,
          }));

        const orgSet = new Set<string>();
        for (const ev of events) {
          for (const org of ev.organisations) orgSet.add(org);
        }

        const firstEvent = events[0];
        const midEvent = events.length > 2 ? events[Math.floor(events.length / 2)] : events[1];

        return {
          caseId: r.caseId,
          slug: r.caseId,
          isDemoFixture: r.isDemoFixture,
          title: { en: r.titleEn, hi: r.titleHi },
          alternateTitles: r.alternateTitles,
          shortDescription: { en: r.shortDescriptionEn, hi: r.shortDescriptionHi },
          overview: { en: r.overviewEn, hi: r.overviewHi },
          status: r.status as CaseStatus,
          proceedingStatuses: r.proceedingStatuses.map((ps) => ({ label: ps.label, status: ps.status as CaseStatus })),
          sensitivity: r.sensitivity as SensitivityLevel,
          yearStarted: r.yearStarted,
          dateStarted: r.dateStarted,
          lastUpdatedAt: r.lastUpdatedAt.toISOString(),
          lastUpdateContext: { en: r.lastUpdateContextEn, hi: r.lastUpdateContextHi },
          featuredRank: r.featuredRank,
          coverImage: media
            ? {
                id: media.id,
                title: media.title,
                src: media.src,
                alt: media.alt,
                caption: media.caption,
                sourceUrl: media.sourceUrl,
                license: media.license,
                attribution: media.attribution,
                isIllustrative: media.isIllustrative,
                publicDisplayPermitted: media.publicDisplayPermitted,
                eventId: null,
              }
            : {
                id: 'placeholder',
                title: 'Editorial placeholder plate',
                src: '/images/hero-archival-india.webp',
                alt: 'Editorial archival courtyard illustration placeholder.',
                caption: 'Illustrative placeholder until a licensed photograph is supplied.',
                sourceUrl: null,
                license: 'Internal Project Asset (Illustrative)',
                attribution: 'Unheard India',
                isIllustrative: true,
                publicDisplayPermitted: true,
                eventId: null,
              },
          categorySlugs: allCats.filter((cc) => cc.caseId === r.caseId).map((cc) => cc.categorySlug),
          officialReferences: r.officialReferences,
          locations: mappedLocations,
          people: mappedPeople,
          organisations: Array.from(orgSet),
          keyFacts: r.keyFacts.map((kf) => ({
            label: kf.label,
            value: kf.value,
            claimType: kf.claimType as ClaimClassification,
            sourceRef: kf.sourceRef,
          })),
          milestones: {
            started: firstEvent ? `${firstEvent.displayDate} · ${firstEvent.title.en}` : `${r.yearStarted} · Record opened`,
            majorDevelopment: midEvent ? `${midEvent.displayDate} · ${midEvent.title.en}` : 'Chronology in progress',
            currentStatus: r.status.replaceAll('_', ' '),
          },
          branches,
          timeline: events,
          sources: caseSources,
          documents: caseDocs,
          mediaWall: media && media.publicDisplayPermitted
            ? [
                {
                  id: media.id,
                  title: media.title,
                  src: media.src,
                  alt: media.alt,
                  caption: media.caption,
                  sourceUrl: media.sourceUrl,
                  license: media.license,
                  attribution: media.attribution,
                  isIllustrative: media.isIllustrative,
                  publicDisplayPermitted: media.publicDisplayPermitted,
                  eventId: firstEvent?.id ?? null,
                },
              ]
            : [],
          statusHistory: allHistory
            .filter((h) => h.caseId === r.caseId)
            .map((h) => ({
              id: h.id,
              status: h.status as CaseStatus,
              effectiveDate: h.effectiveDate,
              explanation: h.explanation,
              sourceRef: h.sourceRef,
              eventId: h.eventId,
            })),
          changeLog: allVersions
            .filter((v) => v.caseId === r.caseId && v.isPublicChangeLog)
            .map((v) => ({
              id: v.id,
              version: v.version,
              changedAt: v.changedAt.toISOString(),
              summary: v.summary,
              reason: v.reason,
              sourceRef: v.sourceRef,
            })),
          relatedCases: allRels
            .filter((rel) => rel.sourceCaseId === r.caseId)
            .map((rel) => ({
              targetCaseId: rel.targetCaseId,
              targetTitle: caseTitleById.get(rel.targetCaseId) ?? rel.targetCaseId,
              basis: rel.basis as PublicCaseRecord['relatedCases'][number]['basis'],
              explanation: rel.explanation,
            })),
          credits: r.credits.map((cr) => ({
            role: cr.role as 'Researcher' | 'Editor' | 'Reviewer',
            label: cr.label,
          })),
          qrPayload: r.qrPayload,
          qrIssuedAt: r.qrIssuedAt.toISOString(),
          limitationsNote: { en: r.limitationsEn, hi: r.limitationsHi },
        };
      });
      return { mode: 'postgres', cases: mapped };
      }
      return demoFallbackCases();
    } catch (error) {
      return handleUnmigratedRead(error, 'cases', demoFallbackCases());
    }
  }

  return demoFallbackCases();
});

export async function getDataSourceBanner(): Promise<DataSourceBanner> {
  const state = await loadPublishedCasesState();
  const asOf = state.mode === 'demo_fixtures' ? '2026-11-18T10:30:00Z' : new Date().toISOString();
  return buildBanner(state.mode, asOf);
}

/**
 * Returns strictly published public DTOs. Drafts, private notes, sensitivity rationales,
 * internal priority scores, and submission records are never exposed here.
 */
export async function listPublishedCases(): Promise<PublicCaseRecord[]> {
  const state = await loadPublishedCasesState();
  return state.cases;
}

export async function getPublishedCaseById(rawId: string): Promise<PublicCaseRecord | null> {
  const normalized = rawId.trim().replace(/^#/, '').toUpperCase();
  const cases = await listPublishedCases();
  return cases.find((c) => c.caseId === normalized) ?? null;
}

export async function listCategories(): Promise<CategoryRecord[]> {
  const state = await loadPublishedCasesState();
  const cases = state.cases;
  const fallback =
    state.mode === 'demo_fixtures'
      ? DEMO_CATEGORIES.map((cat) => ({
          ...cat,
          caseCount: cases.filter((c) => c.categorySlugs.includes(cat.slug)).length,
        }))
      : [];
  const db = getDb();
  if (db) {
    try {
      const rows = await db.select().from(schema.categories).where(eq(schema.categories.isActive, true));
      if (rows.length > 0) {
        return rows
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((r) => ({
            slug: r.slug,
            name: { en: r.nameEn, hi: r.nameHi },
            description: { en: r.descriptionEn, hi: r.descriptionHi },
            imagePath: r.imagePath,
            accentToken: (r.accentToken as 'saffron' | 'green' | 'indigo') || 'saffron',
            caseCount: cases.filter((c) => c.categorySlugs.includes(r.slug)).length,
          }));
      }
      return fallback;
    } catch (error) {
      return handleUnmigratedRead(error, 'categories', fallback);
    }
  }
  return fallback;
}

export async function listPeople(): Promise<PersonRecord[]> {
  const state = await loadPublishedCasesState();
  const fallback = state.mode === 'demo_fixtures' ? DEMO_PEOPLE : [];
  const db = getDb();
  if (db) {
    try {
      const [rows, cpRows] = await Promise.all([
        db.select().from(schema.people).where(eq(schema.people.isPublic, true)),
        db.select().from(schema.casePeople),
      ]);
      if (rows.length > 0) {
        return rows.map((p) => ({
          id: p.id,
          slug: p.slug,
          fullName: p.fullName,
          documentedRole: p.documentedRole,
          biography: { en: p.biographyEn, hi: p.biographyHi },
          biographySources: p.biographySources,
          caseIds: cpRows.filter((cp) => cp.personId === p.id).map((cp) => cp.caseId),
          relatedEventIds: [],
          isDemoFixture: p.isDemoFixture,
        }));
      }
      return fallback;
    } catch (error) {
      return handleUnmigratedRead(error, 'people', fallback);
    }
  }
  return fallback;
}

export async function getPersonBySlug(slug: string): Promise<PersonRecord | null> {
  const all = await listPeople();
  return all.find((p) => p.slug === slug || p.id === slug) ?? null;
}

export async function listDocuments(): Promise<DocumentRecord[]> {
  const state = await loadPublishedCasesState();
  const fallback = state.mode === 'demo_fixtures' ? DEMO_DOCUMENTS : [];
  const db = getDb();
  if (db) {
    try {
      const rows = await db.select().from(schema.documents).where(eq(schema.documents.isPublic, true));
      if (rows.length > 0) {
        return rows.map((d) => ({
          id: d.id,
          title: d.title,
          documentType: d.documentType,
          issuingAuthority: d.issuingAuthority,
          publishedDate: d.publishedDate,
          externalUrl: d.externalUrl,
          accessLimitation: d.accessLimitation,
          attribution: d.attribution,
          caseIds: d.caseIds,
          stateSlugs: d.stateSlugs,
          isDemoFixture: d.isDemoFixture,
        }));
      }
      return fallback;
    } catch (error) {
      return handleUnmigratedRead(error, 'documents', fallback);
    }
  }
  return fallback;
}

export async function listFaqs(): Promise<FaqEntry[]> {
  const state = await loadPublishedCasesState();
  const fallback = state.mode === 'demo_fixtures' ? DEMO_FAQS : [];
  const db = getDb();
  if (db) {
    try {
      const rows = await db.select().from(schema.faqItems);
      if (rows.length > 0) {
        return rows
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((f) => ({
            id: f.id,
            topic: f.topic as FaqEntry['topic'],
            question: { en: f.questionEn, hi: f.questionHi },
            answer: { en: f.answerEn, hi: f.answerHi },
          }));
      }
      return fallback;
    } catch (error) {
      return handleUnmigratedRead(error, 'faq_items', fallback);
    }
  }
  return fallback;
}

export async function getActiveHeatmapFormula(): Promise<HeatmapFormula> {
  const db = getDb();
  if (db) {
    try {
      const rows = await db.select().from(schema.heatmapFormulas).where(eq(schema.heatmapFormulas.isActive, true)).limit(1);
      const f = rows[0];
      if (f) {
        return {
          version: f.version,
          effectiveDate: f.effectiveDate,
          weights: {
            sensitivity: f.weightSensitivity,
            pendingCases: f.weightPendingCases,
            elapsedTime: f.weightElapsedTime,
          },
          notes: f.notes,
        };
      }
    } catch (error) {
      return handleUnmigratedRead(error, 'heatmap_formulas', DEFAULT_HEATMAP_FORMULA);
    }
  }
  return DEFAULT_HEATMAP_FORMULA;
}

export async function getStateHeatmapData(dateRange?: { startYear?: number; endYear?: number }) {
  const [states, cases, formula] = await Promise.all([
    getIndiaStatesMeta(),
    listPublishedCases(),
    getActiveHeatmapFormula(),
  ]);
  const indicators = computeStateIndicators(states, cases, formula, dateRange);
  return { indicators, formula, totalCases: cases.length };
}

export async function searchPublishedArchive(filters: SearchFilters): Promise<SearchHit[]> {
  const cases = await listPublishedCases();
  return searchCases(cases, filters);
}

export async function getPublicStatistics() {
  const [cases, categories, people, docs, banner] = await Promise.all([
    listPublishedCases(),
    listCategories(),
    listPeople(),
    listDocuments(),
    getDataSourceBanner(),
  ]);

  const byStatus = cases.reduce<Record<string, number>>((acc, c) => {
    acc[c.status] = (acc[c.status] ?? 0) + 1;
    return acc;
  }, {});
  const byYear = cases.reduce<Record<number, number>>((acc, c) => {
    acc[c.yearStarted] = (acc[c.yearStarted] ?? 0) + 1;
    return acc;
  }, {});
  const statesCovered = new Set<string>();
  for (const c of cases) {
    for (const loc of c.locations) {
      statesCovered.add(loc.stateSlug);
    }
  }

  return {
    totalCases: cases.length,
    totalCategories: categories.length,
    totalPeople: people.length,
    totalDocuments: docs.length,
    statesCoveredCount: statesCovered.size,
    byStatus,
    byYear,
    asOf: banner.asOf,
    isDemoData: banner.isDemoData,
    mode: banner.mode,
  };
}
