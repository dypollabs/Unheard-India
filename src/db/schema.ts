/**
 * Unheard India — authoritative relational schema (Drizzle ORM / PostgreSQL).
 *
 * Migrations are generated from this file into ./drizzle and applied in order
 * by the migration runner (src/db/migrate.ts). A second, hand-authored SQL
 * migration adds extensions, full-text/trigram indexes, immutability triggers
 * and append-only protections that are outside Drizzle's declarative surface.
 *
 * Conventions
 *  - snake_case in the database, camelCase in TypeScript.
 *  - Everything the public can read is gated on `published = true`.
 *  - Permanent identity records (case_identities) and audit_log are protected
 *    against UPDATE/DELETE by database triggers, not only by application code.
 */
import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ enums */

export const sensitivityEnum = pgEnum("sensitivity_level", ["low", "medium", "high"]);
export const workflowEnum = pgEnum("workflow_state", [
  "draft",
  "in_review",
  "approved",
  "published",
  "unpublished",
  "archived",
]);
export const statusKindEnum = pgEnum("status_kind", [
  "ongoing",
  "unresolved",
  "concluded",
  "under_review",
  "other",
]);
export const translationStatusEnum = pgEnum("translation_status", [
  "missing",
  "draft",
  "verified",
]);
export const claimStatusEnum = pgEnum("claim_status", ["confirmed", "alleged", "disputed"]);
export const datePrecisionEnum = pgEnum("date_precision", [
  "exact",
  "month",
  "year",
  "approximate",
  "unknown",
]);
export const confidenceEnum = pgEnum("confidence_state", [
  "verified",
  "reported",
  "alleged",
  "disputed",
  "unverified",
]);
export const sourceTypeEnum = pgEnum("source_type", [
  "court_record",
  "government_report",
  "primary_source",
  "newspaper",
  "independent_reporting",
  "witness_statement",
  "other",
]);
export const credibilityEnum = pgEnum("credibility_label", [
  "official",
  "primary_source",
  "independent_reporting",
  "unverified",
]);
export const relationKindEnum = pgEnum("relation_kind", ["curated", "inferred"]);
export const submissionKindEnum = pgEnum("submission_kind", [
  "case_suggestion",
  "correction",
  "document",
  "media",
  "general",
  "media_enquiry",
]);
export const submissionStatusEnum = pgEnum("submission_status", [
  "new",
  "in_review",
  "clarification",
  "approved",
  "rejected",
  "duplicate",
]);
export const adminRoleEnum = pgEnum("admin_role", [
  "owner",
  "administrator",
  "editor",
  "researcher",
  "reviewer",
  "auditor",
]);
export const mcpAuthTypeEnum = pgEnum("mcp_auth_type", ["api_key", "oauth"]);
export const mcpStatusEnum = pgEnum("mcp_client_status", ["active", "suspended", "revoked"]);
export const changeKindEnum = pgEnum("change_kind", [
  "initial_publication",
  "update",
  "correction",
  "status_change",
]);
export const exportStatusEnum = pgEnum("export_status", [
  "queued",
  "running",
  "complete",
  "failed",
]);
export const locationKindEnum = pgEnum("location_kind", ["state", "district", "city", "place"]);
export const mediaKindEnum = pgEnum("media_kind", ["photograph", "video", "map", "document_scan", "illustration"]);

/* --------------------------------------------------------------- taxonomy */

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    nameEn: text("name_en").notNull(),
    nameHi: text("name_hi"),
    descriptionEn: text("description_en"),
    descriptionHi: text("description_hi"),
    /** Key understood by the category illustration component. */
    illustration: text("illustration").notNull().default("chakra"),
    accent: text("accent").notNull().default("saffron"),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("categories_slug_key").on(t.slug)],
);

export const caseStatuses = pgTable(
  "case_statuses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    nameEn: text("name_en").notNull(),
    nameHi: text("name_hi"),
    /** Public definition — always shown next to the label on status pages. */
    definitionEn: text("definition_en").notNull(),
    definitionHi: text("definition_hi"),
    kind: statusKindEnum("kind").notNull().default("other"),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
  },
  (t) => [uniqueIndex("case_statuses_slug_key").on(t.slug)],
);

/* -------------------------------------------------------------- geography */

export const locations = pgTable(
  "locations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    nameEn: text("name_en").notNull(),
    nameHi: text("name_hi"),
    kind: locationKindEnum("kind").notNull(),
    parentId: uuid("parent_id"),
    /** ISO 3166-2:IN subdivision code, e.g. IN-MH. Present on states. */
    stateCode: text("state_code"),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    summaryEn: text("summary_en"),
    summaryHi: text("summary_hi"),
  },
  (t) => [
    uniqueIndex("locations_slug_key").on(t.slug),
    index("locations_state_code_idx").on(t.stateCode),
    index("locations_parent_idx").on(t.parentId),
  ],
);

/* ------------------------------------------------------------------ cases */

export const cases = pgTable(
  "cases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Display form of the immutable public identity, e.g. #UI42AB78. */
    permanentId: text("permanent_id").notNull(),
    titleEn: text("title_en").notNull(),
    titleHi: text("title_hi"),
    summaryEn: text("summary_en").notNull(),
    summaryHi: text("summary_hi"),
    bodyEn: text("body_en"),
    bodyHi: text("body_hi"),
    categoryId: uuid("category_id").references(() => categories.id, { onDelete: "restrict" }),
    statusId: uuid("status_id").references(() => caseStatuses.id, { onDelete: "restrict" }),
    sensitivity: sensitivityEnum("sensitivity").notNull().default("low"),
    /** Internal only. Never exposed by public APIs, PDFs or the archive sort. */
    priorityScore: numeric("priority_score", { precision: 6, scale: 2 }).notNull().default("0"),
    coverImageUrl: text("cover_image_url"),
    coverImageAlt: text("cover_image_alt"),
    coverImageCredit: text("cover_image_credit"),
    coverIsIllustrative: boolean("cover_is_illustrative").notNull().default(true),
    startedOn: date("started_on"),
    lastEventOn: date("last_event_on"),
    lastEditorialUpdate: timestamp("last_editorial_update", { withTimezone: true }),
    workflowState: workflowEnum("workflow_state").notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    translationStatus: translationStatusEnum("translation_status").notNull().default("missing"),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    noindex: boolean("noindex").notNull().default(false),
    /** True for clearly-labelled fictional demonstration records. */
    isDemo: boolean("is_demo").notNull().default(false),
    version: integer("version").notNull().default(1),
    createdBy: text("created_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("cases_permanent_id_key").on(t.permanentId),
    check("cases_permanent_id_format", sql`${t.permanentId} ~ '^#UI[0-9]{2}[A-Z]{2}[0-9]{2}$'`),
    index("cases_status_idx").on(t.statusId),
    index("cases_category_idx").on(t.categoryId),
    index("cases_workflow_idx").on(t.workflowState),
    index("cases_started_on_idx").on(t.startedOn),
  ],
);

/**
 * Issuance record for the permanent identity. The payload hash pins the exact
 * QR payload that was issued; a database trigger rejects any UPDATE to these
 * columns, so no ordinary admin endpoint (or SQL from the app role) can
 * rewrite an issued identity.
 */
export const caseIdentities = pgTable(
  "case_identities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "restrict" }),
    permanentId: text("permanent_id").notNull(),
    canonicalUrlPath: text("canonical_url_path").notNull(),
    shortDescription: text("short_description").notNull(),
    payload: jsonb("payload").notNull(),
    payloadHash: text("payload_hash").notNull(),
    issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
    issuedBy: text("issued_by"),
  },
  (t) => [
    uniqueIndex("case_identities_case_key").on(t.caseId),
    uniqueIndex("case_identities_permanent_key").on(t.permanentId),
  ],
);

export const caseAliases = pgTable(
  "case_aliases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    alias: text("alias").notNull(),
    locale: text("locale").notNull().default("en"),
  },
  (t) => [index("case_aliases_case_idx").on(t.caseId), index("case_aliases_alias_idx").on(t.alias)],
);

/** Government FIR numbers, court references and other official identifiers. */
export const caseOfficialIds = pgTable(
  "case_official_ids",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    authority: text("authority").notNull(),
    identifier: text("identifier").notNull(),
    kind: text("kind").notNull().default("other"),
    url: text("url"),
  },
  (t) => [index("case_official_ids_case_idx").on(t.caseId)],
);

export const caseStatusHistory = pgTable(
  "case_status_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    statusId: uuid("status_id")
      .notNull()
      .references(() => caseStatuses.id, { onDelete: "restrict" }),
    changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
    explanation: text("explanation").notNull(),
    sourceId: uuid("source_id"),
    eventId: uuid("event_id"),
  },
  (t) => [index("case_status_history_case_idx").on(t.caseId)],
);

/* ----------------------------------------------------------------- people */

export const people = pgTable(
  "people",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    nameEn: text("name_en").notNull(),
    nameHi: text("name_hi"),
    aliases: text("aliases"),
    summaryEn: text("summary_en"),
    bioEn: text("bio_en"),
    bioHi: text("bio_hi"),
    isPublished: boolean("is_published").notNull().default(false),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("people_slug_key").on(t.slug)],
);

export const casePeople = pgTable(
  "case_people",
  {
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    personId: uuid("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    roleEn: text("role_en").notNull(),
    roleHi: text("role_hi"),
    claimStatus: claimStatusEnum("claim_status").notNull().default("confirmed"),
    notes: text("notes"),
  },
  (t) => [primaryKey({ columns: [t.caseId, t.personId, t.roleEn] })],
);

export const organisations = pgTable(
  "organisations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    kind: text("kind").notNull().default("other"),
    websiteUrl: text("website_url"),
    summaryEn: text("summary_en"),
  },
  (t) => [uniqueIndex("organisations_slug_key").on(t.slug)],
);

export const caseOrganisations = pgTable(
  "case_organisations",
  {
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    roleEn: text("role_en").notNull(),
    claimStatus: claimStatusEnum("claim_status").notNull().default("confirmed"),
  },
  (t) => [primaryKey({ columns: [t.caseId, t.organisationId, t.roleEn] })],
);

export const caseLocations = pgTable(
  "case_locations",
  {
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    roleEn: text("role_en"),
    note: text("note"),
  },
  (t) => [primaryKey({ columns: [t.caseId, t.locationId] }), index("case_locations_location_idx").on(t.locationId)],
);

/* --------------------------------------------------------------- timeline */

export const timelineBranches = pgTable(
  "timeline_branches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    parentBranchId: uuid("parent_branch_id"),
    labelEn: text("label_en").notNull(),
    labelHi: text("label_hi"),
    /** main | proceeding | investigation | theory | parallel */
    kind: text("kind").notNull().default("parallel"),
    descriptionEn: text("description_en"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("timeline_branches_case_idx").on(t.caseId)],
);

export const timelineEvents = pgTable(
  "timeline_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id").references(() => timelineBranches.id, { onDelete: "set null" }),
    eventDate: date("event_date"),
    dateEnd: date("date_end"),
    datePrecision: datePrecisionEnum("date_precision").notNull().default("exact"),
    /** Human-readable date as documented, e.g. "c. 1984" or "date unknown". */
    dateLabel: text("date_label"),
    titleEn: text("title_en").notNull(),
    titleHi: text("title_hi"),
    descriptionEn: text("description_en").notNull(),
    descriptionHi: text("description_hi"),
    eventType: text("event_type").notNull().default("development"),
    confidence: confidenceEnum("confidence").notNull().default("reported"),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublic: boolean("is_public").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("timeline_events_case_idx").on(t.caseId),
    index("timeline_events_date_idx").on(t.eventDate),
    index("timeline_events_branch_idx").on(t.branchId),
  ],
);

export const eventPeople = pgTable(
  "event_people",
  {
    eventId: uuid("event_id")
      .notNull()
      .references(() => timelineEvents.id, { onDelete: "cascade" }),
    personId: uuid("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    roleEn: text("role_en"),
  },
  (t) => [primaryKey({ columns: [t.eventId, t.personId] })],
);

export const eventLocations = pgTable(
  "event_locations",
  {
    eventId: uuid("event_id")
      .notNull()
      .references(() => timelineEvents.id, { onDelete: "cascade" }),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    note: text("note"),
  },
  (t) => [primaryKey({ columns: [t.eventId, t.locationId] })],
);

export const eventRelations = pgTable(
  "event_relations",
  {
    fromEventId: uuid("from_event_id")
      .notNull()
      .references(() => timelineEvents.id, { onDelete: "cascade" }),
    toEventId: uuid("to_event_id")
      .notNull()
      .references(() => timelineEvents.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("related"),
  },
  (t) => [primaryKey({ columns: [t.fromEventId, t.toEventId, t.kind] })],
);

/* ---------------------------------------------------------------- sources */

export const sources = pgTable(
  "sources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id").references(() => cases.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    sourceType: sourceTypeEnum("source_type").notNull().default("other"),
    credibility: credibilityEnum("credibility").notNull().default("unverified"),
    publisher: text("publisher"),
    url: text("url"),
    publishedOn: date("published_on"),
    accessedOn: date("accessed_on"),
    note: text("note"),
  },
  (t) => [index("sources_case_idx").on(t.caseId)],
);

export const citations = pgTable(
  "citations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    eventId: uuid("event_id").references(() => timelineEvents.id, { onDelete: "set null" }),
    /** Page / paragraph / section locator inside the source. */
    locator: text("locator"),
    note: text("note"),
  },
  (t) => [index("citations_case_idx").on(t.caseId), index("citations_event_idx").on(t.eventId)],
);

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id").references(() => cases.id, { onDelete: "cascade" }),
    eventId: uuid("event_id").references(() => timelineEvents.id, { onDelete: "set null" }),
    url: text("url").notNull(),
    kind: mediaKindEnum("kind").notNull().default("illustration"),
    altEn: text("alt_en").notNull(),
    captionEn: text("caption_en"),
    credit: text("credit"),
    rightsNote: text("rights_note"),
    provenance: text("provenance"),
    isIllustrative: boolean("is_illustrative").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("media_assets_case_idx").on(t.caseId), index("media_assets_event_idx").on(t.eventId)],
);

/** Document index — metadata only. Source files are never hosted or proxied. */
export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id").references(() => cases.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    docType: text("doc_type").notNull().default("other"),
    issuingAuthority: text("issuing_authority"),
    publisher: text("publisher"),
    externalUrl: text("external_url").notNull(),
    documentDate: date("document_date"),
    accessedOn: date("accessed_on"),
    locationId: uuid("location_id").references(() => locations.id, { onDelete: "set null" }),
    linkStatus: text("link_status").notNull().default("unchecked"),
    linkCheckedAt: timestamp("link_checked_at", { withTimezone: true }),
    isPublic: boolean("is_public").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("documents_case_idx").on(t.caseId),
    index("documents_type_idx").on(t.docType),
    check("documents_external_only", sql`${t.externalUrl} ~* '^https?://'`),
  ],
);

/* ---------------------------------------------------------- relationships */

export const relatedCases = pgTable(
  "related_cases",
  {
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    relatedCaseId: uuid("related_case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    kind: relationKindEnum("kind").notNull().default("inferred"),
    reason: text("reason"),
  },
  (t) => [primaryKey({ columns: [t.caseId, t.relatedCaseId] })],
);

/* ------------------------------------------------------- editorial record */

export const caseChangeLog = pgTable(
  "case_change_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
    kind: changeKindEnum("kind").notNull().default("update"),
    summary: text("summary").notNull(),
    correctionNote: text("correction_note"),
    isPublic: boolean("is_public").notNull().default(true),
    actorId: text("actor_id"),
  },
  (t) => [index("case_change_log_case_idx").on(t.caseId)],
);

export const caseCredits = pgTable(
  "case_credits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    contributorId: uuid("contributor_id").references(() => contributors.id, { onDelete: "set null" }),
    role: text("role").notNull(),
    displayName: text("display_name").notNull(),
  },
  (t) => [index("case_credits_case_idx").on(t.caseId)],
);

export const contributors = pgTable(
  "contributors",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    displayName: text("display_name").notNull(),
    isPlaceholder: boolean("is_placeholder").notNull().default(true),
  },
  (t) => [uniqueIndex("contributors_slug_key").on(t.slug)],
);


/* ------------------------------------------------------------ submissions */

export const submissions = pgTable(
  "submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull(),
    kind: submissionKindEnum("kind").notNull(),
    name: text("name"),
    email: text("email"),
    message: text("message").notNull(),
    caseReference: text("case_reference"),
    supportingUrl: text("supporting_url"),
    consentRights: boolean("consent_rights").notNull().default(false),
    consentPrivacy: boolean("consent_privacy").notNull().default(false),
    status: submissionStatusEnum("status").notNull().default("new"),
    reviewerNotes: text("reviewer_notes"),
    reviewedBy: text("reviewed_by"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    /** Salted hash only — raw addresses are never stored. */
    ipHash: text("ip_hash"),
    userAgentHash: text("user_agent_hash"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("submissions_reference_key").on(t.reference),
    index("submissions_status_idx").on(t.status),
  ],
);

/* ---------------------------------------------------------------- site UI */

export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: text("updated_by"),
});

export const featuredItems = pgTable(
  "featured_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slot: text("slot").notNull(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
  },
  (t) => [index("featured_items_slot_idx").on(t.slot)],
);

export const timelineHighlights = pgTable(
  "timeline_highlights",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    year: integer("year").notNull(),
    labelEn: text("label_en").notNull(),
    labelHi: text("label_hi"),
    caseId: uuid("case_id").references(() => cases.id, { onDelete: "set null" }),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
  },
  (t) => [index("timeline_highlights_year_idx").on(t.year)],
);

export const yearlyOverviews = pgTable("yearly_overviews", {
  year: integer("year").primaryKey(),
  introEn: text("intro_en").notNull(),
  introHi: text("intro_hi"),
});

export const faqEntries = pgTable(
  "faq_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    topic: text("topic").notNull(),
    questionEn: text("question_en").notNull(),
    answerEn: text("answer_en").notNull(),
    questionHi: text("question_hi"),
    answerHi: text("answer_hi"),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublished: boolean("is_published").notNull().default(true),
  },
  (t) => [index("faq_entries_topic_idx").on(t.topic)],
);

/* ---------------------------------------------------- admin and security */

export const adminUsers = pgTable(
  "admin_users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    username: text("username").notNull(),
    displayName: text("display_name").notNull(),
    email: text("email"),
    passwordHash: text("password_hash").notNull(),
    role: adminRoleEnum("role").notNull().default("researcher"),
    isActive: boolean("is_active").notNull().default(true),
    /** Base32 TOTP seed, AES-256-GCM encrypted with APP_ENCRYPTION_KEY. */
    totpSecretEnc: text("totp_secret_enc"),
    totpConfirmedAt: timestamp("totp_confirmed_at", { withTimezone: true }),
    totpLastCounter: integer("totp_last_counter"),
    failedLoginCount: integer("failed_login_count").notNull().default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    passwordChangedAt: timestamp("password_changed_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("admin_users_username_key").on(t.username)],
);

export const adminRecoveryCodes = pgTable(
  "admin_recovery_codes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    codeHash: text("code_hash").notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
  },
  (t) => [index("admin_recovery_codes_user_idx").on(t.userId)],
);

export const adminSessions = pgTable(
  "admin_sessions",
  {
    /** SHA-256 of the session token; the token itself is only in the cookie. */
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    idleExpiresAt: timestamp("idle_expires_at", { withTimezone: true }).notNull(),
    absoluteExpiresAt: timestamp("absolute_expires_at", { withTimezone: true }).notNull(),
    mfaVerifiedAt: timestamp("mfa_verified_at", { withTimezone: true }),
    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [index("admin_sessions_user_idx").on(t.userId)],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    /** admin | mcp | system | public */
    actorType: text("actor_type").notNull(),
    actorId: text("actor_id"),
    actorLabel: text("actor_label"),
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    scope: text("scope"),
    outcome: text("outcome").notNull().default("success"),
    metadata: jsonb("metadata"),
    ipHash: text("ip_hash"),
    approvalRef: text("approval_ref"),
  },
  (t) => [
    index("audit_log_created_idx").on(t.createdAt),
    index("audit_log_actor_idx").on(t.actorType, t.actorId),
    index("audit_log_action_idx").on(t.action),
  ],
);

/* ---------------------------------------------------------------- MCP/OAuth */

export const mcpClients = pgTable(
  "mcp_clients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    provider: text("provider").notNull().default("generic"),
    authType: mcpAuthTypeEnum("auth_type").notNull(),
    scopes: text("scopes").array().notNull().default(sql`ARRAY[]::text[]`),
    status: mcpStatusEnum("status").notNull().default("active"),
    ipAllowlist: text("ip_allowlist").array(),
    notes: text("notes"),
    createdBy: text("created_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("mcp_clients_slug_key").on(t.slug)],
);

export const mcpApiKeys = pgTable(
  "mcp_api_keys",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => mcpClients.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    /** First characters only, so an operator can identify a key. */
    keyPrefix: text("key_prefix").notNull(),
    keyHash: text("key_hash").notNull(),
    scopes: text("scopes").array().notNull().default(sql`ARRAY[]::text[]`),
    createdBy: text("created_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [index("mcp_api_keys_client_idx").on(t.clientId), uniqueIndex("mcp_api_keys_hash_key").on(t.keyHash)],
);

export const oauthClients = pgTable(
  "oauth_clients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: text("client_id").notNull(),
    clientName: text("client_name").notNull(),
    redirectUris: text("redirect_uris").array().notNull(),
    scopes: text("scopes").array().notNull().default(sql`ARRAY[]::text[]`),
    tokenEndpointAuthMethod: text("token_endpoint_auth_method").notNull().default("none"),
    isDynamic: boolean("is_dynamic").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("oauth_clients_client_id_key").on(t.clientId)],
);

export const oauthAuthorizationCodes = pgTable(
  "oauth_authorization_codes",
  {
    codeHash: text("code_hash").primaryKey(),
    clientId: text("client_id").notNull(),
    userId: uuid("user_id").references(() => adminUsers.id, { onDelete: "cascade" }),
    redirectUri: text("redirect_uri").notNull(),
    codeChallenge: text("code_challenge").notNull(),
    scopes: text("scopes").array().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("oauth_auth_codes_client_idx").on(t.clientId)],
);

export const oauthTokens = pgTable(
  "oauth_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    grantType: text("grant_type").notNull(),
    accessTokenHash: text("access_token_hash").notNull(),
    refreshTokenHash: text("refresh_token_hash"),
    clientId: text("client_id").notNull(),
    userId: uuid("user_id").references(() => adminUsers.id, { onDelete: "cascade" }),
    scopes: text("scopes").array().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    refreshExpiresAt: timestamp("refresh_expires_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    rotatedFrom: text("rotated_from"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("oauth_tokens_access_key").on(t.accessTokenHash),
    index("oauth_tokens_client_idx").on(t.clientId),
  ],
);

export const oauthConsents = pgTable(
  "oauth_consents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: text("client_id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    scopes: text("scopes").array().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("oauth_consents_client_user_key").on(t.clientId, t.userId)],
);

export const mcpActivity = pgTable(
  "mcp_activity",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    clientId: uuid("client_id").references(() => mcpClients.id, { onDelete: "set null" }),
    credentialId: text("credential_id"),
    toolName: text("tool_name").notNull(),
    scope: text("scope"),
    outcome: text("outcome").notNull(),
    errorCode: text("error_code"),
    durationMs: integer("duration_ms"),
    argumentKeys: text("argument_keys"),
  },
  (t) => [index("mcp_activity_created_idx").on(t.createdAt), index("mcp_activity_client_idx").on(t.clientId)],
);

/* -------------------------------------------------------- jobs & exports */

export const exportJobs = pgTable(
  "export_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id").references(() => cases.id, { onDelete: "set null" }),
    kind: text("kind").notNull().default("case_pdf"),
    status: exportStatusEnum("status").notNull().default("queued"),
    requestedBy: text("requested_by").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    byteSize: integer("byte_size"),
    sha256: text("sha256"),
    /** Snapshot of the published version rendered into the file. */
    caseVersion: integer("case_version"),
    errorCode: text("error_code"),
  },
  (t) => [index("export_jobs_case_idx").on(t.caseId)],
);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull().default(0),
});

/* ------------------------------------------------------------- relations */

export const casesRelations = relations(cases, ({ one, many }) => ({
  category: one(categories, { fields: [cases.categoryId], references: [categories.id] }),
  status: one(caseStatuses, { fields: [cases.statusId], references: [caseStatuses.id] }),
  events: many(timelineEvents),
  locations: many(caseLocations),
  people: many(casePeople),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({ cases: many(cases) }));

export const caseLocationsRelations = relations(caseLocations, ({ one }) => ({
  case: one(cases, { fields: [caseLocations.caseId], references: [cases.id] }),
  location: one(locations, { fields: [caseLocations.locationId], references: [locations.id] }),
}));

export type Case = typeof cases.$inferSelect;
export type TimelineEvent = typeof timelineEvents.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type CaseStatus = typeof caseStatuses.$inferSelect;
export type Location = typeof locations.$inferSelect;
export type Person = typeof people.$inferSelect;
export type AdminUser = typeof adminUsers.$inferSelect;
export type McpClient = typeof mcpClients.$inferSelect;
export type AuditEntry = typeof auditLog.$inferSelect;

/* ------------------------------------------------------- MCP idempotency */

/**
 * Retry-safe write operations. An MCP client may send `idempotencyKey` with a
 * write tool call; replaying the same key for the same client returns the stored
 * result instead of performing the write twice. Entries are scoped per client so
 * one integration can never read another's results.
 */
export const mcpIdempotency = pgTable(
  "mcp_idempotency",
  {
    clientId: uuid("client_id")
      .notNull()
      .references(() => mcpClients.id, { onDelete: "cascade" }),
    idempotencyKey: text("idempotency_key").notNull(),
    toolName: text("tool_name").notNull(),
    result: jsonb("result").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.clientId, t.idempotencyKey] }), index("mcp_idempotency_created_idx").on(t.createdAt)],
);
