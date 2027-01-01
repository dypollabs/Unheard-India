import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  doublePrecision,
  jsonb,
  primaryKey,
  uniqueIndex,
  index,
  check,
  serial,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const adminUsers = pgTable('admin_users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  displayName: text('display_name').notNull(),
  passwordHash: text('password_hash').notNull(),
  isOwner: boolean('is_owner').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  mfaEnabled: boolean('mfa_enabled').notNull().default(false),
  mfaSecretEncrypted: text('mfa_secret_encrypted'),
  mfaConfirmedAt: timestamp('mfa_confirmed_at', { withTimezone: true }),
  failedLoginAttempts: integer('failed_login_attempts').notNull().default(0),
  lockedUntil: timestamp('locked_until', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const roles = pgTable('roles', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description').notNull(),
});

export const permissions = pgTable('permissions', {
  key: text('key').primaryKey(),
  description: text('description').notNull(),
});

export const rolePermissions = pgTable(
  'role_permissions',
  {
    roleId: text('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'cascade' }),
    permissionKey: text('permission_key')
      .notNull()
      .references(() => permissions.key, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.roleId, t.permissionKey] })],
);

export const adminUserRoles = pgTable(
  'admin_user_roles',
  {
    userId: text('user_id')
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade' }),
    roleId: text('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'cascade' }),
    grantedAt: timestamp('granted_at', { withTimezone: true }).notNull().defaultNow(),
    grantedBy: text('granted_by'),
  },
  (t) => [primaryKey({ columns: [t.userId, t.roleId] })],
);

export const adminSessions = pgTable(
  'admin_sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    mfaVerified: boolean('mfa_verified').notNull().default(false),
    reauthenticatedAt: timestamp('reauthenticated_at', { withTimezone: true }),
    csrfTokenHash: text('csrf_token_hash').notNull(),
    ipHash: text('ip_hash'),
    userAgent: text('user_agent'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('admin_sessions_user_idx').on(t.userId)],
);

export const mfaRecoveryCodes = pgTable('mfa_recovery_codes', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => adminUsers.id, { onDelete: 'cascade' }),
  codeHash: text('code_hash').notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const authRateLimits = pgTable('auth_rate_limits', {
  bucketKey: text('bucket_key').primaryKey(),
  attempts: integer('attempts').notNull().default(0),
  windowStartedAt: timestamp('window_started_at', { withTimezone: true }).notNull().defaultNow(),
  lockedUntil: timestamp('locked_until', { withTimezone: true }),
});

export const categories = pgTable('categories', {
  slug: text('slug').primaryKey(),
  nameEn: text('name_en').notNull(),
  nameHi: text('name_hi'),
  descriptionEn: text('description_en').notNull(),
  descriptionHi: text('description_hi'),
  imagePath: text('image_path').notNull(),
  accentToken: text('accent_token').notNull().default('saffron'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
});

export const locations = pgTable(
  'locations',
  {
    slug: text('slug').primaryKey(),
    name: text('name').notNull(),
    nameHi: text('name_hi'),
    kind: text('kind').notNull(),
    stateSlug: text('state_slug').notNull(),
    stateName: text('state_name').notNull(),
    districtSlug: text('district_slug'),
    districtName: text('district_name'),
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),
    isPublic: boolean('is_public').notNull().default(true),
  },
  (t) => [index('locations_state_idx').on(t.stateSlug)],
);

export const organisations = pgTable('organisations', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  kind: text('kind').notNull(),
  stateSlug: text('state_slug'),
  notes: text('notes'),
});

export const mediaAssets = pgTable('media_assets', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  src: text('src').notNull(),
  alt: text('alt').notNull(),
  caption: text('caption').notNull(),
  sourceUrl: text('source_url'),
  license: text('license').notNull(),
  attribution: text('attribution').notNull(),
  creator: text('creator'),
  recordedDate: text('recorded_date'),
  isIllustrative: boolean('is_illustrative').notNull().default(false),
  verificationStatus: text('verification_status').notNull().default('pending'),
  publicDisplayPermitted: boolean('public_display_permitted').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const cases = pgTable(
  'cases',
  {
    caseId: text('case_id').primaryKey(),
    isDemoFixture: boolean('is_demo_fixture').notNull().default(false),
    workflowState: text('workflow_state').notNull().default('draft'),
    status: text('status').notNull().default('under_review'),
    sensitivity: text('sensitivity').notNull().default('low'),
    sensitivityRationale: text('sensitivity_rationale'),
    priorityScore: integer('priority_score').notNull().default(0),
    titleEn: text('title_en').notNull(),
    titleHi: text('title_hi'),
    alternateTitles: jsonb('alternate_titles').$type<string[]>().notNull().default([]),
    shortDescriptionEn: text('short_description_en').notNull(),
    shortDescriptionHi: text('short_description_hi'),
    overviewEn: text('overview_en').notNull(),
    overviewHi: text('overview_hi'),
    limitationsEn: text('limitations_en').notNull().default(''),
    limitationsHi: text('limitations_hi'),
    officialReferences: jsonb('official_references')
      .$type<{ label: string; value: string }[]>()
      .notNull()
      .default([]),
    proceedingStatuses: jsonb('proceeding_statuses')
      .$type<{ label: string; status: string }[]>()
      .notNull()
      .default([]),
    keyFacts: jsonb('key_facts')
      .$type<
        {
          label: { en: string; hi: string | null };
          value: { en: string; hi: string | null };
          claimType: string;
          sourceRef: number | null;
        }[]
      >()
      .notNull()
      .default([]),
    credits: jsonb('credits').$type<{ role: string; label: string }[]>().notNull().default([]),
    yearStarted: integer('year_started').notNull(),
    dateStarted: text('date_started'),
    coverMediaId: text('cover_media_id').references(() => mediaAssets.id),
    featuredRank: integer('featured_rank'),
    lastUpdateContextEn: text('last_update_context_en').notNull().default('Initial record published'),
    lastUpdateContextHi: text('last_update_context_hi'),
    qrPayload: text('qr_payload').notNull(),
    qrIssuedAt: timestamp('qr_issued_at', { withTimezone: true }).notNull().defaultNow(),
    version: integer('version').notNull().default(1),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    lastUpdatedAt: timestamp('last_updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('cases_id_format_chk', sql`${t.caseId} ~ '^UI[0-9]{2}[A-Z]{2}[0-9]{2}$'`),
    check('cases_sensitivity_chk', sql`${t.sensitivity} IN ('low', 'medium', 'high')`),
    index('cases_workflow_status_idx').on(t.workflowState, t.status),
    index('cases_year_idx').on(t.yearStarted),
  ],
);

// Retired IDs are permanently reserved even if a case record is withdrawn.
export const reservedCaseIds = pgTable('reserved_case_ids', {
  caseId: text('case_id').primaryKey(),
  reservedAt: timestamp('reserved_at', { withTimezone: true }).notNull().defaultNow(),
  reason: text('reason').notNull().default('issued'),
});

export const caseCategories = pgTable(
  'case_categories',
  {
    caseId: text('case_id')
      .notNull()
      .references(() => cases.caseId, { onDelete: 'restrict' }),
    categorySlug: text('category_slug')
      .notNull()
      .references(() => categories.slug, { onDelete: 'restrict' }),
  },
  (t) => [primaryKey({ columns: [t.caseId, t.categorySlug] })],
);

export const caseLocations = pgTable(
  'case_locations',
  {
    caseId: text('case_id')
      .notNull()
      .references(() => cases.caseId, { onDelete: 'restrict' }),
    locationSlug: text('location_slug')
      .notNull()
      .references(() => locations.slug, { onDelete: 'restrict' }),
    routeOrder: integer('route_order').notNull().default(0),
    roleLabel: text('role_label').notNull().default('Associated site'),
  },
  (t) => [primaryKey({ columns: [t.caseId, t.locationSlug] })],
);

export const people = pgTable('people', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  fullName: text('full_name').notNull(),
  documentedRole: text('documented_role').notNull(),
  biographyEn: text('biography_en').notNull(),
  biographyHi: text('biography_hi'),
  biographySources: jsonb('biography_sources').$type<string[]>().notNull().default([]),
  isDemoFixture: boolean('is_demo_fixture').notNull().default(false),
  isPublic: boolean('is_public').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const casePeople = pgTable(
  'case_people',
  {
    caseId: text('case_id')
      .notNull()
      .references(() => cases.caseId, { onDelete: 'restrict' }),
    personId: text('person_id')
      .notNull()
      .references(() => people.id, { onDelete: 'restrict' }),
    role: text('role').notNull(),
  },
  (t) => [primaryKey({ columns: [t.caseId, t.personId] })],
);

export const sources = pgTable('sources', {
  id: text('id').primaryKey(),
  caseId: text('case_id')
    .notNull()
    .references(() => cases.caseId, { onDelete: 'restrict' }),
  citationNumber: integer('citation_number').notNull(),
  title: text('title').notNull(),
  publisher: text('publisher').notNull(),
  sourceType: text('source_type').notNull(),
  credibility: text('credibility').notNull(),
  publishedDate: text('published_date'),
  url: text('url'),
  accessNote: text('access_note'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('sources_case_citation_uq').on(t.caseId, t.citationNumber)]);

export const documents = pgTable('documents', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  documentType: text('document_type').notNull(),
  issuingAuthority: text('issuing_authority').notNull(),
  publishedDate: text('published_date'),
  externalUrl: text('external_url').notNull(),
  accessLimitation: text('access_limitation'),
  attribution: text('attribution').notNull(),
  caseIds: jsonb('case_ids').$type<string[]>().notNull().default([]),
  stateSlugs: jsonb('state_slugs').$type<string[]>().notNull().default([]),
  isDemoFixture: boolean('is_demo_fixture').notNull().default(false),
  isPublic: boolean('is_public').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const timelineBranches = pgTable('timeline_branches', {
  id: text('id').primaryKey(),
  caseId: text('case_id')
    .notNull()
    .references(() => cases.caseId, { onDelete: 'restrict' }),
  key: text('key').notNull(),
  labelEn: text('label_en').notNull(),
  labelHi: text('label_hi'),
  description: text('description').notNull(),
  isMain: boolean('is_main').notNull().default(false),
  colorToken: text('color_token').notNull().default('indigo'),
  parentBranchKey: text('parent_branch_key'),
  splitFromEventId: text('split_from_event_id'),
  rejoinToEventId: text('rejoin_to_event_id'),
}, (t) => [uniqueIndex('timeline_branch_case_key_uq').on(t.caseId, t.key)]);

export const timelineEvents = pgTable(
  'timeline_events',
  {
    id: text('id').primaryKey(),
    caseId: text('case_id')
      .notNull()
      .references(() => cases.caseId, { onDelete: 'restrict' }),
    branchKey: text('branch_key').notNull().default('main'),
    parentEventId: text('parent_event_id'),
    sortOrder: integer('sort_order').notNull().default(0),
    eventDate: text('event_date'),
    endDate: text('end_date'),
    datePrecision: text('date_precision').notNull().default('exact'),
    displayDate: text('display_date').notNull(),
    year: integer('year'),
    titleEn: text('title_en').notNull(),
    titleHi: text('title_hi'),
    summaryEn: text('summary_en').notNull(),
    summaryHi: text('summary_hi'),
    detailsEn: text('details_en').notNull(),
    detailsHi: text('details_hi'),
    eventType: text('event_type').notNull(),
    claimType: text('claim_type').notNull().default('verified_fact'),
    locationSlug: text('location_slug'),
    locationLabel: text('location_label'),
    peopleNames: jsonb('people_names').$type<string[]>().notNull().default([]),
    organisations: jsonb('organisations').$type<string[]>().notNull().default([]),
    sourceIds: jsonb('source_ids').$type<string[]>().notNull().default([]),
    documentIds: jsonb('document_ids').$type<string[]>().notNull().default([]),
    mediaIds: jsonb('media_ids').$type<string[]>().notNull().default([]),
    statusRelevance: text('status_relevance'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('timeline_events_case_idx').on(t.caseId, t.sortOrder)],
);

export const caseStatusHistory = pgTable('case_status_history', {
  id: text('id').primaryKey(),
  caseId: text('case_id')
    .notNull()
    .references(() => cases.caseId, { onDelete: 'restrict' }),
  status: text('status').notNull(),
  effectiveDate: text('effective_date').notNull(),
  explanation: text('explanation').notNull(),
  sourceRef: text('source_ref'),
  eventId: text('event_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const caseVersions = pgTable('case_versions', {
  id: text('id').primaryKey(),
  caseId: text('case_id')
    .notNull()
    .references(() => cases.caseId, { onDelete: 'restrict' }),
  version: integer('version').notNull(),
  summary: text('summary').notNull(),
  reason: text('reason').notNull(),
  sourceRef: text('source_ref'),
  snapshotJson: jsonb('snapshot_json').notNull(),
  changedBy: text('changed_by').notNull(),
  isPublicChangeLog: boolean('is_public_change_log').notNull().default(true),
  changedAt: timestamp('changed_at', { withTimezone: true }).notNull().defaultNow(),
});

export const caseRelationships = pgTable(
  'case_relationships',
  {
    id: text('id').primaryKey(),
    sourceCaseId: text('source_case_id')
      .notNull()
      .references(() => cases.caseId, { onDelete: 'restrict' }),
    targetCaseId: text('target_case_id')
      .notNull()
      .references(() => cases.caseId, { onDelete: 'restrict' }),
    basis: text('basis').notNull(),
    explanation: text('explanation').notNull(),
    isCurated: boolean('is_curated').notNull().default(false),
  },
  (t) => [index('case_rel_source_idx').on(t.sourceCaseId)],
);

export const publicSubmissions = pgTable('public_submissions', {
  id: text('id').primaryKey(),
  submissionType: text('submission_type').notNull(),
  relatedCaseId: text('related_case_id'),
  subject: text('subject').notNull(),
  summary: text('summary').notNull(),
  externalLinks: jsonb('external_links').$type<string[]>().notNull().default([]),
  submitterContact: text('submitter_contact'),
  rightsConfirmed: boolean('rights_confirmed').notNull().default(false),
  consentGiven: boolean('consent_given').notNull().default(false),
  moderationStatus: text('moderation_status').notNull().default('pending'),
  assignedReviewerId: text('assigned_reviewer_id').references(() => adminUsers.id),
  internalNotes: text('internal_notes'),
  decisionRationale: text('decision_rationale'),
  ipHash: text('ip_hash'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const submissionModerationEvents = pgTable('submission_moderation_events', {
  id: serial('id').primaryKey(),
  submissionId: text('submission_id')
    .notNull()
    .references(() => publicSubmissions.id, { onDelete: 'restrict' }),
  actorId: text('actor_id').notNull(),
  action: text('action').notNull(),
  note: text('note').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const contactEnquiries = pgTable('contact_enquiries', {
  id: text('id').primaryKey(),
  channel: text('channel').notNull(),
  senderName: text('sender_name'),
  senderEmail: text('sender_email'),
  relatedCaseId: text('related_case_id'),
  message: text('message').notNull(),
  status: text('status').notNull().default('received'),
  ipHash: text('ip_hash'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const heatmapFormulas = pgTable('heatmap_formulas', {
  version: text('version').primaryKey(),
  weightSensitivity: doublePrecision('weight_sensitivity').notNull(),
  weightPendingCases: doublePrecision('weight_pending_cases').notNull(),
  weightElapsedTime: doublePrecision('weight_elapsed_time').notNull(),
  notes: text('notes').notNull(),
  isActive: boolean('is_active').notNull().default(false),
  effectiveDate: text('effective_date').notNull(),
  createdBy: text('created_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const exportJobs = pgTable('export_jobs', {
  id: text('id').primaryKey(),
  kind: text('kind').notNull(),
  targetId: text('target_id'),
  status: text('status').notNull().default('queued'),
  requestedBy: text('requested_by').notNull(),
  format: text('format').notNull(),
  recordCount: integer('record_count'),
  errorMessage: text('error_message'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
});

export const faqItems = pgTable('faq_items', {
  id: text('id').primaryKey(),
  topic: text('topic').notNull(),
  questionEn: text('question_en').notNull(),
  questionHi: text('question_hi'),
  answerEn: text('answer_en').notNull(),
  answerHi: text('answer_hi'),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const siteSettings = pgTable('site_settings', {
  key: text('key').primaryKey(),
  valueJson: jsonb('value_json').notNull(),
  updatedBy: text('updated_by').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// Master MCP & OAuth 2.1 tables
export const oauthClients = pgTable('oauth_clients', {
  clientId: text('client_id').primaryKey(),
  clientName: text('client_name').notNull(),
  providerLabel: text('provider_label').notNull().default('Custom Agent'),
  clientSecretHash: text('client_secret_hash'),
  redirectUris: jsonb('redirect_uris').$type<string[]>().notNull(),
  allowedScopes: jsonb('allowed_scopes').$type<string[]>().notNull(),
  isConfidential: boolean('is_confidential').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  createdBy: text('created_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const oauthAuthCodes = pgTable('oauth_auth_codes', {
  codeHash: text('code_hash').primaryKey(),
  clientId: text('client_id')
    .notNull()
    .references(() => oauthClients.clientId, { onDelete: 'cascade' }),
  userId: text('user_id')
    .notNull()
    .references(() => adminUsers.id, { onDelete: 'cascade' }),
  redirectUri: text('redirect_uri').notNull(),
  scope: text('scope').notNull(),
  resource: text('resource').notNull(),
  codeChallenge: text('code_challenge').notNull(),
  codeChallengeMethod: text('code_challenge_method').notNull().default('S256'),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const oauthAccessTokens = pgTable('oauth_access_tokens', {
  id: text('id').primaryKey(),
  tokenHash: text('token_hash').notNull().unique(),
  clientId: text('client_id')
    .notNull()
    .references(() => oauthClients.clientId, { onDelete: 'cascade' }),
  userId: text('user_id')
    .notNull()
    .references(() => adminUsers.id, { onDelete: 'cascade' }),
  scopes: jsonb('scopes').$type<string[]>().notNull(),
  resource: text('resource').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const oauthRefreshTokens = pgTable('oauth_refresh_tokens', {
  id: text('id').primaryKey(),
  tokenHash: text('token_hash').notNull().unique(),
  accessTokenId: text('access_token_id')
    .notNull()
    .references(() => oauthAccessTokens.id, { onDelete: 'cascade' }),
  clientId: text('client_id')
    .notNull()
    .references(() => oauthClients.clientId, { onDelete: 'cascade' }),
  userId: text('user_id')
    .notNull()
    .references(() => adminUsers.id, { onDelete: 'cascade' }),
  scopes: jsonb('scopes').$type<string[]>().notNull(),
  resource: text('resource').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  rotatedToId: text('rotated_to_id'),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const mcpApiKeys = pgTable('mcp_api_keys', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  providerLabel: text('provider_label').notNull().default('Custom Agent'),
  keyPrefix: text('key_prefix').notNull(),
  keyHash: text('key_hash').notNull().unique(),
  scopes: jsonb('scopes').$type<string[]>().notNull(),
  allowedCaseIds: jsonb('allowed_case_ids').$type<string[]>(),
  readOnly: boolean('read_only').notNull().default(true),
  rateLimitPerMinute: integer('rate_limit_per_minute').notNull().default(60),
  maxExportSize: integer('max_export_size').notNull().default(50),
  status: text('status').notNull().default('active'),
  createdBy: text('created_by').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const mcpApprovals = pgTable('mcp_approvals', {
  id: text('id').primaryKey(),
  toolName: text('tool_name').notNull(),
  riskTier: integer('risk_tier').notNull(),
  actorType: text('actor_type').notNull(),
  clientId: text('client_id').notNull(),
  targetEntity: text('target_entity').notNull(),
  payloadHash: text('payload_hash').notNull(),
  payloadSummary: jsonb('payload_summary').notNull(),
  diffPreview: text('diff_preview').notNull(),
  status: text('status').notNull().default('pending'),
  decidedBy: text('decided_by'),
  decisionNote: text('decision_note'),
  decidedAt: timestamp('decided_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const mcpIdempotencyKeys = pgTable('mcp_idempotency_keys', {
  key: text('key').primaryKey(),
  clientId: text('client_id').notNull(),
  toolName: text('tool_name').notNull(),
  responseJson: jsonb('response_json').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const auditEvents = pgTable(
  'audit_events',
  {
    id: serial('id').primaryKey(),
    correlationId: text('correlation_id').notNull(),
    actorId: text('actor_id').notNull(),
    actorType: text('actor_type').notNull(),
    clientId: text('client_id'),
    action: text('action').notNull(),
    targetEntity: text('target_entity').notNull(),
    targetId: text('target_id'),
    outcome: text('outcome').notNull(),
    approvalId: text('approval_id'),
    summaryJson: jsonb('summary_json').notNull().default({}),
    ipHash: text('ip_hash'),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('audit_events_created_idx').on(t.createdAt)],
);
