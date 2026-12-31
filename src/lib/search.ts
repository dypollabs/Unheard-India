import type { SqlRunner } from "@/db/client";

/**
 * Search architecture
 * -------------------
 * `search_documents` is a denormalised index with a generated tsvector (see
 * drizzle/0001_platform.sql). It is rebuilt from published content, so the
 * index can never contain draft or moderation material. Queries combine:
 *
 *   1. Exact permanent Case ID / official identifier match (highest weight).
 *   2. PostgreSQL full-text rank over title > subtitle/keywords > body,
 *      using the 'simple' dictionary plus unaccent, so Hindi text and
 *      transliterated English share one index.
 *   3. Trigram similarity (`%`) for typos, partial names and transliteration
 *      variants that full text would miss.
 *
 * Results are explainable: each hit reports its `matchKind` and score.
 * Distinct people/cases are never merged — each row is one entity.
 */

export interface SearchHit {
  entityType: string;
  entityId: string;
  title: string;
  subtitle: string | null;
  body: string;
  url: string;
  caseRef: string | null;
  lang: string;
  score: number;
  matchKind: "identifier" | "title" | "keyword" | "body" | "fuzzy";
}

export interface SearchFilters {
  entityTypes?: string[];
  category?: string;
  state?: string;
  status?: string;
  year?: number;
  limit?: number;
  offset?: number;
}

export interface SearchResult {
  hits: SearchHit[];
  total: number;
  query: string;
  terms: string[];
  took: number;
}

const ENTITY_WEIGHT: Record<string, number> = {
  case: 1,
  official_id: 2,
  person: 3,
  location: 4,
  event: 5,
  document: 6,
  source: 7,
  category: 8,
  status: 9,
};

/** Rebuild the whole index. Deterministic: truncate + insert-from-source. */
export async function refreshSearchIndex(runner: SqlRunner): Promise<number> {
  await runner.exec(`
    truncate table search_documents;

    -- Cases (English)
    with agg as (
      select c.id,
        (select string_agg(a.alias, ' ') from case_aliases a where a.case_id = c.id) as aliases,
        (select string_agg(o.identifier || ' ' || o.authority, ' ') from case_official_ids o where o.case_id = c.id) as official_ids,
        (select string_agg(l.name_en || ' ' || coalesce(l.name_hi, '') || ' ' || coalesce(l.state_code, ''), ' ') from case_locations cl join locations l on l.id = cl.location_id where cl.case_id = c.id) as places,
        (select string_agg(p.name_en, ' ') from case_people cp join people p on p.id = cp.person_id where cp.case_id = c.id) as persons,
        (select string_agg(o.name, ' ') from case_organisations co join organisations o on o.id = co.organisation_id where co.case_id = c.id) as orgs
      from cases c
    )
    insert into search_documents (entity_type, entity_id, case_id, case_ref, title, subtitle, body, keywords, url, lang, weight)
    select 'case', c.id::text, c.id, c.permanent_id, c.title_en, c.summary_en, coalesce(c.body_en, ''),
      concat_ws(' ', c.permanent_id, replace(c.permanent_id, '#', ''), cat.name_en, cat.name_hi, st.name_en, st.name_hi,
        agg.aliases, agg.official_ids, agg.places, agg.persons, agg.orgs,
        case c.sensitivity when 'high' then 'high sensitivity' when 'medium' then 'medium sensitivity' else 'low sensitivity' end),
      '/case/' || replace(c.permanent_id, '#', ''), 'en', 1
    from cases c
    join agg on agg.id = c.id
    left join categories cat on cat.id = c.category_id
    left join case_statuses st on st.id = c.status_id
    where c.workflow_state = 'published';

    -- Cases (Hindi, only where a verified Hindi title exists)
    with agg_hi as (
      select c.id,
        (select string_agg(l.name_hi, ' ') from case_locations cl join locations l on l.id = cl.location_id where cl.case_id = c.id and l.name_hi is not null) as places_hi,
        (select string_agg(p.name_hi, ' ') from case_people cp join people p on p.id = cp.person_id where cp.case_id = c.id and p.name_hi is not null) as persons_hi
      from cases c
    )
    insert into search_documents (entity_type, entity_id, case_id, case_ref, title, subtitle, body, keywords, url, lang, weight)
    select 'case', c.id::text, c.id, c.permanent_id, c.title_hi, c.summary_hi, coalesce(c.body_hi, ''),
      concat_ws(' ', c.permanent_id, cat.name_hi, st.name_hi, agg_hi.places_hi, agg_hi.persons_hi),
      '/case/' || replace(c.permanent_id, '#', ''), 'hi', 1
    from cases c
    join agg_hi on agg_hi.id = c.id
    left join categories cat on cat.id = c.category_id
    left join case_statuses st on st.id = c.status_id
    where c.workflow_state = 'published' and c.title_hi is not null and c.translation_status = 'verified';

    -- Timeline events
    insert into search_documents (entity_type, entity_id, case_id, case_ref, title, subtitle, body, keywords, url, lang, weight)
    select 'event', e.id::text, e.case_id, c.permanent_id, e.title_en,
      coalesce(to_char(e.event_date, 'DD Mon YYYY'), e.date_label),
      e.description_en,
      concat_ws(' ', c.permanent_id, e.event_type, coalesce(e.date_label, ''), to_char(e.event_date, 'YYYY')),
      '/case/' || replace(c.permanent_id, '#', '') || '#event-' || e.id::text, 'en', 5
    from timeline_events e
    join cases c on c.id = e.case_id
    where c.workflow_state = 'published' and e.is_public;

    -- People
    insert into search_documents (entity_type, entity_id, case_id, case_ref, title, subtitle, body, keywords, url, lang, weight)
    select 'person', p.id::text, null, null, p.name_en, p.summary_en, coalesce(p.bio_en, ''),
      coalesce(p.aliases, ''), '/people/' || p.slug, 'en', 3
    from people p
    where p.is_published;

    -- Organisations (discoverable through search; no separate directory page)
    insert into search_documents (entity_type, entity_id, case_id, case_ref, title, subtitle, body, keywords, url, lang, weight)
    select 'organisation', o.id::text, first_case.case_id, c.permanent_id, o.name,
      nullif(o.kind, 'other'), coalesce(o.summary_en, ''),
      concat_ws(' ', o.kind, (select string_agg(l.name_en, ' ') from case_locations cl join locations l on l.id = cl.location_id where cl.case_id = first_case.case_id)),
      case when first_case.case_id is null then '/search?q=' || o.name else '/case/' || replace(c.permanent_id, '#', '') || '#organisations' end, 'en', 3
    from organisations o
    left join lateral (
      select co.case_id from case_organisations co join cases cc on cc.id = co.case_id
      where co.organisation_id = o.id and cc.workflow_state = 'published'
      order by cc.published_at asc nulls last limit 1
    ) first_case on true
    left join cases c on c.id = first_case.case_id;

    -- Locations
    insert into search_documents (entity_type, entity_id, case_id, case_ref, title, subtitle, body, keywords, url, lang, weight)
    select 'location', l.id::text, null, null, l.name_en,
      coalesce(parent.name_en, st.name_en),
      coalesce(l.summary_en, ''),
      concat_ws(' ', l.name_hi, l.state_code, st.name_en, st.name_hi, parent.name_en),
      case when l.kind = 'state' then '/states/' || l.slug
           else '/states/' || coalesce(st.slug, l.slug) end,
      'en', 4
    from locations l
    left join locations parent on parent.id = l.parent_id
    left join locations st on st.state_code = l.state_code and st.kind = 'state';

    -- Documents (metadata only; link into the case's reference section)
    insert into search_documents (entity_type, entity_id, case_id, case_ref, title, subtitle, body, keywords, url, lang, weight)
    select 'document', d.id::text, d.case_id, c.permanent_id, d.title, d.doc_type,
      concat_ws(' ', d.issuing_authority, d.publisher),
      concat_ws(' ', d.doc_type, d.issuing_authority, d.publisher, to_char(d.document_date, 'YYYY')),
      case when c.id is not null then '/case/' || replace(c.permanent_id, '#', '') || '#documents' else '/documents' end,
      'en', 6
    from documents d
    left join cases c on c.id = d.case_id and c.workflow_state = 'published'
    where d.is_public;

    -- Sources
    insert into search_documents (entity_type, entity_id, case_id, case_ref, title, subtitle, body, keywords, url, lang, weight)
    select 'source', s.id::text, s.case_id, c.permanent_id, s.title, s.publisher,
      coalesce(s.note, ''), concat_ws(' ', s.source_type, s.credibility, s.publisher),
      '/case/' || replace(c.permanent_id, '#', '') || '#references', 'en', 7
    from sources s
    join cases c on c.id = s.case_id and c.workflow_state = 'published';

    -- Official case identifiers as first-class searchable rows
    insert into search_documents (entity_type, entity_id, case_id, case_ref, title, subtitle, body, keywords, url, lang, weight)
    select 'official_id', o.id::text, o.case_id, c.permanent_id, o.identifier, o.authority,
      coalesce(o.kind, ''), concat_ws(' ', o.kind, o.authority),
      '/case/' || replace(c.permanent_id, '#', '') || '#official-identifiers', 'en', 2
    from case_official_ids o
    join cases c on c.id = o.case_id and c.workflow_state = 'published';

    -- Categories
    insert into search_documents (entity_type, entity_id, case_id, case_ref, title, subtitle, body, keywords, url, lang, weight)
    select 'category', cat.id::text, null, null, cat.name_en, cat.name_hi, coalesce(cat.description_en, ''), '',
      '/archive?category=' || cat.slug, 'en', 8
    from categories cat where cat.is_active;

    -- Statuses
    insert into search_documents (entity_type, entity_id, case_id, case_ref, title, subtitle, body, keywords, url, lang, weight)
    select 'status', st.id::text, null, null, st.name_en, st.name_hi, st.definition_en, '',
      '/status#' || st.slug, 'en', 9
    from case_statuses st where st.is_active;
  `);
  const { rows } = await runner.query<{ count: string }>("select count(*)::text as count from search_documents");
  return Number(rows[0]?.count ?? 0);
}

function tokenise(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s#-]/gu, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^-+|-+$/g, ""))
    .filter((t) => t.length >= 2)
    .slice(0, 8);
}

/** Search across the index. All input is parameterised; nothing is interpolated. */
export async function search(
  runner: SqlRunner,
  rawQuery: string,
  filters: SearchFilters = {},
): Promise<SearchResult> {
  const started = Date.now();
  const query = rawQuery.trim().slice(0, 160);
  const terms = tokenise(query);
  const limit = Math.min(Math.max(filters.limit ?? 20, 1), 50);
  const offset = Math.max(filters.offset ?? 0, 0);

  if (!query) {
    return { hits: [], total: 0, query, terms, took: Date.now() - started };
  }

  const idLike = query.toUpperCase().replace(/^#/, "");
  const isIdQuery = /^UI\d{2}[A-Z]{2}\d{2}$/.test(idLike);
  // Build a prefix-matching tsquery: "custodi" -> "custodi:*" so partial
  // names and interrupted typing still return hits.
  const tsQuery = terms
    .map((t, index) => (index === terms.length - 1 ? `${t}:*` : t))
    .join(" & ");
  const fuzzyNeedle = query.replace(/[%_]/g, " ").trim();

  const params: unknown[] = [tsQuery, fuzzyNeedle, isIdQuery ? `#${idLike}` : null];
  const where: string[] = [];
  if (filters.entityTypes?.length) {
    params.push(filters.entityTypes);
    where.push(`d.entity_type = any($${params.length}::text[])`);
  }
  if (filters.category) {
    params.push(filters.category);
    where.push(`(d.entity_type = 'category' and d.url = '/archive?category=' || $${params.length})
      or d.case_id in (select c.id from cases c join categories cat on cat.id = c.category_id where cat.slug = $${params.length})`);
  }
  if (filters.state) {
    params.push(filters.state);
    where.push(`d.case_id in (
      select cl.case_id from case_locations cl join locations l on l.id = cl.location_id
      where l.state_code = $${params.length})`);
  }
  if (filters.status) {
    params.push(filters.status);
    where.push(`d.case_id in (select c.id from cases c join case_statuses s on s.id = c.status_id where s.slug = $${params.length})`);
  }
  if (isIdQuery) {
    // A pasted Case ID resolves to the case record itself, not to every timeline
    // event and source that carries the same reference.
    where.push("d.entity_type = 'case' and d.case_ref = $3");
  }
  if (filters.year) {
    params.push(filters.year);
    where.push(`(d.case_id in (select c.id from cases c where extract(year from c.started_on) = $${params.length})
      or d.body ilike '%' || $${params.length}::text || '%')`);
  }

  const matchClause = `
    d.search_vector @@ to_tsquery('simple', ui_unaccent($1))
    or ui_unaccent(d.title) % ui_unaccent($2)
    or ui_unaccent(coalesce(d.keywords, '')) % ui_unaccent($2)
    or ($3::text is not null and d.case_ref = $3)
    or ($3::text is not null and d.keywords ilike '%' || $3 || '%')
  `;

  const sqlText = `
    with scored as (
      select d.entity_type, d.entity_id, d.title, d.subtitle, d.body, d.url, d.case_ref, d.lang,
        (
          case when $3::text is not null and d.case_ref = $3 then 1000 else 0 end
          + case when $3::text is not null and d.keywords ilike '%' || $3 || '%' then 400 else 0 end
          + ts_rank(d.search_vector, to_tsquery('simple', ui_unaccent($1))) * 120
          + similarity(ui_unaccent(d.title), ui_unaccent($2)) * 40
          + word_similarity(ui_unaccent($2), ui_unaccent(d.title)) * 30
          + (11 - d.weight)
        )::float as score,
        case
          when $3::text is not null and d.case_ref = $3 then 'identifier'
          when d.search_vector @@ to_tsquery('simple', ui_unaccent($1)) and ui_unaccent(d.title) ~~ ('%' || ui_unaccent($2) || '%') then 'title'
          when d.search_vector @@ to_tsquery('simple', ui_unaccent($1)) then 'body'
          when ui_unaccent(coalesce(d.keywords,'')) ~~ ('%' || ui_unaccent($2) || '%') then 'keyword'
          else 'fuzzy'
        end as match_kind
      from search_documents d
      where (${matchClause})
      ${where.length ? `and (${where.join(") and (")})` : ""}
    )
    select *, count(*) over ()::int as total
    from scored
    order by score desc, title asc
    limit $${params.length + 1} offset $${params.length + 2}
  `;
  params.push(limit, offset);

  const { rows } = await runner.query<{
    entity_type: string;
    entity_id: string;
    title: string;
    subtitle: string | null;
    body: string;
    url: string;
    case_ref: string | null;
    lang: string;
    score: number;
    match_kind: SearchHit["matchKind"];
    total: number;
  }>(sqlText, params);

  return {
    query,
    terms,
    total: rows[0]?.total ?? 0,
    took: Date.now() - started,
    hits: rows.map((r) => ({
      entityType: r.entity_type,
      entityId: r.entity_id,
      title: r.title,
      subtitle: r.subtitle,
      body: r.body ?? "",
      url: r.url,
      caseRef: r.case_ref,
      lang: r.lang,
      score: Number(r.score.toFixed(2)),
      matchKind: r.match_kind,
    })),
  };
}

/** Fast type-ahead for the navbar search: titles only, capped hard. */
export async function suggest(runner: SqlRunner, rawQuery: string, limit = 6) {
  const q = rawQuery.trim().slice(0, 80);
  if (q.length < 2) return [] as { title: string; url: string; entityType: string }[];
  const { rows } = await runner.query<{ title: string; url: string; entity_type: string }>(
    `select title, url, entity_type
       from search_documents
      where ui_unaccent(title) ilike '%' || ui_unaccent($1) || '%'
         or ui_unaccent(coalesce(keywords, '')) ilike '%' || ui_unaccent($1) || '%'
      order by weight asc, title asc
      limit $2`,
    [q, Math.min(limit, 10)],
  );
  return rows.map((r) => ({ title: r.title, url: r.url, entityType: r.entity_type }));
}

export { ENTITY_WEIGHT };
