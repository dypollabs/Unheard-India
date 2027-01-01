export type Locale = 'en' | 'hi';

export type CaseStatus =
  | 'ongoing'
  | 'unresolved'
  | 'concluded'
  | 'under_review'
  | 'paused';

export type WorkflowState =
  | 'draft'
  | 'research'
  | 'editorial_review'
  | 'approved'
  | 'published'
  | 'needs_correction'
  | 'rejected'
  | 'archived'
  | 'withdrawn';

export type SensitivityLevel = 'low' | 'medium' | 'high';

export type DatePrecision = 'exact' | 'month' | 'year' | 'approximate' | 'unknown';

export type ClaimClassification =
  | 'verified_fact'
  | 'allegation'
  | 'disputed_claim'
  | 'reported_account'
  | 'editorial_context'
  | 'unconfirmed';

export type SourceCredibility =
  | 'official'
  | 'primary_source'
  | 'independent_reporting'
  | 'unverified';

export type SourceType =
  | 'court_record'
  | 'government_report'
  | 'official_notice'
  | 'primary_source'
  | 'independent_reporting'
  | 'newspaper_magazine'
  | 'witness_statement'
  | 'academic_research'
  | 'other';

export type AdminRoleName =
  | 'owner'
  | 'administrator'
  | 'editor'
  | 'researcher'
  | 'reviewer'
  | 'auditor';

export type PermissionKey =
  | 'cases:read'
  | 'cases:write'
  | 'cases:review'
  | 'cases:publish'
  | 'entities:write'
  | 'sources:write'
  | 'submissions:read'
  | 'submissions:moderate'
  | 'exports:manage'
  | 'settings:manage'
  | 'mcp:manage'
  | 'users:manage'
  | 'security:manage'
  | 'audit:read';

export type McpScope =
  | 'archive:read'
  | 'cases:read'
  | 'cases:draft:create'
  | 'cases:draft:update'
  | 'timeline:read'
  | 'timeline:draft:write'
  | 'people:read'
  | 'people:draft:write'
  | 'locations:read'
  | 'documents:read'
  | 'documents:draft:write'
  | 'sources:read'
  | 'sources:draft:write'
  | 'submissions:read'
  | 'submissions:moderate'
  | 'exports:create'
  | 'publication:request'
  | 'publication:approve'
  | 'settings:read'
  | 'settings:write';

export type RiskTier = 0 | 1 | 2 | 3 | 4;

export interface LocalizedText {
  en: string;
  hi: string | null;
}

export interface CategoryRecord {
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  imagePath: string;
  accentToken: 'saffron' | 'green' | 'indigo';
  caseCount: number;
}

export interface LocationRef {
  slug: string;
  name: string;
  nameHi: string | null;
  kind: 'state' | 'ut' | 'district' | 'city' | 'site';
  stateSlug: string;
  stateName: string;
  districtSlug: string | null;
  districtName: string | null;
  latitude: number | null;
  longitude: number | null;
  routeOrder?: number;
  roleLabel?: string;
}

export interface PersonRecord {
  id: string;
  slug: string;
  fullName: string;
  documentedRole: string;
  biography: LocalizedText;
  biographySources: string[];
  caseIds: string[];
  relatedEventIds: string[];
  isDemoFixture: boolean;
}

export interface SourceRecord {
  id: string;
  citationNumber: number;
  title: string;
  publisher: string;
  sourceType: SourceType;
  credibility: SourceCredibility;
  publishedDate: string | null;
  url: string | null;
  accessNote: string | null;
}

export interface DocumentRecord {
  id: string;
  title: string;
  documentType: string;
  issuingAuthority: string;
  publishedDate: string | null;
  externalUrl: string;
  accessLimitation: string | null;
  attribution: string;
  caseIds: string[];
  stateSlugs: string[];
  isDemoFixture: boolean;
}

export interface MediaAssetRecord {
  id: string;
  title: string;
  src: string;
  alt: string;
  caption: string;
  sourceUrl: string | null;
  license: string;
  attribution: string;
  isIllustrative: boolean;
  publicDisplayPermitted: boolean;
  eventId: string | null;
}

export interface TimelineBranchRecord {
  id: string;
  key: string;
  label: LocalizedText;
  description: string;
  isMain: boolean;
  colorToken: 'indigo' | 'saffron' | 'green' | 'unresolved';
  parentBranchKey: string | null;
  splitFromEventId: string | null;
  rejoinToEventId: string | null;
}

export interface TimelineEventRecord {
  id: string;
  caseId: string;
  branchKey: string;
  parentEventId: string | null;
  sortOrder: number;
  eventDate: string | null;
  endDate: string | null;
  datePrecision: DatePrecision;
  displayDate: string;
  year: number | null;
  title: LocalizedText;
  summary: LocalizedText;
  details: LocalizedText;
  eventType: string;
  claimType: ClaimClassification;
  locationSlug: string | null;
  locationLabel: string | null;
  peopleNames: string[];
  organisations: string[];
  sourceIds: string[];
  documentIds: string[];
  mediaIds: string[];
  statusRelevance: string | null;
}

export interface StatusHistoryEntry {
  id: string;
  status: CaseStatus;
  effectiveDate: string;
  explanation: string;
  sourceRef: string | null;
  eventId: string | null;
}

export interface ChangeLogEntry {
  id: string;
  version: number;
  changedAt: string;
  summary: string;
  reason: string;
  sourceRef: string | null;
}

export interface CaseRelationEdge {
  targetCaseId: string;
  targetTitle: string;
  basis: 'shared_location' | 'shared_person' | 'shared_organisation' | 'shared_category' | 'curated';
  explanation: string;
}

export interface KeyFact {
  label: LocalizedText;
  value: LocalizedText;
  claimType: ClaimClassification;
  sourceRef: number | null;
}

export interface CreditEntry {
  role: 'Researcher' | 'Editor' | 'Reviewer';
  label: string;
}

export interface PublicCaseRecord {
  caseId: string;
  slug: string;
  isDemoFixture: boolean;
  title: LocalizedText;
  alternateTitles: string[];
  shortDescription: LocalizedText;
  overview: LocalizedText;
  status: CaseStatus;
  proceedingStatuses: { label: string; status: CaseStatus }[];
  sensitivity: SensitivityLevel;
  yearStarted: number;
  dateStarted: string | null;
  lastUpdatedAt: string;
  lastUpdateContext: LocalizedText;
  featuredRank: number | null;
  coverImage: MediaAssetRecord;
  categorySlugs: string[];
  officialReferences: { label: string; value: string }[];
  locations: LocationRef[];
  people: { personSlug: string; fullName: string; role: string }[];
  organisations: string[];
  keyFacts: KeyFact[];
  milestones: {
    started: string;
    majorDevelopment: string;
    currentStatus: string;
  };
  branches: TimelineBranchRecord[];
  timeline: TimelineEventRecord[];
  sources: SourceRecord[];
  documents: DocumentRecord[];
  mediaWall: MediaAssetRecord[];
  statusHistory: StatusHistoryEntry[];
  changeLog: ChangeLogEntry[];
  relatedCases: CaseRelationEdge[];
  credits: CreditEntry[];
  qrPayload: string;
  qrIssuedAt: string;
  limitationsNote: LocalizedText;
}

export interface HeatmapFormula {
  version: string;
  effectiveDate: string;
  weights: {
    sensitivity: number;
    pendingCases: number;
    elapsedTime: number;
  };
  notes: string;
}

export interface StateIndicator {
  slug: string;
  name: string;
  code: string;
  kind: 'State' | 'UT';
  caseCount: number;
  pendingCount: number;
  highSensitivityCount: number;
  avgElapsedYears: number | null;
  sensitivityScore: number | null;
  pendingScore: number | null;
  elapsedScore: number | null;
  combinedScore: number | null;
  coverageStatus: 'documented' | 'no_records_loaded' | 'partial';
}

export interface FaqEntry {
  id: string;
  topic: 'archive' | 'methodology' | 'identity' | 'sources' | 'submissions' | 'maps' | 'privacy';
  question: LocalizedText;
  answer: LocalizedText;
}

export interface DataSourceBanner {
  mode: 'postgres' | 'demo_fixtures' | 'empty_production';
  asOf: string;
  isDemoData: boolean;
  message: string;
}
