CREATE TYPE "public"."admin_role" AS ENUM('owner', 'administrator', 'editor', 'researcher', 'reviewer', 'auditor');--> statement-breakpoint
CREATE TYPE "public"."change_kind" AS ENUM('initial_publication', 'update', 'correction', 'status_change');--> statement-breakpoint
CREATE TYPE "public"."claim_status" AS ENUM('confirmed', 'alleged', 'disputed');--> statement-breakpoint
CREATE TYPE "public"."confidence_state" AS ENUM('verified', 'reported', 'alleged', 'disputed', 'unverified');--> statement-breakpoint
CREATE TYPE "public"."credibility_label" AS ENUM('official', 'primary_source', 'independent_reporting', 'unverified');--> statement-breakpoint
CREATE TYPE "public"."date_precision" AS ENUM('exact', 'month', 'year', 'approximate', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."export_status" AS ENUM('queued', 'running', 'complete', 'failed');--> statement-breakpoint
CREATE TYPE "public"."location_kind" AS ENUM('state', 'district', 'city', 'place');--> statement-breakpoint
CREATE TYPE "public"."mcp_auth_type" AS ENUM('api_key', 'oauth');--> statement-breakpoint
CREATE TYPE "public"."mcp_client_status" AS ENUM('active', 'suspended', 'revoked');--> statement-breakpoint
CREATE TYPE "public"."media_kind" AS ENUM('photograph', 'video', 'map', 'document_scan', 'illustration');--> statement-breakpoint
CREATE TYPE "public"."relation_kind" AS ENUM('curated', 'inferred');--> statement-breakpoint
CREATE TYPE "public"."sensitivity_level" AS ENUM('low', 'medium', 'high');--> statement-breakpoint
CREATE TYPE "public"."source_type" AS ENUM('court_record', 'government_report', 'primary_source', 'newspaper', 'independent_reporting', 'witness_statement', 'other');--> statement-breakpoint
CREATE TYPE "public"."status_kind" AS ENUM('ongoing', 'unresolved', 'concluded', 'under_review', 'other');--> statement-breakpoint
CREATE TYPE "public"."submission_kind" AS ENUM('case_suggestion', 'correction', 'document', 'media', 'general', 'media_enquiry');--> statement-breakpoint
CREATE TYPE "public"."submission_status" AS ENUM('new', 'in_review', 'clarification', 'approved', 'rejected', 'duplicate');--> statement-breakpoint
CREATE TYPE "public"."translation_status" AS ENUM('missing', 'draft', 'verified');--> statement-breakpoint
CREATE TYPE "public"."workflow_state" AS ENUM('draft', 'in_review', 'approved', 'published', 'unpublished', 'archived');--> statement-breakpoint
CREATE TABLE "admin_recovery_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"code_hash" text NOT NULL,
	"used_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "admin_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"idle_expires_at" timestamp with time zone NOT NULL,
	"absolute_expires_at" timestamp with time zone NOT NULL,
	"mfa_verified_at" timestamp with time zone,
	"ip_hash" text,
	"user_agent" text,
	"revoked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "admin_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"display_name" text NOT NULL,
	"email" text,
	"password_hash" text NOT NULL,
	"role" "admin_role" DEFAULT 'researcher' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"totp_secret_enc" text,
	"totp_confirmed_at" timestamp with time zone,
	"totp_last_counter" integer,
	"failed_login_count" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone,
	"password_changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_type" text NOT NULL,
	"actor_id" text,
	"actor_label" text,
	"action" text NOT NULL,
	"target_type" text,
	"target_id" text,
	"scope" text,
	"outcome" text DEFAULT 'success' NOT NULL,
	"metadata" jsonb,
	"ip_hash" text,
	"approval_ref" text
);
--> statement-breakpoint
CREATE TABLE "case_aliases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid NOT NULL,
	"alias" text NOT NULL,
	"locale" text DEFAULT 'en' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "case_change_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid NOT NULL,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"kind" "change_kind" DEFAULT 'update' NOT NULL,
	"summary" text NOT NULL,
	"correction_note" text,
	"is_public" boolean DEFAULT true NOT NULL,
	"actor_id" text
);
--> statement-breakpoint
CREATE TABLE "case_credits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid NOT NULL,
	"contributor_id" uuid,
	"role" text NOT NULL,
	"display_name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "case_identities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid NOT NULL,
	"permanent_id" text NOT NULL,
	"canonical_url_path" text NOT NULL,
	"short_description" text NOT NULL,
	"payload" jsonb NOT NULL,
	"payload_hash" text NOT NULL,
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL,
	"issued_by" text
);
--> statement-breakpoint
CREATE TABLE "case_locations" (
	"case_id" uuid NOT NULL,
	"location_id" uuid NOT NULL,
	"role_en" text,
	"note" text,
	CONSTRAINT "case_locations_case_id_location_id_pk" PRIMARY KEY("case_id","location_id")
);
--> statement-breakpoint
CREATE TABLE "case_official_ids" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid NOT NULL,
	"authority" text NOT NULL,
	"identifier" text NOT NULL,
	"kind" text DEFAULT 'other' NOT NULL,
	"url" text
);
--> statement-breakpoint
CREATE TABLE "case_organisations" (
	"case_id" uuid NOT NULL,
	"organisation_id" uuid NOT NULL,
	"role_en" text NOT NULL,
	"claim_status" "claim_status" DEFAULT 'confirmed' NOT NULL,
	CONSTRAINT "case_organisations_case_id_organisation_id_role_en_pk" PRIMARY KEY("case_id","organisation_id","role_en")
);
--> statement-breakpoint
CREATE TABLE "case_people" (
	"case_id" uuid NOT NULL,
	"person_id" uuid NOT NULL,
	"role_en" text NOT NULL,
	"role_hi" text,
	"claim_status" "claim_status" DEFAULT 'confirmed' NOT NULL,
	"notes" text,
	CONSTRAINT "case_people_case_id_person_id_role_en_pk" PRIMARY KEY("case_id","person_id","role_en")
);
--> statement-breakpoint
CREATE TABLE "case_status_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid NOT NULL,
	"status_id" uuid NOT NULL,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"explanation" text NOT NULL,
	"source_id" uuid,
	"event_id" uuid
);
--> statement-breakpoint
CREATE TABLE "case_statuses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name_en" text NOT NULL,
	"name_hi" text,
	"definition_en" text NOT NULL,
	"definition_hi" text,
	"kind" "status_kind" DEFAULT 'other' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"permanent_id" text NOT NULL,
	"title_en" text NOT NULL,
	"title_hi" text,
	"summary_en" text NOT NULL,
	"summary_hi" text,
	"body_en" text,
	"body_hi" text,
	"category_id" uuid,
	"status_id" uuid,
	"sensitivity" "sensitivity_level" DEFAULT 'low' NOT NULL,
	"priority_score" numeric(6, 2) DEFAULT '0' NOT NULL,
	"cover_image_url" text,
	"cover_image_alt" text,
	"cover_image_credit" text,
	"cover_is_illustrative" boolean DEFAULT true NOT NULL,
	"started_on" date,
	"last_event_on" date,
	"last_editorial_update" timestamp with time zone,
	"workflow_state" "workflow_state" DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"translation_status" "translation_status" DEFAULT 'missing' NOT NULL,
	"seo_title" text,
	"seo_description" text,
	"noindex" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cases_permanent_id_format" CHECK ("cases"."permanent_id" ~ '^#UI[0-9]{2}[A-Z]{2}[0-9]{2}$')
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name_en" text NOT NULL,
	"name_hi" text,
	"description_en" text,
	"description_hi" text,
	"illustration" text DEFAULT 'chakra' NOT NULL,
	"accent" text DEFAULT 'saffron' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "citations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid NOT NULL,
	"source_id" uuid NOT NULL,
	"event_id" uuid,
	"locator" text,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "contributors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"display_name" text NOT NULL,
	"is_placeholder" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid,
	"title" text NOT NULL,
	"doc_type" text DEFAULT 'other' NOT NULL,
	"issuing_authority" text,
	"publisher" text,
	"external_url" text NOT NULL,
	"document_date" date,
	"accessed_on" date,
	"location_id" uuid,
	"link_status" text DEFAULT 'unchecked' NOT NULL,
	"link_checked_at" timestamp with time zone,
	"is_public" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "documents_external_only" CHECK ("documents"."external_url" ~* '^https?://')
);
--> statement-breakpoint
CREATE TABLE "event_locations" (
	"event_id" uuid NOT NULL,
	"location_id" uuid NOT NULL,
	"note" text,
	CONSTRAINT "event_locations_event_id_location_id_pk" PRIMARY KEY("event_id","location_id")
);
--> statement-breakpoint
CREATE TABLE "event_people" (
	"event_id" uuid NOT NULL,
	"person_id" uuid NOT NULL,
	"role_en" text,
	CONSTRAINT "event_people_event_id_person_id_pk" PRIMARY KEY("event_id","person_id")
);
--> statement-breakpoint
CREATE TABLE "event_relations" (
	"from_event_id" uuid NOT NULL,
	"to_event_id" uuid NOT NULL,
	"kind" text DEFAULT 'related' NOT NULL,
	CONSTRAINT "event_relations_from_event_id_to_event_id_kind_pk" PRIMARY KEY("from_event_id","to_event_id","kind")
);
--> statement-breakpoint
CREATE TABLE "export_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid,
	"kind" text DEFAULT 'case_pdf' NOT NULL,
	"status" "export_status" DEFAULT 'queued' NOT NULL,
	"requested_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"byte_size" integer,
	"sha256" text,
	"case_version" integer,
	"error_code" text
);
--> statement-breakpoint
CREATE TABLE "faq_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topic" text NOT NULL,
	"question_en" text NOT NULL,
	"answer_en" text NOT NULL,
	"question_hi" text,
	"answer_hi" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "featured_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slot" text NOT NULL,
	"case_id" uuid NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name_en" text NOT NULL,
	"name_hi" text,
	"kind" "location_kind" NOT NULL,
	"parent_id" uuid,
	"state_code" text,
	"latitude" double precision,
	"longitude" double precision,
	"summary_en" text,
	"summary_hi" text
);
--> statement-breakpoint
CREATE TABLE "mcp_activity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"client_id" uuid,
	"credential_id" text,
	"tool_name" text NOT NULL,
	"scope" text,
	"outcome" text NOT NULL,
	"error_code" text,
	"duration_ms" integer,
	"argument_keys" text
);
--> statement-breakpoint
CREATE TABLE "mcp_api_keys" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"label" text NOT NULL,
	"key_prefix" text NOT NULL,
	"key_hash" text NOT NULL,
	"scopes" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone,
	"last_used_at" timestamp with time zone,
	"revoked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "mcp_clients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"provider" text DEFAULT 'generic' NOT NULL,
	"auth_type" "mcp_auth_type" NOT NULL,
	"scopes" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"status" "mcp_client_status" DEFAULT 'active' NOT NULL,
	"ip_allowlist" text[],
	"notes" text,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_used_at" timestamp with time zone,
	"revoked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "media_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid,
	"event_id" uuid,
	"url" text NOT NULL,
	"kind" "media_kind" DEFAULT 'illustration' NOT NULL,
	"alt_en" text NOT NULL,
	"caption_en" text,
	"credit" text,
	"rights_note" text,
	"provenance" text,
	"is_illustrative" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "oauth_authorization_codes" (
	"code_hash" text PRIMARY KEY NOT NULL,
	"client_id" text NOT NULL,
	"user_id" uuid,
	"redirect_uri" text NOT NULL,
	"code_challenge" text NOT NULL,
	"scopes" text[] NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "oauth_clients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" text NOT NULL,
	"client_name" text NOT NULL,
	"redirect_uris" text[] NOT NULL,
	"scopes" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"token_endpoint_auth_method" text DEFAULT 'none' NOT NULL,
	"is_dynamic" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "oauth_consents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" text NOT NULL,
	"user_id" uuid NOT NULL,
	"scopes" text[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "oauth_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"grant_type" text NOT NULL,
	"access_token_hash" text NOT NULL,
	"refresh_token_hash" text,
	"client_id" text NOT NULL,
	"user_id" uuid,
	"scopes" text[] NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"refresh_expires_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"rotated_from" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organisations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"kind" text DEFAULT 'other' NOT NULL,
	"website_url" text,
	"summary_en" text
);
--> statement-breakpoint
CREATE TABLE "people" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name_en" text NOT NULL,
	"name_hi" text,
	"aliases" text,
	"summary_en" text,
	"bio_en" text,
	"bio_hi" text,
	"is_published" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "related_cases" (
	"case_id" uuid NOT NULL,
	"related_case_id" uuid NOT NULL,
	"kind" "relation_kind" DEFAULT 'inferred' NOT NULL,
	"reason" text,
	CONSTRAINT "related_cases_case_id_related_case_id_pk" PRIMARY KEY("case_id","related_case_id")
);
--> statement-breakpoint
CREATE TABLE "site_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text
);
--> statement-breakpoint
CREATE TABLE "sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid,
	"title" text NOT NULL,
	"source_type" "source_type" DEFAULT 'other' NOT NULL,
	"credibility" "credibility_label" DEFAULT 'unverified' NOT NULL,
	"publisher" text,
	"url" text,
	"published_on" date,
	"accessed_on" date,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference" text NOT NULL,
	"kind" "submission_kind" NOT NULL,
	"name" text,
	"email" text,
	"message" text NOT NULL,
	"case_reference" text,
	"supporting_url" text,
	"consent_rights" boolean DEFAULT false NOT NULL,
	"consent_privacy" boolean DEFAULT false NOT NULL,
	"status" "submission_status" DEFAULT 'new' NOT NULL,
	"reviewer_notes" text,
	"reviewed_by" text,
	"reviewed_at" timestamp with time zone,
	"ip_hash" text,
	"user_agent_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "timeline_branches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid NOT NULL,
	"parent_branch_id" uuid,
	"label_en" text NOT NULL,
	"label_hi" text,
	"kind" text DEFAULT 'parallel' NOT NULL,
	"description_en" text,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "timeline_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid NOT NULL,
	"branch_id" uuid,
	"event_date" date,
	"date_end" date,
	"date_precision" date_precision DEFAULT 'exact' NOT NULL,
	"date_label" text,
	"title_en" text NOT NULL,
	"title_hi" text,
	"description_en" text NOT NULL,
	"description_hi" text,
	"event_type" text DEFAULT 'development' NOT NULL,
	"confidence" "confidence_state" DEFAULT 'reported' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_public" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "timeline_highlights" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"year" integer NOT NULL,
	"label_en" text NOT NULL,
	"label_hi" text,
	"case_id" uuid,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "yearly_overviews" (
	"year" integer PRIMARY KEY NOT NULL,
	"intro_en" text NOT NULL,
	"intro_hi" text
);
--> statement-breakpoint
ALTER TABLE "admin_recovery_codes" ADD CONSTRAINT "admin_recovery_codes_user_id_admin_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_sessions" ADD CONSTRAINT "admin_sessions_user_id_admin_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_aliases" ADD CONSTRAINT "case_aliases_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_change_log" ADD CONSTRAINT "case_change_log_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_credits" ADD CONSTRAINT "case_credits_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_credits" ADD CONSTRAINT "case_credits_contributor_id_contributors_id_fk" FOREIGN KEY ("contributor_id") REFERENCES "public"."contributors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_identities" ADD CONSTRAINT "case_identities_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_locations" ADD CONSTRAINT "case_locations_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_locations" ADD CONSTRAINT "case_locations_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_official_ids" ADD CONSTRAINT "case_official_ids_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_organisations" ADD CONSTRAINT "case_organisations_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_organisations" ADD CONSTRAINT "case_organisations_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."organisations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_people" ADD CONSTRAINT "case_people_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_people" ADD CONSTRAINT "case_people_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_status_history" ADD CONSTRAINT "case_status_history_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_status_history" ADD CONSTRAINT "case_status_history_status_id_case_statuses_id_fk" FOREIGN KEY ("status_id") REFERENCES "public"."case_statuses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cases" ADD CONSTRAINT "cases_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cases" ADD CONSTRAINT "cases_status_id_case_statuses_id_fk" FOREIGN KEY ("status_id") REFERENCES "public"."case_statuses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "citations" ADD CONSTRAINT "citations_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "citations" ADD CONSTRAINT "citations_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "citations" ADD CONSTRAINT "citations_event_id_timeline_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."timeline_events"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_locations" ADD CONSTRAINT "event_locations_event_id_timeline_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."timeline_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_locations" ADD CONSTRAINT "event_locations_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_people" ADD CONSTRAINT "event_people_event_id_timeline_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."timeline_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_people" ADD CONSTRAINT "event_people_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_relations" ADD CONSTRAINT "event_relations_from_event_id_timeline_events_id_fk" FOREIGN KEY ("from_event_id") REFERENCES "public"."timeline_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_relations" ADD CONSTRAINT "event_relations_to_event_id_timeline_events_id_fk" FOREIGN KEY ("to_event_id") REFERENCES "public"."timeline_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "export_jobs" ADD CONSTRAINT "export_jobs_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "featured_items" ADD CONSTRAINT "featured_items_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mcp_activity" ADD CONSTRAINT "mcp_activity_client_id_mcp_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."mcp_clients"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mcp_api_keys" ADD CONSTRAINT "mcp_api_keys_client_id_mcp_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."mcp_clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_event_id_timeline_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."timeline_events"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oauth_authorization_codes" ADD CONSTRAINT "oauth_authorization_codes_user_id_admin_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oauth_consents" ADD CONSTRAINT "oauth_consents_user_id_admin_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oauth_tokens" ADD CONSTRAINT "oauth_tokens_user_id_admin_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "related_cases" ADD CONSTRAINT "related_cases_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "related_cases" ADD CONSTRAINT "related_cases_related_case_id_cases_id_fk" FOREIGN KEY ("related_case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sources" ADD CONSTRAINT "sources_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timeline_branches" ADD CONSTRAINT "timeline_branches_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timeline_events" ADD CONSTRAINT "timeline_events_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timeline_events" ADD CONSTRAINT "timeline_events_branch_id_timeline_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."timeline_branches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timeline_highlights" ADD CONSTRAINT "timeline_highlights_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_recovery_codes_user_idx" ON "admin_recovery_codes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "admin_sessions_user_idx" ON "admin_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "admin_users_username_key" ON "admin_users" USING btree ("username");--> statement-breakpoint
CREATE INDEX "audit_log_created_idx" ON "audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "audit_log_actor_idx" ON "audit_log" USING btree ("actor_type","actor_id");--> statement-breakpoint
CREATE INDEX "audit_log_action_idx" ON "audit_log" USING btree ("action");--> statement-breakpoint
CREATE INDEX "case_aliases_case_idx" ON "case_aliases" USING btree ("case_id");--> statement-breakpoint
CREATE INDEX "case_aliases_alias_idx" ON "case_aliases" USING btree ("alias");--> statement-breakpoint
CREATE INDEX "case_change_log_case_idx" ON "case_change_log" USING btree ("case_id");--> statement-breakpoint
CREATE INDEX "case_credits_case_idx" ON "case_credits" USING btree ("case_id");--> statement-breakpoint
CREATE UNIQUE INDEX "case_identities_case_key" ON "case_identities" USING btree ("case_id");--> statement-breakpoint
CREATE UNIQUE INDEX "case_identities_permanent_key" ON "case_identities" USING btree ("permanent_id");--> statement-breakpoint
CREATE INDEX "case_locations_location_idx" ON "case_locations" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "case_official_ids_case_idx" ON "case_official_ids" USING btree ("case_id");--> statement-breakpoint
CREATE INDEX "case_status_history_case_idx" ON "case_status_history" USING btree ("case_id");--> statement-breakpoint
CREATE UNIQUE INDEX "case_statuses_slug_key" ON "case_statuses" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "cases_permanent_id_key" ON "cases" USING btree ("permanent_id");--> statement-breakpoint
CREATE INDEX "cases_status_idx" ON "cases" USING btree ("status_id");--> statement-breakpoint
CREATE INDEX "cases_category_idx" ON "cases" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "cases_workflow_idx" ON "cases" USING btree ("workflow_state");--> statement-breakpoint
CREATE INDEX "cases_started_on_idx" ON "cases" USING btree ("started_on");--> statement-breakpoint
CREATE UNIQUE INDEX "categories_slug_key" ON "categories" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "citations_case_idx" ON "citations" USING btree ("case_id");--> statement-breakpoint
CREATE INDEX "citations_event_idx" ON "citations" USING btree ("event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "contributors_slug_key" ON "contributors" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "documents_case_idx" ON "documents" USING btree ("case_id");--> statement-breakpoint
CREATE INDEX "documents_type_idx" ON "documents" USING btree ("doc_type");--> statement-breakpoint
CREATE INDEX "export_jobs_case_idx" ON "export_jobs" USING btree ("case_id");--> statement-breakpoint
CREATE INDEX "faq_entries_topic_idx" ON "faq_entries" USING btree ("topic");--> statement-breakpoint
CREATE INDEX "featured_items_slot_idx" ON "featured_items" USING btree ("slot");--> statement-breakpoint
CREATE UNIQUE INDEX "locations_slug_key" ON "locations" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "locations_state_code_idx" ON "locations" USING btree ("state_code");--> statement-breakpoint
CREATE INDEX "locations_parent_idx" ON "locations" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "mcp_activity_created_idx" ON "mcp_activity" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "mcp_activity_client_idx" ON "mcp_activity" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "mcp_api_keys_client_idx" ON "mcp_api_keys" USING btree ("client_id");--> statement-breakpoint
CREATE UNIQUE INDEX "mcp_api_keys_hash_key" ON "mcp_api_keys" USING btree ("key_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "mcp_clients_slug_key" ON "mcp_clients" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "media_assets_case_idx" ON "media_assets" USING btree ("case_id");--> statement-breakpoint
CREATE INDEX "media_assets_event_idx" ON "media_assets" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "oauth_auth_codes_client_idx" ON "oauth_authorization_codes" USING btree ("client_id");--> statement-breakpoint
CREATE UNIQUE INDEX "oauth_clients_client_id_key" ON "oauth_clients" USING btree ("client_id");--> statement-breakpoint
CREATE UNIQUE INDEX "oauth_consents_client_user_key" ON "oauth_consents" USING btree ("client_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "oauth_tokens_access_key" ON "oauth_tokens" USING btree ("access_token_hash");--> statement-breakpoint
CREATE INDEX "oauth_tokens_client_idx" ON "oauth_tokens" USING btree ("client_id");--> statement-breakpoint
CREATE UNIQUE INDEX "organisations_slug_key" ON "organisations" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "people_slug_key" ON "people" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "sources_case_idx" ON "sources" USING btree ("case_id");--> statement-breakpoint
CREATE UNIQUE INDEX "submissions_reference_key" ON "submissions" USING btree ("reference");--> statement-breakpoint
CREATE INDEX "submissions_status_idx" ON "submissions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "timeline_branches_case_idx" ON "timeline_branches" USING btree ("case_id");--> statement-breakpoint
CREATE INDEX "timeline_events_case_idx" ON "timeline_events" USING btree ("case_id");--> statement-breakpoint
CREATE INDEX "timeline_events_date_idx" ON "timeline_events" USING btree ("event_date");--> statement-breakpoint
CREATE INDEX "timeline_events_branch_idx" ON "timeline_events" USING btree ("branch_id");--> statement-breakpoint
CREATE INDEX "timeline_highlights_year_idx" ON "timeline_highlights" USING btree ("year");