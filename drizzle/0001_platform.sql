-- 0001_platform.sql
-- Hand-authored platform layer: extensions, integrity triggers, search index
-- and the immutability protections that make permanent case identity
-- tamper-evident at the database level rather than only in application code.

create extension if not exists pg_trgm;
create extension if not exists unaccent;

-- unaccent() is stable, not immutable, so wrap it in an immutable function
-- before using it inside generated columns and expression indexes.
create or replace function ui_unaccent(t text)
returns text
language sql
immutable
parallel safe
as $$ select public.unaccent('public.unaccent', t) $$;

/* ------------------------------------------------- identity immutability */

create or replace function ui_protect_case_identity()
returns trigger
language plpgsql
as $$
begin
  if new.permanent_id        is distinct from old.permanent_id
  or new.canonical_url_path  is distinct from old.canonical_url_path
  or new.short_description   is distinct from old.short_description
  or new.payload             is distinct from old.payload
  or new.payload_hash        is distinct from old.payload_hash
  or new.case_id             is distinct from old.case_id
  or new.issued_at           is distinct from old.issued_at
  or new.issued_by           is distinct from old.issued_by then
    raise exception 'Issued case identity is immutable (payload hash pinned at issuance)'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger case_identities_immutable
  before update on case_identities
  for each row execute function ui_protect_case_identity();

create or replace function ui_block_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Record is append-only and cannot be modified or deleted' using errcode = '42501';
end;
$$;

create trigger case_identities_no_delete
  before delete on case_identities
  for each row execute function ui_block_mutation();

-- Audit trail is append-only: no UPDATE, no DELETE, no TRUNCATE from the
-- application role.
create trigger audit_log_no_update
  before update on audit_log
  for each row execute function ui_block_mutation();

create trigger audit_log_no_delete
  before delete on audit_log
  for each row execute function ui_block_mutation();

create trigger mcp_activity_no_update
  before update on mcp_activity
  for each row execute function ui_block_mutation();

/* ------------------------------------------------------- search substrate */

/**
 * Denormalised search index. Rebuilt deterministically from published content
 * by refresh_search_index() (see src/lib/search.ts). One row per searchable
 * entity and language; `search_vector` is generated so it can never drift from
 * the stored text.
 */
create table if not exists search_documents (
  id            bigserial primary key,
  entity_type   text not null,
  entity_id     text not null,
  case_id       uuid references cases(id) on delete cascade,
  case_ref      text,
  title         text not null,
  subtitle      text,
  body          text not null default '',
  keywords      text not null default '',
  url           text not null,
  lang          text not null default 'en',
  weight        integer not null default 10,
  updated_at    timestamptz not null default now(),
  search_vector tsvector generated always as (
    to_tsvector(
      'simple',
      ui_unaccent(title || ' ' || coalesce(subtitle, '') || ' ' || body || ' ' || keywords)
    )
  ) stored,
  unique (entity_type, entity_id, lang)
);

create index if not exists search_documents_fts_idx on search_documents using gin (search_vector);
create index if not exists search_documents_title_trgm_idx
  on search_documents using gin (ui_unaccent(title) gin_trgm_ops);
create index if not exists search_documents_keywords_trgm_idx
  on search_documents using gin (ui_unaccent(keywords) gin_trgm_ops);
create index if not exists search_documents_case_idx on search_documents (case_id);
create index if not exists search_documents_type_idx on search_documents (entity_type);

/* ------------------------------------------------ supporting indexes/roles */

create index if not exists cases_sensitivity_idx on cases (sensitivity);
create index if not exists cases_published_idx on cases (published_at desc nulls last);
create index if not exists timeline_events_case_date_idx on timeline_events (case_id, event_date);
create index if not exists case_status_history_case_changed_idx
  on case_status_history (case_id, changed_at desc);
create index if not exists submissions_created_idx on submissions (created_at desc);
create index if not exists documents_date_idx on documents (document_date desc nulls last);

-- Convenience view used by the heatmap and insights queries so the definition
-- of "pending" and "elapsed" lives in one documented place.
create or replace view ui_case_geo_facts as
select
  c.id            as case_id,
  c.permanent_id,
  c.sensitivity,
  s.kind          as status_kind,
  c.started_on,
  c.last_event_on,
  l.id            as location_id,
  l.name_en       as location_name,
  l.state_code,
  coalesce(
    (current_date - coalesce(c.last_event_on, c.started_on, c.published_at::date)),
    0
  )               as days_since_last_event
from cases c
join case_statuses s on s.id = c.status_id
join case_locations cl on cl.case_id = c.id
join locations l on l.id = cl.location_id
where c.workflow_state = 'published';
