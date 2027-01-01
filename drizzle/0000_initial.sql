-- Unheard India initial PostgreSQL migration
-- Includes pg_trgm, unaccent, full-text search indexes, Case ID format checks,
-- immutable Case ID / QR identity triggers, and append-only audit protection.

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE IF NOT EXISTS admin_users (
  id text PRIMARY KEY,
  username text NOT NULL UNIQUE,
  display_name text NOT NULL,
  password_hash text NOT NULL,
  is_owner boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  mfa_enabled boolean NOT NULL DEFAULT false,
  mfa_secret_encrypted text,
  mfa_confirmed_at timestamptz,
  failed_login_attempts integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS roles (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE,
  description text NOT NULL
);

CREATE TABLE IF NOT EXISTS permissions (
  key text PRIMARY KEY,
  description text NOT NULL
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id text NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_key text NOT NULL REFERENCES permissions(key) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_key)
);

CREATE TABLE IF NOT EXISTS admin_user_roles (
  user_id text NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  role_id text NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  granted_at timestamptz NOT NULL DEFAULT now(),
  granted_by text,
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  mfa_verified boolean NOT NULL DEFAULT false,
  reauthenticated_at timestamptz,
  csrf_token_hash text NOT NULL,
  ip_hash text,
  user_agent text,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_sessions_user_idx ON admin_sessions(user_id);

CREATE TABLE IF NOT EXISTS mfa_recovery_codes (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  code_hash text NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS auth_rate_limits (
  bucket_key text PRIMARY KEY,
  attempts integer NOT NULL DEFAULT 0,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz
);

CREATE TABLE IF NOT EXISTS categories (
  slug text PRIMARY KEY,
  name_en text NOT NULL,
  name_hi text,
  description_en text NOT NULL,
  description_hi text,
  image_path text NOT NULL,
  accent_token text NOT NULL DEFAULT 'saffron',
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS locations (
  slug text PRIMARY KEY,
  name text NOT NULL,
  name_hi text,
  kind text NOT NULL,
  state_slug text NOT NULL,
  state_name text NOT NULL,
  district_slug text,
  district_name text,
  latitude double precision,
  longitude double precision,
  is_public boolean NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS locations_state_idx ON locations(state_slug);
CREATE INDEX IF NOT EXISTS locations_name_trgm_idx ON locations USING gin (name gin_trgm_ops);

CREATE TABLE IF NOT EXISTS organisations (
  id text PRIMARY KEY,
  name text NOT NULL,
  kind text NOT NULL,
  state_slug text,
  notes text
);

CREATE TABLE IF NOT EXISTS media_assets (
  id text PRIMARY KEY,
  title text NOT NULL,
  src text NOT NULL,
  alt text NOT NULL,
  caption text NOT NULL,
  source_url text,
  license text NOT NULL,
  attribution text NOT NULL,
  creator text,
  recorded_date text,
  is_illustrative boolean NOT NULL DEFAULT false,
  verification_status text NOT NULL DEFAULT 'pending',
  public_display_permitted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cases (
  case_id text PRIMARY KEY,
  is_demo_fixture boolean NOT NULL DEFAULT false,
  workflow_state text NOT NULL DEFAULT 'draft',
  status text NOT NULL DEFAULT 'under_review',
  sensitivity text NOT NULL DEFAULT 'low',
  sensitivity_rationale text,
  priority_score integer NOT NULL DEFAULT 0,
  title_en text NOT NULL,
  title_hi text,
  alternate_titles jsonb NOT NULL DEFAULT '[]'::jsonb,
  short_description_en text NOT NULL,
  short_description_hi text,
  overview_en text NOT NULL,
  overview_hi text,
  limitations_en text NOT NULL DEFAULT '',
  limitations_hi text,
  official_references jsonb NOT NULL DEFAULT '[]'::jsonb,
  proceeding_statuses jsonb NOT NULL DEFAULT '[]'::jsonb,
  key_facts jsonb NOT NULL DEFAULT '[]'::jsonb,
  credits jsonb NOT NULL DEFAULT '[]'::jsonb,
  year_started integer NOT NULL,
  date_started text,
  cover_media_id text REFERENCES media_assets(id),
  featured_rank integer,
  last_update_context_en text NOT NULL DEFAULT 'Initial record published',
  last_update_context_hi text,
  qr_payload text NOT NULL,
  qr_issued_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1,
  published_at timestamptz,
  last_updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cases_id_format_chk CHECK (case_id ~ '^UI[0-9]{2}[A-Z]{2}[0-9]{2}$'),
  CONSTRAINT cases_sensitivity_chk CHECK (sensitivity IN ('low', 'medium', 'high'))
);
CREATE INDEX IF NOT EXISTS cases_workflow_status_idx ON cases(workflow_state, status);
CREATE INDEX IF NOT EXISTS cases_year_idx ON cases(year_started);
CREATE INDEX IF NOT EXISTS cases_title_trgm_idx ON cases USING gin (title_en gin_trgm_ops);
CREATE INDEX IF NOT EXISTS cases_search_fts_idx ON cases USING gin (
  to_tsvector('simple', coalesce(case_id, '') || ' ' || coalesce(title_en, '') || ' ' || coalesce(title_hi, '') || ' ' || coalesce(short_description_en, '') || ' ' || coalesce(overview_en, ''))
);

CREATE TABLE IF NOT EXISTS reserved_case_ids (
  case_id text PRIMARY KEY,
  reserved_at timestamptz NOT NULL DEFAULT now(),
  reason text NOT NULL DEFAULT 'issued'
);

CREATE TABLE IF NOT EXISTS case_categories (
  case_id text NOT NULL REFERENCES cases(case_id) ON DELETE RESTRICT,
  category_slug text NOT NULL REFERENCES categories(slug) ON DELETE RESTRICT,
  PRIMARY KEY (case_id, category_slug)
);

CREATE TABLE IF NOT EXISTS case_locations (
  case_id text NOT NULL REFERENCES cases(case_id) ON DELETE RESTRICT,
  location_slug text NOT NULL REFERENCES locations(slug) ON DELETE RESTRICT,
  route_order integer NOT NULL DEFAULT 0,
  role_label text NOT NULL DEFAULT 'Associated site',
  PRIMARY KEY (case_id, location_slug)
);

CREATE TABLE IF NOT EXISTS people (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  full_name text NOT NULL,
  documented_role text NOT NULL,
  biography_en text NOT NULL,
  biography_hi text,
  biography_sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_demo_fixture boolean NOT NULL DEFAULT false,
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS people_name_trgm_idx ON people USING gin (full_name gin_trgm_ops);

CREATE TABLE IF NOT EXISTS case_people (
  case_id text NOT NULL REFERENCES cases(case_id) ON DELETE RESTRICT,
  person_id text NOT NULL REFERENCES people(id) ON DELETE RESTRICT,
  role text NOT NULL,
  PRIMARY KEY (case_id, person_id)
);

CREATE TABLE IF NOT EXISTS sources (
  id text PRIMARY KEY,
  case_id text NOT NULL REFERENCES cases(case_id) ON DELETE RESTRICT,
  citation_number integer NOT NULL,
  title text NOT NULL,
  publisher text NOT NULL,
  source_type text NOT NULL,
  credibility text NOT NULL,
  published_date text,
  url text,
  access_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS sources_case_citation_uq ON sources(case_id, citation_number);

CREATE TABLE IF NOT EXISTS documents (
  id text PRIMARY KEY,
  title text NOT NULL,
  document_type text NOT NULL,
  issuing_authority text NOT NULL,
  published_date text,
  external_url text NOT NULL,
  access_limitation text,
  attribution text NOT NULL,
  case_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  state_slugs jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_demo_fixture boolean NOT NULL DEFAULT false,
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS timeline_branches (
  id text PRIMARY KEY,
  case_id text NOT NULL REFERENCES cases(case_id) ON DELETE RESTRICT,
  key text NOT NULL,
  label_en text NOT NULL,
  label_hi text,
  description text NOT NULL,
  is_main boolean NOT NULL DEFAULT false,
  color_token text NOT NULL DEFAULT 'indigo',
  parent_branch_key text,
  split_from_event_id text,
  rejoin_to_event_id text
);
CREATE UNIQUE INDEX IF NOT EXISTS timeline_branch_case_key_uq ON timeline_branches(case_id, key);

CREATE TABLE IF NOT EXISTS timeline_events (
  id text PRIMARY KEY,
  case_id text NOT NULL REFERENCES cases(case_id) ON DELETE RESTRICT,
  branch_key text NOT NULL DEFAULT 'main',
  parent_event_id text,
  sort_order integer NOT NULL DEFAULT 0,
  event_date text,
  end_date text,
  date_precision text NOT NULL DEFAULT 'exact',
  display_date text NOT NULL,
  year integer,
  title_en text NOT NULL,
  title_hi text,
  summary_en text NOT NULL,
  summary_hi text,
  details_en text NOT NULL,
  details_hi text,
  event_type text NOT NULL,
  claim_type text NOT NULL DEFAULT 'verified_fact',
  location_slug text,
  location_label text,
  people_names jsonb NOT NULL DEFAULT '[]'::jsonb,
  organisations jsonb NOT NULL DEFAULT '[]'::jsonb,
  source_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  document_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  media_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  status_relevance text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS timeline_events_case_idx ON timeline_events(case_id, sort_order);

CREATE TABLE IF NOT EXISTS case_status_history (
  id text PRIMARY KEY,
  case_id text NOT NULL REFERENCES cases(case_id) ON DELETE RESTRICT,
  status text NOT NULL,
  effective_date text NOT NULL,
  explanation text NOT NULL,
  source_ref text,
  event_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS case_versions (
  id text PRIMARY KEY,
  case_id text NOT NULL REFERENCES cases(case_id) ON DELETE RESTRICT,
  version integer NOT NULL,
  summary text NOT NULL,
  reason text NOT NULL,
  source_ref text,
  snapshot_json jsonb NOT NULL,
  changed_by text NOT NULL,
  is_public_change_log boolean NOT NULL DEFAULT true,
  changed_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS case_relationships (
  id text PRIMARY KEY,
  source_case_id text NOT NULL REFERENCES cases(case_id) ON DELETE RESTRICT,
  target_case_id text NOT NULL REFERENCES cases(case_id) ON DELETE RESTRICT,
  basis text NOT NULL,
  explanation text NOT NULL,
  is_curated boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS case_rel_source_idx ON case_relationships(source_case_id);

CREATE TABLE IF NOT EXISTS public_submissions (
  id text PRIMARY KEY,
  submission_type text NOT NULL,
  related_case_id text,
  subject text NOT NULL,
  summary text NOT NULL,
  external_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  submitter_contact text,
  rights_confirmed boolean NOT NULL DEFAULT false,
  consent_given boolean NOT NULL DEFAULT false,
  moderation_status text NOT NULL DEFAULT 'pending',
  assigned_reviewer_id text REFERENCES admin_users(id),
  internal_notes text,
  decision_rationale text,
  ip_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS submission_moderation_events (
  id serial PRIMARY KEY,
  submission_id text NOT NULL REFERENCES public_submissions(id) ON DELETE RESTRICT,
  actor_id text NOT NULL,
  action text NOT NULL,
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS contact_enquiries (
  id text PRIMARY KEY,
  channel text NOT NULL,
  sender_name text,
  sender_email text,
  related_case_id text,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'received',
  ip_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS heatmap_formulas (
  version text PRIMARY KEY,
  weight_sensitivity double precision NOT NULL,
  weight_pending_cases double precision NOT NULL,
  weight_elapsed_time double precision NOT NULL,
  notes text NOT NULL,
  is_active boolean NOT NULL DEFAULT false,
  effective_date text NOT NULL,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS export_jobs (
  id text PRIMARY KEY,
  kind text NOT NULL,
  target_id text,
  status text NOT NULL DEFAULT 'queued',
  requested_by text NOT NULL,
  format text NOT NULL,
  record_count integer,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE TABLE IF NOT EXISTS faq_items (
  id text PRIMARY KEY,
  topic text NOT NULL,
  question_en text NOT NULL,
  question_hi text,
  answer_en text NOT NULL,
  answer_hi text,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS site_settings (
  key text PRIMARY KEY,
  value_json jsonb NOT NULL,
  updated_by text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS oauth_clients (
  client_id text PRIMARY KEY,
  client_name text NOT NULL,
  provider_label text NOT NULL DEFAULT 'Custom Agent',
  client_secret_hash text,
  redirect_uris jsonb NOT NULL,
  allowed_scopes jsonb NOT NULL,
  is_confidential boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS oauth_auth_codes (
  code_hash text PRIMARY KEY,
  client_id text NOT NULL REFERENCES oauth_clients(client_id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  redirect_uri text NOT NULL,
  scope text NOT NULL,
  resource text NOT NULL,
  code_challenge text NOT NULL,
  code_challenge_method text NOT NULL DEFAULT 'S256',
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS oauth_access_tokens (
  id text PRIMARY KEY,
  token_hash text NOT NULL UNIQUE,
  client_id text NOT NULL REFERENCES oauth_clients(client_id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  scopes jsonb NOT NULL,
  resource text NOT NULL,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  last_used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS oauth_refresh_tokens (
  id text PRIMARY KEY,
  token_hash text NOT NULL UNIQUE,
  access_token_id text NOT NULL REFERENCES oauth_access_tokens(id) ON DELETE CASCADE,
  client_id text NOT NULL REFERENCES oauth_clients(client_id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  scopes jsonb NOT NULL,
  resource text NOT NULL,
  expires_at timestamptz NOT NULL,
  rotated_to_id text,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS mcp_api_keys (
  id text PRIMARY KEY,
  name text NOT NULL,
  provider_label text NOT NULL DEFAULT 'Custom Agent',
  key_prefix text NOT NULL,
  key_hash text NOT NULL UNIQUE,
  scopes jsonb NOT NULL,
  allowed_case_ids jsonb,
  read_only boolean NOT NULL DEFAULT true,
  rate_limit_per_minute integer NOT NULL DEFAULT 60,
  max_export_size integer NOT NULL DEFAULT 50,
  status text NOT NULL DEFAULT 'active',
  created_by text NOT NULL,
  expires_at timestamptz,
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS mcp_approvals (
  id text PRIMARY KEY,
  tool_name text NOT NULL,
  risk_tier integer NOT NULL,
  actor_type text NOT NULL,
  client_id text NOT NULL,
  target_entity text NOT NULL,
  payload_hash text NOT NULL,
  payload_summary jsonb NOT NULL,
  diff_preview text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  decided_by text,
  decision_note text,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS mcp_idempotency_keys (
  key text PRIMARY KEY,
  client_id text NOT NULL,
  tool_name text NOT NULL,
  response_json jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_events (
  id serial PRIMARY KEY,
  correlation_id text NOT NULL,
  actor_id text NOT NULL,
  actor_type text NOT NULL,
  client_id text,
  action text NOT NULL,
  target_entity text NOT NULL,
  target_id text,
  outcome text NOT NULL,
  approval_id text,
  summary_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_hash text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_events_created_idx ON audit_events(created_at);

-- Immutability triggers: permanent Case ID and issued QR payload cannot be altered.
CREATE OR REPLACE FUNCTION enforce_case_identity_immutability()
RETURNS trigger AS $$
BEGIN
  IF NEW.case_id <> OLD.case_id THEN
    RAISE EXCEPTION 'Permanent case_id is immutable and cannot be changed';
  END IF;
  IF NEW.qr_payload <> OLD.qr_payload THEN
    RAISE EXCEPTION 'Issued qr_payload is immutable and cannot be changed';
  END IF;
  IF NEW.qr_issued_at <> OLD.qr_issued_at THEN
    RAISE EXCEPTION 'qr_issued_at is immutable once issued';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_cases_identity_immutable ON cases;
CREATE TRIGGER trg_cases_identity_immutable
  BEFORE UPDATE ON cases
  FOR EACH ROW
  EXECUTE FUNCTION enforce_case_identity_immutability();

-- Append-only audit log enforcement.
CREATE OR REPLACE FUNCTION enforce_audit_append_only()
RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_events is append-only; % operations are prohibited', TG_OP;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_no_update ON audit_events;
CREATE TRIGGER trg_audit_no_update
  BEFORE UPDATE OR DELETE ON audit_events
  FOR EACH ROW
  EXECUTE FUNCTION enforce_audit_append_only();

-- Automatically reserve every issued Case ID so it can never be recycled.
CREATE OR REPLACE FUNCTION reserve_issued_case_id()
RETURNS trigger AS $$
BEGIN
  INSERT INTO reserved_case_ids (case_id, reason)
  VALUES (NEW.case_id, 'issued')
  ON CONFLICT (case_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_cases_reserve_id ON cases;
CREATE TRIGGER trg_cases_reserve_id
  AFTER INSERT ON cases
  FOR EACH ROW
  EXECUTE FUNCTION reserve_issued_case_id();
