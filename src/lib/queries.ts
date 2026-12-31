/**
 * Public read layer.
 *
 * Every function here reads only published content. Drafts, submissions,
 * audit data and internal priority scores never leave this module: the card and
 * detail shapes simply do not contain those columns, so a UI mistake cannot
 * leak them.
 *
 * Aggregate queries (archive, heatmap, insights) are hand-written SQL because
 * they use lateral joins and window functions for counts; all inputs are
 * parameterised.
 */
import { and, eq, sql } from "drizzle-orm";
import type { SqlRunner } from "@/db/client";
import { getDatabase, getRunner } from "@/db/client";
import { cases, caseStatuses } from "@/db/schema";

export interface CaseCard {
  id: string;
  permanentId: string;
  titleEn: string;
  titleHi: string | null;
  summaryEn: string;
  summaryHi: string | null;
  translationStatus: string;
  sensitivity: "low" | "medium" | "high";
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  coverImageCredit: string | null;
  coverIsIllustrative: boolean;
  startedOn: string | null;
  lastEventOn: string | null;
  lastEditorialUpdate: string | null;
  isDemo: boolean;
  category: { slug: string; nameEn: string; nameHi: string | null; accent: string } | null;
  status: { slug: string; nameEn: string; nameHi: string | null; kind: string } | null;
  cityNames: string[];
  stateCodes: string[];
  milestones: {
    started: { title: string; date: string | null } | null;
    major: { title: string; date: string | null } | null;
  };
}

const CARD_SQL = `
  select c.id, c.permanent_id, c.title_en, c.title_hi, c.summary_en, c.summary_hi,
         c.translation_status, c.sensitivity, c.cover_image_url, c.cover_image_alt,
         c.cover_image_credit, c.cover_is_illustrative, c.started_on, c.last_event_on,
         c.last_editorial_update, c.is_demo,
         cat.slug as category_slug, cat.name_en as category_name, cat.name_hi as category_name_hi,
         coalesce(cat.accent, 'saffron') as category_accent,
         st.slug as status_slug, st.name_en as status_name, st.name_hi as status_name_hi, st.kind as status_kind,
         (select array_agg(distinct l.name_en) filter (where l.kind <> 'state')
            from case_locations cl join locations l on l.id = cl.location_id where cl.case_id = c.id) as city_names,
         (select array_agg(distinct l.state_code)
            from case_locations cl join locations l on l.id = cl.location_id where cl.case_id = c.id and l.state_code is not null) as state_codes,
         first_ev.title_en as first_event_title, first_ev.event_date::text as first_event_date,
         major_ev.title_en as major_event_title, major_ev.event_date::text as major_event_date
    from cases c
    left join categories cat on cat.id = c.category_id
    left join case_statuses st on st.id = c.status_id
    left join lateral (
      select e.title_en, e.event_date from timeline_events e
       where e.case_id = c.id and e.is_public
       order by e.event_date asc nulls last, e.sort_order asc limit 1
    ) first_ev on true
    left join lateral (
      select e.title_en, e.event_date from timeline_events e
       where e.case_id = c.id and e.is_public
         and e.event_type in ('finding','order','judgment','hearing','closure','sanction','contract','medical','filing','legal')
       order by e.event_date desc nulls last, e.sort_order desc limit 1
    ) major_ev on true
`;

type CardRow = {
  id: string;
  permanent_id: string;
  title_en: string;
  title_hi: string | null;
  summary_en: string;
  summary_hi: string | null;
  translation_status: string;
  sensitivity: "low" | "medium" | "high";
  cover_image_url: string | null;
  cover_image_alt: string | null;
  cover_image_credit: string | null;
  cover_is_illustrative: boolean;
  started_on: string | null;
  last_event_on: string | null;
  last_editorial_update: Date | string | null;
  is_demo: boolean;
  category_slug: string | null;
  category_name: string | null;
  category_name_hi: string | null;
  category_accent: string;
  status_slug: string | null;
  status_name: string | null;
  status_name_hi: string | null;
  status_kind: string | null;
  city_names: string[] | null;
  state_codes: string[] | null;
  first_event_title: string | null;
  first_event_date: string | null;
  major_event_title: string | null;
  major_event_date: string | null;
};

function toIso(value: Date | string | null): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.toISOString();
}

function mapCard(row: CardRow): CaseCard {
  return {
    id: row.id,
    permanentId: row.permanent_id,
    titleEn: row.title_en,
    titleHi: row.title_hi,
    summaryEn: row.summary_en,
    summaryHi: row.summary_hi,
    translationStatus: row.translation_status,
    sensitivity: row.sensitivity,
    coverImageUrl: row.cover_image_url,
    coverImageAlt: row.cover_image_alt,
    coverImageCredit: row.cover_image_credit,
    coverIsIllustrative: row.cover_is_illustrative,
    startedOn: row.started_on,
    lastEventOn: row.last_event_on,
    lastEditorialUpdate: toIso(row.last_editorial_update),
    isDemo: row.is_demo,
    category: row.category_slug
      ? { slug: row.category_slug, nameEn: row.category_name ?? row.category_slug, nameHi: row.category_name_hi, accent: row.category_accent }
      : null,
    status: row.status_slug
      ? { slug: row.status_slug, nameEn: row.status_name ?? row.status_slug, nameHi: row.status_name_hi, kind: row.status_kind ?? "other" }
      : null,
    cityNames: row.city_names ?? [],
    stateCodes: row.state_codes ?? [],
    milestones: {
      started: row.first_event_title ? { title: row.first_event_title, date: row.first_event_date } : null,
      major: row.major_event_title ? { title: row.major_event_title, date: row.major_event_date } : null,
    },
  };
}

const PUBLISHED = "c.workflow_state = 'published'";

export interface ArchiveFilters {
  category?: string;
  state?: string;
  status?: string;
  year?: number;
  q?: string;
  page?: number;
  perPage?: number;
}

export async function getCaseCards(filters: ArchiveFilters = {}): Promise<{ items: CaseCard[]; total: number; page: number; perPage: number }> {
  const runner = await getRunner();
  const perPage = Math.min(Math.max(filters.perPage ?? 12, 1), 48);
  const page = Math.max(filters.page ?? 1, 1);
  const params: unknown[] = [];
  const where: string[] = [PUBLISHED];

  if (filters.category) {
    params.push(filters.category);
    where.push(`cat.slug = $${params.length}`);
  }
  if (filters.state) {
    params.push(filters.state);
    where.push(`exists (select 1 from case_locations cl join locations l on l.id = cl.location_id
                          where cl.case_id = c.id and l.state_code = $${params.length})`);
  }
  if (filters.status) {
    params.push(filters.status);
    where.push(`st.slug = $${params.length}`);
  }
  if (filters.year) {
    params.push(filters.year);
    where.push(`(extract(year from c.started_on) = $${params.length} or extract(year from c.last_event_on) = $${params.length})`);
  }
  if (filters.q) {
    params.push(`%${filters.q.replace(/[%_]/g, " ")}%`);
    where.push(`(c.title_en ilike $${params.length} or c.summary_en ilike $${params.length} or c.permanent_id ilike $${params.length})`);
  }

  const countSql = `select count(*)::int as total from cases c
    left join categories cat on cat.id = c.category_id
    left join case_statuses st on st.id = c.status_id
    where ${where.join(" and ")}`;
  const total = (await runner.query<{ total: number }>(countSql, params)).rows[0]?.total ?? 0;

  params.push(perPage, (page - 1) * perPage);
  const { rows } = await runner.query<CardRow>(
    `${CARD_SQL} where ${where.join(" and ")}
      order by coalesce(c.last_event_on, c.started_on::date) desc nulls last, c.permanent_id asc
      limit $${params.length - 1} offset $${params.length}`,
    params,
  );
  return { items: rows.map(mapCard), total, page, perPage };
}

/** Cards that have a genuine, public editorial update. */
export async function getRecentlyUpdated(limit = 3): Promise<CaseCard[]> {
  const runner = await getRunner();
  const { rows } = await runner.query<CardRow>(
    `${CARD_SQL}
      where ${PUBLISHED} and c.last_editorial_update is not null
      order by c.last_editorial_update desc
      limit $1`,
    [limit],
  );
  return rows.map(mapCard);
}

export async function getFeaturedCases(): Promise<{ hero: CaseCard[]; hasFallback: boolean }> {
  const runner = await getRunner();
  const { rows } = await runner.query<CardRow>(
    `${CARD_SQL}
      join featured_items f on f.case_id = c.id and f.is_active and f.slot = 'hero'
      where ${PUBLISHED}
      order by f.sort_order asc
      limit 6`,
  );
  if (rows.length > 0) return { hero: rows.map(mapCard), hasFallback: false };
  // No editorial feature selection: fall back to the three most recent records
  // rather than hard-coding anything.
  const fallback = await getCaseCards({ perPage: 3 });
  return { hero: fallback.items, hasFallback: true };
}

export interface CategoryWithCount {
  slug: string;
  nameEn: string;
  nameHi: string | null;
  descriptionEn: string | null;
  illustration: string;
  accent: string;
  caseCount: number;
}

export async function getCategoriesWithCounts(): Promise<CategoryWithCount[]> {
  const runner = await getRunner();
  const { rows } = await runner.query<{
    slug: string; name_en: string; name_hi: string | null; description_en: string | null;
    illustration: string; accent: string; case_count: number;
  }>(
    `select cat.slug, cat.name_en, cat.name_hi, cat.description_en, cat.illustration, cat.accent,
            count(c.id) filter (where c.workflow_state = 'published')::int as case_count
       from categories cat
       left join cases c on c.category_id = cat.id
      where cat.is_active
      group by cat.id
      order by cat.sort_order asc, cat.name_en asc`,
  );
  return rows.map((r) => ({
    slug: r.slug,
    nameEn: r.name_en,
    nameHi: r.name_hi,
    descriptionEn: r.description_en,
    illustration: r.illustration,
    accent: r.accent,
    caseCount: r.case_count,
  }));
}

export async function getStatusesWithCounts() {
  const runner = await getRunner();
  const { rows } = await runner.query<{
    slug: string; name_en: string; name_hi: string | null; definition_en: string; kind: string; case_count: number;
  }>(
    `select s.slug, s.name_en, s.name_hi, s.definition_en, s.kind,
            count(c.id) filter (where c.workflow_state = 'published')::int as case_count
       from case_statuses s
       left join cases c on c.status_id = s.id
      where s.is_active
      group by s.id
      order by s.sort_order asc`,
  );
  return rows.map((r) => ({
    slug: r.slug, nameEn: r.name_en, nameHi: r.name_hi, definitionEn: r.definition_en,
    kind: r.kind, caseCount: r.case_count,
  }));
}

export interface StateFacts {
  stateCode: string;
  slug: string;
  nameEn: string;
  nameHi: string;
  isUnionTerritory: boolean;
  caseCount: number;
  pendingCount: number;
  highSensitivityCount: number;
  meanElapsedDays: number | null;
  sensitivityScore: number | null;
  pendingScore: number | null;
  elapsedScore: number | null;
  combinedScore: number | null;
  coverage: "sufficient" | "insufficient" | "none";
}

/**
 * State-level indicators for the map.
 *
 * Definitions (also published in /methodology):
 *  - A case counts in a window when it started on or before the window end and
 *    has a documented event on or after the window start (or no later event
 *    recorded at all).
 *  - "Pending" = status kind belongs to ongoing | unresolved | under_review.
 *  - "Elapsed" = mean days between the last documented event and today, over
 *    pending cases only.
 *  - Sensitivity = mean of high=3 / medium=2 / low=1 over cases in the window.
 *  - Each indicator is min-max normalised across states with >= 3 cases; the
 *    combined layer is the unweighted mean of the three. States below the
 *    threshold are shown as "insufficient coverage" and are never imputed.
 *  - The map describes the archive's holdings, not the state itself.
 */
export async function getStateFacts(start?: string, end?: string): Promise<StateFacts[]> {
  const runner = await getRunner();
  const params: unknown[] = [];
  let windowClause = "";
  if (start && end) {
    params.push(start, end);
    windowClause = `and (c.started_on is null or c.started_on <= $2::date)
                    and (c.last_event_on is null or c.last_event_on >= $1::date)`;
  }
  const { rows } = await runner.query<{
    state_code: string; name_en: string; case_count: number; pending_count: number;
    high_count: number; mean_elapsed: number | null; sensitivity_score: number | null;
  }>(
    `with per_state as (
       select l.state_code,
              count(distinct c.id)::int as case_count,
              count(distinct c.id) filter (where s.kind in ('ongoing','unresolved','under_review'))::int as pending_count,
              count(distinct c.id) filter (where c.sensitivity = 'high')::int as high_count,
              avg(case when s.kind in ('ongoing','unresolved','under_review')
                       then greatest(0, current_date - coalesce(c.last_event_on, c.started_on, c.published_at::date)) end)::float as mean_elapsed,
              avg(case c.sensitivity when 'high' then 3 when 'medium' then 2 else 1 end)::float as sensitivity_score
         from cases c
         join case_statuses s on s.id = c.status_id
         join case_locations cl on cl.case_id = c.id
         join locations l on l.id = cl.location_id
        where c.workflow_state = 'published' and l.state_code is not null ${windowClause}
        group by l.state_code
     )
     select * from per_state`,
    params,
  );

  const byCode = new Map(rows.map((r) => [r.state_code, r]));
  const { indiaStates } = await import("@/lib/india");

  const eligible = rows.filter((r) => r.case_count >= 3);
  const norm = (value: number, values: number[]) => {
    if (!values.length) return null;
    const min = Math.min(...values);
    const max = Math.max(...values);
    if (max === min) return 0.5;
    return (value - min) / (max - min);
  };
  const pendingValues = eligible.map((r) => r.pending_count);
  const elapsedValues = eligible.map((r) => r.mean_elapsed ?? 0);
  const sensitivityValues = eligible.map((r) => r.sensitivity_score ?? 0);

  return indiaStates
    .map((state): StateFacts => {
      const row = byCode.get(state.code);
      const sufficient = Boolean(row && row.case_count >= 3);
      const pendingScore = sufficient ? norm(row!.pending_count, pendingValues) : null;
      const elapsedScore = sufficient ? norm(row!.mean_elapsed ?? 0, elapsedValues) : null;
      const sensitivityScore = sufficient ? norm(row!.sensitivity_score ?? 0, sensitivityValues) : null;
      const combined =
        pendingScore !== null && elapsedScore !== null && sensitivityScore !== null
          ? (pendingScore + elapsedScore + sensitivityScore) / 3
          : null;
      return {
        stateCode: state.code,
        slug: state.slug,
        nameEn: state.nameEn,
        nameHi: state.nameHi,
        isUnionTerritory: state.isUnionTerritory,
        caseCount: row?.case_count ?? 0,
        pendingCount: row?.pending_count ?? 0,
        highSensitivityCount: row?.high_count ?? 0,
        meanElapsedDays: row?.mean_elapsed != null ? Math.round(row.mean_elapsed) : null,
        sensitivityScore,
        pendingScore,
        elapsedScore,
        combinedScore: combined,
        coverage: !row || row.case_count === 0 ? "none" : sufficient ? "sufficient" : "insufficient",
      };
    })
    .sort((a, b) => b.caseCount - a.caseCount || a.nameEn.localeCompare(b.nameEn));
}

export interface ArchiveStats {
  publishedCases: number;
  timelineEvents: number;
  sources: number;
  documents: number;
  people: number;
  statesCovered: number;
  pendingCases: number;
  concludedCases: number;
  yearsCovered: number;
  firstYear: number | null;
  lastYear: number | null;
}

export async function getArchiveStats(): Promise<ArchiveStats> {
  const runner = await getRunner();
  const { rows } = await runner.query<Record<string, string | null>>(
    `select
       (select count(*) from cases where workflow_state = 'published')::text as published_cases,
       (select count(*) from timeline_events e join cases c on c.id = e.case_id where c.workflow_state = 'published' and e.is_public)::text as timeline_events,
       (select count(*) from sources s join cases c on c.id = s.case_id where c.workflow_state = 'published')::text as sources,
       (select count(*) from documents d where d.is_public)::text as documents,
       (select count(*) from people p where p.is_published)::text as people_count,
       (select count(distinct l.state_code) from case_locations cl join locations l on l.id = cl.location_id
          join cases c on c.id = cl.case_id where c.workflow_state = 'published' and l.state_code is not null)::text as states_covered,
       (select count(*) from cases c join case_statuses s on s.id = c.status_id
          where c.workflow_state = 'published' and s.kind in ('ongoing','unresolved','under_review'))::text as pending,
       (select count(*) from cases c join case_statuses s on s.id = c.status_id
          where c.workflow_state = 'published' and s.kind = 'concluded')::text as concluded,
       (select count(distinct extract(year from started_on)) from cases where workflow_state = 'published' and started_on is not null)::text as years_covered,
       (select min(extract(year from started_on))::int::text from cases where workflow_state = 'published') as first_year,
       (select max(extract(year from coalesce(last_event_on, started_on)))::int::text from cases where workflow_state = 'published') as last_year
    `,
  );
  const r = rows[0] ?? {};
  const num = (key: string) => Number(r[key] ?? 0);
  return {
    publishedCases: num("published_cases"),
    timelineEvents: num("timeline_events"),
    sources: num("sources"),
    documents: num("documents"),
    people: num("people_count"),
    statesCovered: num("states_covered"),
    pendingCases: num("pending"),
    concludedCases: num("concluded"),
    yearsCovered: num("years_covered"),
    firstYear: r.first_year ? Number(r.first_year) : null,
    lastYear: r.last_year ? Number(r.last_year) : null,
  };
}

/* ------------------------------------------------------------ case detail */

export interface CaseDetail {
  id: string;
  permanentId: string;
  titleEn: string;
  titleHi: string | null;
  summaryEn: string;
  summaryHi: string | null;
  bodyEn: string | null;
  bodyHi: string | null;
  translationStatus: string;
  sensitivity: "low" | "medium" | "high";
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  coverImageCredit: string | null;
  coverIsIllustrative: boolean;
  startedOn: string | null;
  lastEventOn: string | null;
  lastEditorialUpdate: string | null;
  publishedAt: string | null;
  isDemo: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  version: number;
  category: { slug: string; nameEn: string; nameHi: string | null } | null;
  status: { slug: string; nameEn: string; nameHi: string | null; kind: string; definitionEn: string } | null;
  identity: { payload: unknown; payloadHash: string; issuedAt: string; canonicalUrlPath: string } | null;
  locations: { id: string; name: string; nameHi: string | null; kind: string; stateCode: string | null; role: string | null; slug: string; parentName?: string | null }[];
  people: { id: string; slug: string; name: string; role: string; claimStatus: string }[];
  organisations: { id: string; name: string; kind: string; role: string }[];
  branches: { id: string; label: string; kind: string; description: string | null }[];
  events: CaseEvent[];
  sources: {
    id: string; number: number; title: string; sourceType: string; credibility: string;
    publisher: string | null; url: string | null; publishedOn: string | null; accessedOn: string | null; note: string | null;
    citedBy: string[];
  }[];
  documents: { id: string; title: string; docType: string; issuingAuthority: string | null; publisher: string | null; externalUrl: string; documentDate: string | null; linkStatus: string }[];
  media: { id: string; url: string; kind: string; alt: string; caption: string | null; credit: string | null; rightsNote: string | null; eventId: string | null; isIllustrative: boolean }[];
  statusHistory: { statusName: string; statusKind: string; changedAt: string; explanation: string }[];
  changeLog: { changedAt: string; kind: string; summary: string; correctionNote: string | null }[];
  credits: { displayName: string; role: string }[];
  related: { permanentId: string; title: string; kind: string; reason: string | null; sensitivity: string }[];
}

export interface CaseEvent {
  id: string;
  branchId: string | null;
  branchLabel: string | null;
  eventDate: string | null;
  dateEnd: string | null;
  datePrecision: string;
  dateLabel: string | null;
  title: string;
  description: string;
  eventType: string;
  confidence: string;
  citations: { number: number; sourceId: string; title: string; url: string | null; credibility: string }[];
  people: { name: string; role: string | null }[];
  locations: { name: string; stateCode: string | null }[];
  media: { url: string; alt: string; caption: string | null; isIllustrative: boolean; credit: string | null }[];
}

export async function getCaseDetail(rawId: string): Promise<CaseDetail | null> {
  const runner = await getRunner();
  const permanentId = `#${rawId.replace(/^#/, "").toUpperCase()}`;
  const { rows } = await runner.query<{
    id: string; permanent_id: string; title_en: string; title_hi: string | null; summary_en: string;
    summary_hi: string | null; body_en: string | null; body_hi: string | null; translation_status: string;
    sensitivity: "low" | "medium" | "high"; cover_image_url: string | null; cover_image_alt: string | null;
    cover_image_credit: string | null; cover_is_illustrative: boolean; started_on: string | null;
    last_event_on: string | null; last_editorial_update: Date | string | null; published_at: Date | string | null;
    is_demo: boolean; seo_title: string | null; seo_description: string | null; version: number;
    category_slug: string | null; category_name: string | null; category_name_hi: string | null;
    status_slug: string | null; status_name: string | null; status_name_hi: string | null;
    status_kind: string | null; status_definition: string | null;
    identity_payload: unknown; identity_hash: string | null; identity_issued_at: Date | string | null; identity_path: string | null;
  }>(
    `select c.*, cat.slug as category_slug, cat.name_en as category_name, cat.name_hi as category_name_hi,
            st.slug as status_slug, st.name_en as status_name, st.name_hi as status_name_hi,
            st.kind as status_kind, st.definition_en as status_definition,
            ci.payload as identity_payload, ci.payload_hash as identity_hash,
            ci.issued_at as identity_issued_at, ci.canonical_url_path as identity_path
       from cases c
       left join categories cat on cat.id = c.category_id
       left join case_statuses st on st.id = c.status_id
       left join case_identities ci on ci.case_id = c.id
      where c.permanent_id = $1 and c.workflow_state = 'published'`,
    [permanentId],
  );
  const row = rows[0];
  if (!row) return null;

  const [locationsRes, peopleRes, orgsRes, branchesRes, eventsRes, sourcesRes, docsRes, mediaRes, statusRes, logRes, creditsRes, relatedRes] =
    await Promise.all([
      runner.query<{ id: string; name_en: string; name_hi: string | null; kind: string; state_code: string | null; role_en: string | null; slug: string; parent_name: string | null }>(
        `select l.id, l.name_en, l.name_hi, l.kind, l.state_code, cl.role_en, l.slug, p.name_en as parent_name
           from case_locations cl join locations l on l.id = cl.location_id
           left join locations p on p.id = l.parent_id
          where cl.case_id = $1
          order by case l.kind when 'state' then 0 when 'district' then 1 when 'city' then 2 else 3 end, l.name_en`,
        [row.id],
      ),
      runner.query<{ id: string; slug: string; name_en: string; role_en: string; claim_status: string }>(
        `select p.id, p.slug, p.name_en, cp.role_en, cp.claim_status
           from case_people cp join people p on p.id = cp.person_id
          where cp.case_id = $1 and p.is_published order by p.name_en`,
        [row.id],
      ),
      runner.query<{ id: string; name: string; kind: string; role_en: string }>(
        `select o.id, o.name, o.kind, co.role_en
           from case_organisations co join organisations o on o.id = co.organisation_id
          where co.case_id = $1 order by o.name`,
        [row.id],
      ),
      runner.query<{ id: string; label_en: string; kind: string; description_en: string | null }>(
        `select id, label_en, kind, description_en from timeline_branches where case_id = $1 order by sort_order`,
        [row.id],
      ),
      runner.query<{
        id: string; branch_id: string | null; branch_label: string | null; event_date: string | null;
        date_end: string | null; date_precision: string; date_label: string | null; title_en: string;
        description_en: string; event_type: string; confidence: string; sort_order: number;
      }>(
        `select e.id, e.branch_id, b.label_en as branch_label, e.event_date::text, e.date_end::text,
                e.date_precision, e.date_label, e.title_en, e.description_en, e.event_type, e.confidence, e.sort_order
           from timeline_events e left join timeline_branches b on b.id = e.branch_id
          where e.case_id = $1 and e.is_public
          order by e.event_date asc nulls last, e.sort_order asc`,
        [row.id],
      ),
      runner.query<{
        id: string; title: string; source_type: string; credibility: string; publisher: string | null;
        url: string | null; published_on: string | null; accessed_on: string | null; note: string | null; cited_by: string[] | null;
      }>(
        `select s.id, s.title, s.source_type, s.credibility, s.publisher, s.url,
                s.published_on::text, s.accessed_on::text, s.note,
                array_remove(array_agg(distinct cit.event_id::text), null) as cited_by
           from sources s left join citations cit on cit.source_id = s.id
          where s.case_id = $1
          group by s.id order by s.published_on nulls last, s.title`,
        [row.id],
      ),
      runner.query<{ id: string; title: string; doc_type: string; issuing_authority: string | null; publisher: string | null; external_url: string; document_date: string | null; link_status: string }>(
        `select id, title, doc_type, issuing_authority, publisher, external_url, document_date::text, link_status
           from documents where case_id = $1 and is_public order by document_date desc nulls last`,
        [row.id],
      ),
      runner.query<{ id: string; url: string; kind: string; alt_en: string; caption_en: string | null; credit: string | null; rights_note: string | null; event_id: string | null; is_illustrative: boolean }>(
        `select id, url, kind, alt_en, caption_en, credit, rights_note, event_id, is_illustrative
           from media_assets where case_id = $1 order by created_at`,
        [row.id],
      ),
      runner.query<{ status_name: string; status_kind: string; changed_at: Date; explanation: string }>(
        `select s.name_en as status_name, s.kind as status_kind, h.changed_at, h.explanation
           from case_status_history h join case_statuses s on s.id = h.status_id
          where h.case_id = $1 order by h.changed_at asc`,
        [row.id],
      ),
      runner.query<{ changed_at: Date; kind: string; summary: string; correction_note: string | null }>(
        `select changed_at, kind, summary, correction_note from case_change_log
          where case_id = $1 and is_public order by changed_at desc`,
        [row.id],
      ),
      runner.query<{ display_name: string; role: string }>(
        `select display_name, role from case_credits where case_id = $1 order by role`,
        [row.id],
      ),
      runner.query<{ permanent_id: string; title_en: string; kind: string; reason: string | null; sensitivity: string }>(
        `select c.permanent_id, c.title_en, rc.kind, rc.reason, c.sensitivity
           from related_cases rc join cases c on c.id = rc.related_case_id
          where rc.case_id = $1 and c.workflow_state = 'published'
          order by rc.kind asc, c.title_en`,
        [row.id],
      ),
    ]);

  // Source numbering is per case, ordered by first citation so that in-text
  // markers read naturally through the timeline.
  const sourceNumberOf = new Map<string, number>();
  sourcesRes.rows.forEach((s, index) => sourceNumberOf.set(s.id, index + 1));

  const citationsByEvent = new Map<string, CaseDetail["events"][number]["citations"]>();
  for (const source of sourcesRes.rows) {
    const number = sourceNumberOf.get(source.id)!;
    for (const eventId of source.cited_by ?? []) {
      const list = citationsByEvent.get(eventId) ?? [];
      list.push({ number, sourceId: source.id, title: source.title, url: source.url, credibility: source.credibility });
      citationsByEvent.set(eventId, list);
    }
  }

  const [eventPeople, eventLocations] = await Promise.all([
    runner.query<{ event_id: string; name: string; role_en: string | null }>(
      `select ep.event_id, p.name_en, ep.role_en from event_people ep join people p on p.id = ep.person_id
        where ep.event_id in (select id from timeline_events where case_id = $1)`,
      [row.id],
    ),
    runner.query<{ event_id: string; name: string; state_code: string | null }>(
      `select el.event_id, l.name_en, l.state_code from event_locations el join locations l on l.id = el.location_id
        where el.event_id in (select id from timeline_events where case_id = $1)`,
      [row.id],
    ),
  ]);

  const events: CaseEvent[] = eventsRes.rows.map((e) => ({
    id: e.id,
    branchId: e.branch_id,
    branchLabel: e.branch_label,
    eventDate: e.event_date,
    dateEnd: e.date_end,
    datePrecision: e.date_precision,
    dateLabel: e.date_label,
    title: e.title_en,
    description: e.description_en,
    eventType: e.event_type,
    confidence: e.confidence,
    citations: (citationsByEvent.get(e.id) ?? []).sort((a, b) => a.number - b.number),
    people: eventPeople.rows.filter((p) => p.event_id === e.id).map((p) => ({ name: p.name, role: p.role_en })),
    locations: eventLocations.rows.filter((l) => l.event_id === e.id).map((l) => ({ name: l.name, stateCode: l.state_code })),
    media: mediaRes.rows
      .filter((m) => m.event_id === e.id)
      .map((m) => ({ url: m.url, alt: m.alt_en, caption: m.caption_en, isIllustrative: m.is_illustrative, credit: m.credit })),
  }));

  return {
    id: row.id,
    permanentId: row.permanent_id,
    titleEn: row.title_en,
    titleHi: row.title_hi,
    summaryEn: row.summary_en,
    summaryHi: row.summary_hi,
    bodyEn: row.body_en,
    bodyHi: row.body_hi,
    translationStatus: row.translation_status,
    sensitivity: row.sensitivity,
    coverImageUrl: row.cover_image_url,
    coverImageAlt: row.cover_image_alt,
    coverImageCredit: row.cover_image_credit,
    coverIsIllustrative: row.cover_is_illustrative,
    startedOn: row.started_on,
    lastEventOn: row.last_event_on,
    lastEditorialUpdate: toIso(row.last_editorial_update),
    publishedAt: toIso(row.published_at),
    isDemo: row.is_demo,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    version: row.version,
    category: row.category_slug
      ? { slug: row.category_slug, nameEn: row.category_name!, nameHi: row.category_name_hi }
      : null,
    status: row.status_slug
      ? {
          slug: row.status_slug,
          nameEn: row.status_name!,
          nameHi: row.status_name_hi,
          kind: row.status_kind ?? "other",
          definitionEn: row.status_definition ?? "",
        }
      : null,
    identity: row.identity_hash
      ? {
          payload: row.identity_payload,
          payloadHash: row.identity_hash,
          issuedAt: toIso(row.identity_issued_at) ?? "",
          canonicalUrlPath: row.identity_path ?? "",
        }
      : null,
    locations: locationsRes.rows.map((l) => ({
      id: l.id, name: l.name_en, nameHi: l.name_hi, kind: l.kind, stateCode: l.state_code,
      role: l.role_en, slug: l.slug, parentName: l.parent_name,
    })),
    people: peopleRes.rows.map((p) => ({ id: p.id, slug: p.slug, name: p.name_en, role: p.role_en, claimStatus: p.claim_status })),
    organisations: orgsRes.rows.map((o) => ({ id: o.id, name: o.name, kind: o.kind, role: o.role_en })),
    branches: branchesRes.rows.map((b) => ({ id: b.id, label: b.label_en, kind: b.kind, description: b.description_en })),
    events,
    sources: sourcesRes.rows.map((s) => ({
      id: s.id, number: sourceNumberOf.get(s.id)!, title: s.title, sourceType: s.source_type,
      credibility: s.credibility, publisher: s.publisher, url: s.url, publishedOn: s.published_on,
      accessedOn: s.accessed_on, note: s.note, citedBy: s.cited_by ?? [],
    })),
    documents: docsRes.rows.map((d) => ({
      id: d.id, title: d.title, docType: d.doc_type, issuingAuthority: d.issuing_authority,
      publisher: d.publisher, externalUrl: d.external_url, documentDate: d.document_date, linkStatus: d.link_status,
    })),
    media: mediaRes.rows.map((m) => ({
      id: m.id, url: m.url, kind: m.kind, alt: m.alt_en, caption: m.caption_en, credit: m.credit,
      rightsNote: m.rights_note, eventId: m.event_id, isIllustrative: m.is_illustrative,
    })),
    statusHistory: statusRes.rows.map((s) => ({
      statusName: s.status_name, statusKind: s.status_kind, changedAt: toIso(s.changed_at)!, explanation: s.explanation,
    })),
    changeLog: logRes.rows.map((l) => ({
      changedAt: toIso(l.changed_at)!, kind: l.kind, summary: l.summary, correctionNote: l.correction_note,
    })),
    credits: creditsRes.rows.map((c) => ({ displayName: c.display_name, role: c.role })),
    related: relatedRes.rows.map((r) => ({
      permanentId: r.permanent_id, title: r.title_en, kind: r.kind, reason: r.reason, sensitivity: r.sensitivity,
    })),
  };
}

export async function getPublishedCaseCount(): Promise<number> {
  const db = await getDatabase();
  const result = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(cases)
    .where(and(eq(cases.workflowState, "published")));
  return result[0]?.count ?? 0;
}

/* --------------------------------------------------------------- people */

export async function getPeople(): Promise<{
  slug: string; name: string; summary: string | null; caseCount: number; isDemo: boolean;
}[]> {
  const runner = await getRunner();
  const { rows } = await runner.query<{ slug: string; name_en: string; summary_en: string | null; case_count: number; is_demo: boolean }>(
    `select p.slug, p.name_en, p.summary_en, p.is_demo,
            count(distinct cp.case_id) filter (where c.workflow_state = 'published')::int as case_count
       from people p
       left join case_people cp on cp.person_id = p.id
       left join cases c on c.id = cp.case_id
      where p.is_published group by p.id order by p.name_en`,
  );
  return rows.map((r) => ({ slug: r.slug, name: r.name_en, summary: r.summary_en, caseCount: r.case_count, isDemo: r.is_demo }));
}

export async function getPerson(slug: string) {
  const runner = await getRunner();
  const { rows } = await runner.query<{ id: string; slug: string; name_en: string; summary_en: string | null; bio_en: string | null; is_demo: boolean }>(
    `select id, slug, name_en, summary_en, bio_en, is_demo from people where slug = $1 and is_published`,
    [slug],
  );
  const person = rows[0];
  if (!person) return null;
  const { rows: linked } = await runner.query<{
    permanent_id: string; title_en: string; role_en: string; claim_status: string; status_name: string;
  }>(
    `select c.permanent_id, c.title_en, cp.role_en, cp.claim_status, s.name_en as status_name
       from case_people cp join cases c on c.id = cp.case_id join case_statuses s on s.id = c.status_id
      where cp.person_id = $1 and c.workflow_state = 'published'
      order by c.last_event_on desc nulls last`,
    [person.id],
  );
  return { person, cases: linked };
}

/* --------------------------------------------------------------- states */

export async function getStateDetail(stateCode: string) {
  const runner = await getRunner();
  const { rows } = await runner.query<{
    case_id: string; permanent_id: string; title_en: string; sensitivity: string; status_name: string;
    status_kind: string; city: string | null; started_on: string | null; last_event_on: string | null;
  }>(
    `select distinct c.id as case_id, c.permanent_id, c.title_en, c.sensitivity, s.name_en as status_name,
            s.kind as status_kind, l.name_en as city, c.started_on::text, c.last_event_on::text
       from cases c
       join case_statuses s on s.id = c.status_id
       join case_locations cl on cl.case_id = c.id
       join locations l on l.id = cl.location_id
      where c.workflow_state = 'published' and l.state_code = $1
      order by c.last_event_on desc nulls last`,
    [stateCode],
  );
  const { rows: places } = await runner.query<{ name: string; kind: string; case_count: number }>(
    `select l.name_en as name, l.kind, count(distinct cl.case_id)::int as case_count
       from locations l join case_locations cl on cl.location_id = l.id
       join cases c on c.id = cl.case_id and c.workflow_state = 'published'
      where l.state_code = $1 and l.kind <> 'state'
      group by l.id order by case_count desc, l.name_en`,
    [stateCode],
  );
  return { cases: rows, places };
}

/* --------------------------------------------------------- year archive */

export async function getArchiveYears() {
  const runner = await getRunner();
  const { rows } = await runner.query<{ year: number; case_count: number; event_count: number }>(
    `with years as (
       select extract(year from started_on)::int as year from cases where workflow_state = 'published' and started_on is not null
       union
       select extract(year from event_date)::int from timeline_events e join cases c on c.id = e.case_id
        where c.workflow_state = 'published' and e.event_date is not null and e.is_public
     )
     select y.year,
       (select count(distinct c.id) from cases c where c.workflow_state = 'published'
          and extract(year from c.started_on)::int = y.year)::int as case_count,
       (select count(*) from timeline_events e join cases c on c.id = e.case_id
          where c.workflow_state = 'published' and e.is_public and extract(year from e.event_date)::int = y.year)::int as event_count
     from years y where y.year is not null order by y.year asc`,
  );
  return rows;
}

export async function getYearArchive(year: number) {
  const runner = await getRunner();
  const { rows: months } = await runner.query<{ month: number; event_count: number }>(
    `select extract(month from e.event_date)::int as month, count(*)::int as event_count
       from timeline_events e join cases c on c.id = e.case_id
      where c.workflow_state = 'published' and e.is_public and extract(year from e.event_date) = $1
      group by 1 order by 1`,
    [year],
  );
  const { rows: events } = await runner.query<{
    id: string; title_en: string; event_date: string; case_ref: string; case_title: string; confidence: string;
  }>(
    `select e.id, e.title_en, e.event_date::text, c.permanent_id as case_ref, c.title_en as case_title, e.confidence
       from timeline_events e join cases c on c.id = e.case_id
      where c.workflow_state = 'published' and e.is_public and extract(year from e.event_date) = $1
      order by e.event_date asc limit 40`,
    [year],
  );
  const { rows: overview } = await runner.query<{ intro_en: string }>(
    "select intro_en from yearly_overviews where year = $1",
    [year],
  );
  const cards = await getCaseCards({ year, perPage: 24 });
  const highlights = await runner.query<{ year: number; label_en: string; permanent_id: string | null }>(
    `select h.year, h.label_en, c.permanent_id from timeline_highlights h
       left join cases c on c.id = h.case_id
      where h.is_active and h.year = $1 order by h.sort_order`,
    [year],
  );
  return { months, events, intro: overview[0]?.intro_en ?? null, cards: cards.items, total: cards.total, highlights: highlights.rows };
}

/* ------------------------------------------------------- national / all */

export async function getNationalTimeline() {
  const runner = await getRunner();
  const { rows } = await runner.query<{ year: number; label_en: string; permanent_id: string | null; title_en: string | null }>(
    `select h.year, h.label_en, c.permanent_id, c.title_en
       from timeline_highlights h left join cases c on c.id = h.case_id
      where h.is_active order by h.year asc, h.sort_order asc`,
  );
  return rows;
}

export async function getPublicFaq() {
  const runner = await getRunner();
  const { rows } = await runner.query<{ id: string; topic: string; question_en: string; answer_en: string }>(
    `select id, topic, question_en, answer_en from faq_entries where is_published order by topic, sort_order`,
  );
  return rows;
}

export async function getDocuments(filters: { docType?: string; year?: number; q?: string; state?: string } = {}) {
  const runner = await getRunner();
  const params: unknown[] = [];
  const where = ["d.is_public"];
  if (filters.docType) {
    params.push(filters.docType);
    where.push(`d.doc_type = $${params.length}`);
  }
  if (filters.year) {
    params.push(filters.year);
    where.push(`extract(year from d.document_date) = $${params.length}`);
  }
  if (filters.q) {
    params.push(`%${filters.q.replace(/[%_]/g, " ")}%`);
    where.push(`(d.title ilike $${params.length} or d.issuing_authority ilike $${params.length})`);
  }
  if (filters.state) {
    params.push(filters.state);
    where.push(`exists (select 1 from locations l where l.id = d.location_id and l.state_code = $${params.length})`);
  }
  const { rows } = await runner.query<{
    id: string; title: string; doc_type: string; issuing_authority: string | null; publisher: string | null;
    external_url: string; document_date: string | null; link_status: string; case_ref: string | null; case_title: string | null;
  }>(
    `select d.id, d.title, d.doc_type, d.issuing_authority, d.publisher, d.external_url,
            d.document_date::text, d.link_status, c.permanent_id as case_ref, c.title_en as case_title
       from documents d left join cases c on c.id = d.case_id and c.workflow_state = 'published'
      where ${where.join(" and ")} order by d.document_date desc nulls last limit 100`,
    params,
  );
  const types = await runner.query<{ doc_type: string; count: number }>(
    `select doc_type, count(*)::int as count from documents where is_public group by 1 order by 2 desc`,
  );
  return { rows, types: types.rows };
}

/* --------------------------------------------------------------- insights */

export async function getInsights() {
  const runner = await getRunner();
  const [byCategory, byStatus, byYear, byState, stats] = await Promise.all([
    runner.query<{ label: string; count: number }>(
      `select coalesce(cat.name_en, 'Uncategorised') as label, count(c.id)::int as count
         from cases c left join categories cat on cat.id = c.category_id
        where c.workflow_state = 'published' group by 1 order by 2 desc`,
    ),
    runner.query<{ label: string; count: number; kind: string }>(
      `select s.name_en as label, count(c.id)::int as count, s.kind
         from case_statuses s left join cases c on c.status_id = s.id and c.workflow_state = 'published'
        group by s.id order by s.sort_order`,
    ),
    runner.query<{ year: number; count: number }>(
      `select extract(year from started_on)::int as year, count(*)::int as count
         from cases where workflow_state = 'published' and started_on is not null
        group by 1 order by 1`,
    ),
    runner.query<{ label: string; count: number }>(
      `select l.state_code as label, count(distinct c.id)::int as count
         from cases c join case_locations cl on cl.case_id = c.id join locations l on l.id = cl.location_id
        where c.workflow_state = 'published' and l.state_code is not null
        group by 1 order by 2 desc`,
    ),
    getArchiveStats(),
  ]);
  return { byCategory: byCategory.rows, byStatus: byStatus.rows, byYear: byYear.rows, byState: byState.rows, stats };
}

/** Network graph: documented associations, never an inference of wrongdoing. */
export async function getNetwork(caseLimit = 12) {
  const runner = await getRunner();
  const { rows: caseRows } = await runner.query<{ id: string; permanent_id: string; title_en: string }>(
    `select c.id, c.permanent_id, c.title_en from cases c where c.workflow_state = 'published'
      order by coalesce(c.last_event_on, c.started_on::date) desc limit $1`,
    [caseLimit],
  );
  const ids = caseRows.map((c) => c.id);
  if (!ids.length) return { nodes: [], edges: [], cases: [] };

  const [personLinks, orgLinks, locationLinks] = await Promise.all([
    runner.query<{ person_id: string; name: string; case_id: string }>(
      `select cp.person_id, p.name_en as name, cp.case_id from case_people cp join people p on p.id = cp.person_id
        where cp.case_id = any($1::uuid[])`,
      [ids],
    ),
    runner.query<{ org_id: string; name: string; case_id: string }>(
      `select co.organisation_id as org_id, o.name, co.case_id from case_organisations co join organisations o on o.id = co.organisation_id
        where co.case_id = any($1::uuid[])`,
      [ids],
    ),
    runner.query<{ location_id: string; name: string; case_id: string }>(
      `select cl.location_id, l.name_en as name, cl.case_id from case_locations cl join locations l on l.id = cl.location_id
        where cl.case_id = any($1::uuid[]) and l.kind <> 'state'`,
      [ids],
    ),
  ]);

  type Node = { id: string; label: string; kind: "case" | "person" | "organisation" | "location" };
  const nodes = new Map<string, Node>();
  for (const c of caseRows) nodes.set(c.id, { id: c.id, label: `${c.permanent_id} · ${c.title_en}`, kind: "case" });
  const edges: { from: string; to: string; kind: string }[] = [];
  const add = (id: string, label: string, kind: Node["kind"], caseId: string) => {
    if (!nodes.has(id)) nodes.set(id, { id, label, kind });
    edges.push({ from: caseId, to: id, kind });
  };
  for (const p of personLinks.rows) add(`p-${p.person_id}`, p.name, "person", p.case_id);
  for (const o of orgLinks.rows) add(`o-${o.org_id}`, o.name, "organisation", o.case_id);
  for (const l of locationLinks.rows) add(`l-${l.location_id}`, l.name, "location", l.case_id);
  return {
    nodes: Array.from(nodes.values()),
    edges,
    cases: caseRows.map((c) => ({ permanentId: c.permanent_id, title: c.title_en })),
  };
}

export { cases, caseStatuses };

/* ------------------------------------------------------------- site config */

export async function getSiteSettings(): Promise<{
  contact: Record<string, string>;
  social: { note: string; links: { label: string; url: string }[] };
  archiveNotice: { demoData?: boolean; text?: string };
}> {
  const runner = await getRunner();
  const { rows } = await runner.query<{ key: string; value: unknown }>(
    "select key, value from site_settings",
  );
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    contact: (map.get("site.contact") as Record<string, string>) ?? {},
    social: (map.get("site.social") as { note: string; links: { label: string; url: string }[] }) ?? { note: "", links: [] },
    archiveNotice: (map.get("archive.notice") as { demoData?: boolean; text?: string }) ?? {},
  };
}

export async function getFooterData() {
  const [categories, stateFacts, recent, settings] = await Promise.all([
    getCategoriesWithCounts(),
    getStateFacts(),
    getCaseCards({ perPage: 4 }),
    getSiteSettings(),
  ]);
  return {
    categories: categories.filter((c) => c.caseCount > 0).map((c) => ({ slug: c.slug, nameEn: c.nameEn })),
    states: stateFacts
      .filter((s) => s.caseCount > 0)
      .slice(0, 8)
      .map((s) => ({ code: s.stateCode, nameEn: s.nameEn, count: s.caseCount })),
    recent: recent.items.slice(0, 4).map((c) => ({ permanentId: c.permanentId, title: c.titleEn })),
    settings,
  };
}
