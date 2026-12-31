/**
 * DEMO DATASET — FICTIONAL RECORDS ONLY.
 *
 * Every case, person, organisation, document and event below is invented to
 * exercise the platform end to end. Each case carries `isDemo: true`, which
 * renders a permanent "Demonstration record" notice on the public site and in
 * exports. Nothing here describes a real person, incident or proceeding, and
 * no record may be published as a real case: replace this dataset with
 * researched content before launch (see docs/EDITORIAL.md).
 */

export interface SeedSource {
  title: string;
  sourceType:
    | "court_record"
    | "government_report"
    | "primary_source"
    | "newspaper"
    | "independent_reporting"
    | "witness_statement"
    | "other";
  credibility: "official" | "primary_source" | "independent_reporting" | "unverified";
  publisher: string;
  url?: string;
  publishedOn?: string;
  accessedOn?: string;
  note?: string;
}

export interface SeedEvent {
  date: string | null;
  precision: "exact" | "month" | "year" | "approximate" | "unknown";
  dateLabel?: string;
  title: string;
  description: string;
  eventType: string;
  confidence: "verified" | "reported" | "alleged" | "disputed" | "unverified";
  branch?: string;
  /** Indexes into the case's source list. */
  cites?: number[];
}

export interface SeedCase {
  key: string;
  titleEn: string;
  titleHi?: string;
  summaryEn: string;
  summaryHi?: string;
  bodyEn: string;
  category: string;
  status: string;
  sensitivity: "low" | "medium" | "high";
  startedOn: string;
  lastEventOn: string;
  lastEditorialUpdate: string;
  cover: { url: string; alt: string; credit: string };
  states: string[];
  locations: { name: string; kind: "city" | "district" | "place"; stateCode: string; lat?: number; lng?: number }[];
  people: { slug: string; role: string; claimStatus: "confirmed" | "alleged" | "disputed" }[];
  organisations: { name: string; kind: string; role: string }[];
  branches?: { key: string; label: string; kind: string; description: string }[];
  events: SeedEvent[];
  sources: SeedSource[];
  documents?: {
    title: string;
    docType: string;
    issuingAuthority: string;
    publisher: string;
    externalUrl: string;
    documentDate?: string;
  }[];
  statusHistory: { status: string; changedAt: string; explanation: string; eventIndex?: number }[];
  changeLog: { changedAt: string; kind: "initial_publication" | "update" | "correction" | "status_change"; summary: string; correctionNote?: string }[];
  related?: string[];
  featured?: boolean;
}

export const seedCategories = [
  { slug: "custodial-police-conduct", nameEn: "Custody & Police Conduct", nameHi: "हिरासत और पुलिस आचरण", illustration: "shield", accent: "saffron", description: "Deaths, injuries and conduct in police custody." },
  { slug: "missing-persons", nameEn: "Missing Persons", nameHi: "लापता व्यक्ति", illustration: "lantern", accent: "green", description: "Unresolved disappearances and search records." },
  { slug: "land-displacement", nameEn: "Land & Displacement", nameHi: "भूमि और विस्थापन", illustration: "field", accent: "ochre", description: "Land records, acquisition and forced displacement." },
  { slug: "environmental-harm", nameEn: "Environmental Harm", nameHi: "पर्यावरणीय हानि", illustration: "river", accent: "teal", description: "Contamination, water and industrial harm." },
  { slug: "financial-accountability", nameEn: "Financial Accountability", nameHi: "वित्तीय जवाबदेही", illustration: "ledger", accent: "indigo", description: "Public money, audits and procurement." },
  { slug: "public-records-fraud", nameEn: "Records & Fraud", nameHi: "अभिलेख और धोखाधड़ी", illustration: "archive", accent: "maroon", description: "Register manipulation and document fraud." },
  { slug: "labour-rights", nameEn: "Labour Rights", nameHi: "श्रम अधिकार", illustration: "loom", accent: "saffron", description: "Wages, safety and workplace enforcement." },
  { slug: "public-infrastructure", nameEn: "Public Infrastructure", nameHi: "सार्वजनिक अधोसंरचना", illustration: "bridge", accent: "slate", description: "Projects, contracts and civic delivery." },
  { slug: "witness-protection", nameEn: "Witness Protection", nameHi: "साक्षी संरक्षण", illustration: "eye", accent: "charcoal", description: "Testimony, threats and protective orders." },
  { slug: "forensic-evidence", nameEn: "Forensic & Evidence", nameHi: "विधि विज्ञान और साक्ष्य", illustration: "microscope", accent: "green", description: "Evidence handling and forensic process." },
];

export const seedStatuses = [
  { slug: "ongoing", nameEn: "Ongoing", nameHi: "जारी", kind: "ongoing", definitionEn: "Proceedings or investigation are documented as continuing; the archive holds a record of at least one active development in the last twelve months." },
  { slug: "unresolved", nameEn: "Unresolved", nameHi: "अनसुलझा", kind: "unresolved", definitionEn: "No documented conclusion exists. The record remains open, and the archive makes no implication that the matter has ended." },
  { slug: "under-review", nameEn: "Under Review", nameHi: "समीक्षाधीन", kind: "under_review", definitionEn: "A court, commission, auditor or departmental authority is documented as reviewing the matter, without a recorded outcome." },
  { slug: "concluded", nameEn: "Concluded", nameHi: "निष्कर्षित", kind: "concluded", definitionEn: "A documented terminal outcome exists — a judgment, closed inquiry or official finding — and is cited in the status history." },
  { slug: "reopened", nameEn: "Reopened", nameHi: "पुनः खोला गया", kind: "other", definitionEn: "A previously concluded or dormant matter has documented re-initiation, such as a fresh inquiry or appeal." },
];

export const seedPeople = [
  { slug: "meera-vanjari", nameEn: "Meera Vanjari", summaryEn: "Retired municipal records officer named in two demonstration records about register custody.", bio: "Fictional composite created to exercise the people archive. Roles shown here are illustrative and are not allegations about any real person." },
  { slug: "devraj-kulkarni", nameEn: "Devraj Kulkarni", summaryEn: "Contractor referenced in a fictional infrastructure record.", bio: "Fictional composite. Any resemblance to real persons is unintended." },
  { slug: "inspector-r-sandhu", nameEn: "Inspector R. Sandhu", summaryEn: "Station officer in a fictional custody case record.", bio: "Fictional composite created for demonstration." },
  { slug: "anjali-birhade", nameEn: "Anjali Birhade", summaryEn: "Land records clerk in a fictional displacement record.", bio: "Fictional composite created for demonstration." },
  { slug: "advocate-t-sarkar", nameEn: "Advocate T. Sarkar", summaryEn: "Counsel representing petitioners in two fictional matters.", bio: "Fictional composite created for demonstration." },
  { slug: "dr-p-lahane", nameEn: "Dr P. Lahane", summaryEn: "Forensic pathologist cited in a fictional evidence record.", bio: "Fictional composite created for demonstration." },
  { slug: "sunita-ghadge", nameEn: "Sunita Ghadge", summaryEn: "Sibling of a missing person in a fictional record.", bio: "Fictional composite created for demonstration." },
  { slug: "kavita-menon", nameEn: "Kavita Menon", summaryEn: "Environmental engineer who filed a fictional complaint.", bio: "Fictional composite created for demonstration." },
  { slug: "ramesh-tudu", nameEn: "Ramesh Tudu", summaryEn: "Weaver named in a fictional labour record.", bio: "Fictional composite created for demonstration." },
  { slug: "justice-a-nagar", nameEn: "Justice A. Nagar", summaryEn: "Presiding judge in a fictional appellate decision.", bio: "Fictional composite created for demonstration." },
  { slug: "farah-qureshi", nameEn: "Farah Qureshi", summaryEn: "Auditor who signed a fictional performance review.", bio: "Fictional composite created for demonstration." },
  { slug: "witness-14", nameEn: "Witness 14", summaryEn: "A protected witness identified only by number in a fictional record.", bio: "Identity withheld in the fictional record; shown here to demonstrate how a protected identity can be represented without personal detail." },
];

export const seedCases: SeedCase[] = [
  {
    key: "kolarpeth-ledger",
    titleEn: "The Vanishing Ledger of Kolarpeth",
    titleHi: "कोलारपेठ का गायब बहीखाता",
    summaryEn: "A ward-level ledger of municipal works disappears between two audits, and a four-year reconstruction of how records moved between offices.",
    summaryHi: "दो लेखा परीक्षाओं के बीच नगरपालिका कार्यों का एक वार्ड-स्तरीय बहीखाता गायब हो जाता है।",
    bodyEn: `This is a demonstration record built to show how the archive handles a documentary paper trail. It follows a single ward ledger from its last signed entry to the moment an auditor found the corresponding file missing.\n\nThe record deliberately keeps three threads separate: what the audit report states, what two officials told a departmental review, and what remains undocumented. Nothing here should be read as a finding against any individual; the archive holds records, not verdicts.`,
    category: "financial-accountability",
    status: "under-review",
    sensitivity: "medium",
    startedOn: "2016-04-11",
    lastEventOn: "2025-09-18",
    lastEditorialUpdate: "2025-09-22T09:10:00Z",
    cover: {
      url: "/assets/covers/ledger.jpg",
      alt: "Illustrative photograph of stacked municipal ledgers on a steel shelf, lit by a window",
      credit: "Illustrative image generated for demonstration",
    },
    states: ["IN-MH"],
    locations: [
      { name: "Mumbai", kind: "city", stateCode: "IN-MH", lat: 19.076, lng: 72.8777 },
      { name: "Pune", kind: "city", stateCode: "IN-MH", lat: 18.5204, lng: 73.8567 },
    ],
    people: [
      { slug: "meera-vanjari", role: "Custodian of ward records (documented)", claimStatus: "confirmed" },
      { slug: "farah-qureshi", role: "Auditor who signed the review", claimStatus: "confirmed" },
      { slug: "advocate-t-sarkar", role: "Counsel for the petitioners", claimStatus: "alleged" },
    ],
    organisations: [
      { name: "Kolarpeth Municipal Ward Office", kind: "municipal_body", role: "Record-holding office" },
      { name: "Maharashtra Local Fund Audit (demonstration)", kind: "audit_body", role: "Auditing authority" },
    ],
    branches: [
      { key: "audit", label: "Audit trail", kind: "main", description: "The documentary thread followed by auditors." },
      { key: "review", label: "Departmental review", kind: "parallel", description: "A separate internal review that ran alongside the audit." },
    ],
    events: [
      { date: "2016-04-11", precision: "exact", title: "Last signed entry recorded", description: "The ward ledger carries a signed entry for a road-resurfacing payment. This is the final entry that auditors were later able to attribute to the original file.", eventType: "record", confidence: "verified", branch: "audit", cites: [0] },
      { date: "2018-08-02", precision: "exact", title: "First audit query raised", description: "A routine audit asks the ward office to produce the ledger for the 2016–17 period. The response records the file as 'in transit'.", eventType: "audit", confidence: "verified", branch: "audit", cites: [0, 1] },
      { date: "2019-01-21", precision: "exact", title: "Departmental review opened", description: "A parallel internal review is opened to establish who last held the file. It runs for eleven months without issuing a finding.", eventType: "proceeding", confidence: "reported", branch: "review", cites: [2] },
      { date: "2020-11-05", precision: "exact", title: "Ledger declared untraceable", description: "The audit report records the ledger as untraceable and recommends reconstruction from bank statements and contractor bills.", eventType: "finding", confidence: "verified", branch: "audit", cites: [1] },
      { date: "2022-03-14", precision: "exact", title: "Reconstructed figures diverge", description: "Reconstruction from bank records produces totals that differ from the ward's summary sheet by a documented margin. The archive does not attribute the difference to any person.", eventType: "evidence", confidence: "reported", branch: "audit", cites: [1, 3] },
      { date: "2024-06-30", precision: "month", dateLabel: "June 2024", title: "Petition filed before the municipal commissioner", description: "Residents file a petition asking for the reconstructed figures to be published in full. The petition is admitted for hearing.", eventType: "legal", confidence: "reported", branch: "review", cites: [3] },
      { date: "2025-09-18", precision: "exact", title: "Hearing adjourned without a date", description: "The matter is adjourned. As of the archive's last update no further date has been recorded, so the status remains Under Review.", eventType: "hearing", confidence: "reported", branch: "review" },
    ],
    sources: [
      { title: "Ward ledger custody register, 2016–2018 (demonstration extract)", sourceType: "primary_source", credibility: "primary_source", publisher: "Kolarpeth Municipal Ward Office", publishedOn: "2018-08-02", accessedOn: "2025-09-10", note: "Fictional extract created for demonstration." },
      { title: "Local Fund Audit report, chapter 4 (demonstration)", sourceType: "government_report", credibility: "official", publisher: "Maharashtra Local Fund Audit (demonstration)", publishedOn: "2020-11-05", accessedOn: "2025-09-10", note: "Fictional report." },
      { title: "Departmental review note (demonstration)", sourceType: "other", credibility: "unverified", publisher: "Anonymous source", publishedOn: "2019-01-21", note: "Fictional document whose provenance could not be established." },
      { title: "Petition before the municipal commissioner (demonstration)", sourceType: "court_record", credibility: "official", publisher: "Municipal Commissioner's office (demonstration)", publishedOn: "2024-06-30", accessedOn: "2025-09-12" },
    ],
    documents: [
      { title: "Audit report extract — chapter 4 (demonstration)", docType: "audit_report", issuingAuthority: "Maharashtra Local Fund Audit (demonstration)", publisher: "Demonstration publisher", externalUrl: "https://example.gov.in/demo/audit-report-ch4", documentDate: "2020-11-05" },
      { title: "Petition index sheet (demonstration)", docType: "court_filing", issuingAuthority: "Municipal Commissioner's office (demonstration)", publisher: "Demonstration publisher", externalUrl: "https://example.gov.in/demo/petition-index", documentDate: "2024-06-30" },
    ],
    statusHistory: [
      { status: "ongoing", changedAt: "2018-08-02T00:00:00Z", explanation: "Audit query opened; the matter is treated as active.", eventIndex: 1 },
      { status: "under-review", changedAt: "2024-06-30T00:00:00Z", explanation: "Petition admitted; the municipal commissioner is documented as reviewing the reconstruction.", eventIndex: 5 },
    ],
    changeLog: [
      { changedAt: "2024-07-02T10:00:00Z", kind: "initial_publication", summary: "Case published with audit chronology and four sources." },
      { changedAt: "2025-03-11T08:20:00Z", kind: "correction", summary: "Corrected the date of the first audit query from 2 August to 2 August 2018 after re-checking the custody register.", correctionNote: "An earlier draft carried the wrong year for event two. The register itself was unchanged; our transcription was not." },
      { changedAt: "2025-09-22T09:10:00Z", kind: "update", summary: "Added the September 2025 adjournment and kept the status at Under Review." },
    ],
    related: ["duplicate-register", "night-shift-weaving"],
    featured: true,
  },
  {
    key: "bhojpur-river-fence",
    titleEn: "River Fence: The Bhojpur Land Record Dispute",
    summaryEn: "Two village registers describe the same riverbank differently, and a decade of hearings turns on which survey map is authoritative.",
    bodyEn: `A demonstration record about conflicting land registers. The dispute is documentary: two survey maps, two sets of measurements, and a river that has moved. The archive records what each hearing established and what remains contested, without resolving the underlying title question.`,
    category: "land-displacement",
    status: "ongoing",
    sensitivity: "low",
    startedOn: "2011-07-19",
    lastEventOn: "2025-02-27",
    lastEditorialUpdate: "2025-03-04T06:40:00Z",
    cover: { url: "/assets/covers/river-fence.jpg", alt: "Illustrative photograph of a bamboo fence along a wide river at dusk", credit: "Illustrative image generated for demonstration" },
    states: ["IN-BR"],
    locations: [
      { name: "Bhojpur", kind: "district", stateCode: "IN-BR", lat: 25.5787, lng: 84.4707 },
      { name: "Patna", kind: "city", stateCode: "IN-BR", lat: 25.5941, lng: 85.1376 },
    ],
    people: [
      { slug: "anjali-birhade", role: "Land records clerk named in the survey correspondence", claimStatus: "confirmed" },
      { slug: "advocate-t-sarkar", role: "Counsel appearing for the petitioners", claimStatus: "confirmed" },
    ],
    organisations: [{ name: "Bhojpur District Survey Office", kind: "government_office", role: "Custodian of survey maps" }],
    branches: [
      { key: "revenue", label: "Revenue proceedings", kind: "main", description: "Mutation and survey proceedings before district authorities." },
      { key: "civil", label: "Civil suit", kind: "parallel", description: "A parallel civil suit on the same parcels." },
    ],
    events: [
      { date: "2011-07-19", precision: "exact", title: "Mutation application filed", description: "A mutation application is filed for parcels on the eastern bank, relying on a 1974 survey map.", eventType: "filing", confidence: "verified", branch: "revenue", cites: [0] },
      { date: "2013-02-08", precision: "exact", title: "Second map produced", description: "The district survey office produces a 1996 map showing a different river alignment. Measurements in the two maps cannot be reconciled without a fresh survey.", eventType: "evidence", confidence: "verified", branch: "revenue", cites: [1] },
      { date: "2015-09-30", precision: "month", dateLabel: "September 2015", title: "Fresh survey ordered", description: "The revenue authority orders a fresh survey of the disputed parcels.", eventType: "order", confidence: "verified", branch: "revenue", cites: [1, 2] },
      { date: "2017-12-11", precision: "exact", title: "Civil suit filed", description: "A civil suit is filed while the survey is pending, staying part of the revenue process.", eventType: "legal", confidence: "verified", branch: "civil", cites: [3] },
      { date: "2021-05-06", precision: "exact", title: "Survey report submitted", description: "The survey report is submitted but disputed by both sides on procedural grounds.", eventType: "evidence", confidence: "reported", branch: "revenue", cites: [2] },
      { date: "2025-02-27", precision: "exact", title: "Matter listed for final arguments", description: "The civil court lists the matter for final arguments. No outcome is recorded as of the archive's last update.", eventType: "hearing", confidence: "reported", branch: "civil" },
    ],
    sources: [
      { title: "Mutation register entry (demonstration)", sourceType: "primary_source", credibility: "primary_source", publisher: "Bhojpur District Survey Office (demonstration)", publishedOn: "2011-07-19" },
      { title: "1974 and 1996 survey map comparison note (demonstration)", sourceType: "government_report", credibility: "official", publisher: "District Survey Office (demonstration)", publishedOn: "2013-02-08" },
      { title: "Fresh survey order (demonstration)", sourceType: "court_record", credibility: "official", publisher: "Revenue authority (demonstration)", publishedOn: "2015-09-30" },
      { title: "Civil suit plaint (demonstration)", sourceType: "court_record", credibility: "official", publisher: "District court (demonstration)", publishedOn: "2017-12-11" },
    ],
    documents: [
      { title: "Survey report, 2021 (demonstration)", docType: "survey_report", issuingAuthority: "Bhojpur District Survey Office (demonstration)", publisher: "Demonstration publisher", externalUrl: "https://example.gov.in/demo/survey-report-2021", documentDate: "2021-05-06" },
    ],
    statusHistory: [
      { status: "ongoing", changedAt: "2011-07-19T00:00:00Z", explanation: "Proceedings opened with the mutation application.", eventIndex: 0 },
    ],
    changeLog: [
      { changedAt: "2024-01-15T11:00:00Z", kind: "initial_publication", summary: "Case published with the map comparison and four sources." },
      { changedAt: "2025-03-04T06:40:00Z", kind: "update", summary: "Added the February 2025 listing for final arguments." },
    ],
    related: ["kolarpeth-ledger", "bridge-not-built"],
  },
  {
    key: "kotwali-nine-hours",
    titleEn: "Nine Hours at Kotwali",
    summaryEn: "A custody record with a nine-hour gap, a contested medical opinion, and an inquiry that has not produced a public finding.",
    bodyEn: `This demonstration record shows how the archive separates a documented fact (a custody register that stops and restarts) from contested interpretation (what occurred during the gap). The record states neither what happened nor who was responsible; it records the documents and their gaps.`,
    category: "custodial-police-conduct",
    status: "unresolved",
    sensitivity: "high",
    startedOn: "2019-02-07",
    lastEventOn: "2024-11-12",
    lastEditorialUpdate: "2025-01-08T12:00:00Z",
    cover: { url: "/assets/covers/kotwali.jpg", alt: "Illustrative photograph of an empty corridor with a wooden bench outside a closed door", credit: "Illustrative image generated for demonstration" },
    states: ["IN-UP"],
    locations: [
      { name: "Lucknow", kind: "city", stateCode: "IN-UP", lat: 26.8467, lng: 80.9462 },
    ],
    people: [
      { slug: "inspector-r-sandhu", role: "Station officer on duty (documented)", claimStatus: "confirmed" },
      { slug: "dr-p-lahane", role: "Pathologist who gave the second opinion", claimStatus: "confirmed" },
      { slug: "justice-a-nagar", role: "Judge hearing the writ petition", claimStatus: "confirmed" },
    ],
    organisations: [
      { name: "Kotwali police station (demonstration)", kind: "police_unit", role: "Place of custody" },
      { name: "State Human Rights Commission (demonstration)", kind: "commission", role: "Inquiry authority" },
    ],
    branches: [
      { key: "inquiry", label: "Commission inquiry", kind: "main", description: "Inquiry before the state commission." },
      { key: "writ", label: "Writ petition", kind: "parallel", description: "A writ petition seeking production of the custody record." },
      { key: "medical", label: "Medical opinion", kind: "investigation", description: "Two conflicting medical opinions, kept separate from the inquiry chronology." },
    ],
    events: [
      { date: "2019-02-07", precision: "exact", title: "Custody register entry", description: "A person is recorded as taken into custody at 16:40. The next entry in the register is timed 01:55 the following morning.", eventType: "custody", confidence: "verified", branch: "inquiry", cites: [0] },
      { date: "2019-02-08", precision: "exact", title: "Medical examination recorded", description: "A medical examination is recorded on admission to hospital. The record does not state the cause of the injuries noted.", eventType: "medical", confidence: "verified", branch: "medical", cites: [1] },
      { date: "2019-03-04", precision: "exact", title: "Second medical opinion sought", description: "A second opinion is sought and obtained. The two opinions differ on the age of the injuries.", eventType: "medical", confidence: "reported", branch: "medical", cites: [1, 2] },
      { date: "2019-07-22", precision: "exact", title: "Writ petition filed", description: "A writ petition is filed seeking production of the original custody register and the duty roster.", eventType: "legal", confidence: "verified", branch: "writ", cites: [3] },
      { date: "2020-01-16", precision: "exact", title: "Commission inquiry opened", description: "The state commission registers an inquiry and calls for the station records.", eventType: "proceeding", confidence: "verified", branch: "inquiry", cites: [4] },
      { date: "2022-08-09", precision: "month", dateLabel: "August 2022", title: "Duty roster produced in redacted form", description: "A duty roster is produced with two entries redacted. The commission records an objection from the petitioners.", eventType: "evidence", confidence: "reported", branch: "writ", cites: [3] },
      { date: "2024-11-12", precision: "exact", title: "Inquiry listed; no report published", description: "The inquiry is listed again. No public report exists, so the status remains Unresolved rather than Concluded.", eventType: "hearing", confidence: "reported", branch: "inquiry" },
    ],
    sources: [
      { title: "Custody register extract (demonstration)", sourceType: "primary_source", credibility: "primary_source", publisher: "Kotwali police station (demonstration)", publishedOn: "2019-02-08", note: "Fictional extract showing the documented time gap." },
      { title: "Admission medical record (demonstration)", sourceType: "primary_source", credibility: "primary_source", publisher: "District hospital (demonstration)", publishedOn: "2019-02-08" },
      { title: "Second medical opinion (demonstration)", sourceType: "other", credibility: "unverified", publisher: "Not disclosed", note: "Fictional document; provenance not established." },
      { title: "Writ petition and interim orders (demonstration)", sourceType: "court_record", credibility: "official", publisher: "High Court (demonstration)", publishedOn: "2019-07-22" },
      { title: "Commission registration order (demonstration)", sourceType: "government_report", credibility: "official", publisher: "State Human Rights Commission (demonstration)", publishedOn: "2020-01-16" },
    ],
    statusHistory: [
      { status: "ongoing", changedAt: "2019-07-22T00:00:00Z", explanation: "Writ petition filed and admitted.", eventIndex: 3 },
      { status: "unresolved", changedAt: "2024-11-12T00:00:00Z", explanation: "No public finding or report has been issued; the archive records the matter as unresolved rather than concluded.", eventIndex: 6 },
    ],
    changeLog: [
      { changedAt: "2024-12-02T07:00:00Z", kind: "initial_publication", summary: "Case published with three branches and five sources." },
      { changedAt: "2025-01-08T12:00:00Z", kind: "correction", summary: "Clarified that the medical record does not state a cause, and that the archive makes no medical finding.", correctionNote: "An earlier summary implied the record described a cause of injury. It does not." },
    ],
    related: ["devpuri-chalk-line", "witness-14"],
    featured: true,
  },
  {
    key: "devpuri-chalk-line",
    titleEn: "The Chalk Line at Devpuri",
    summaryEn: "A scene photograph, a chalk outline drawn twice, and what two evidence logs say about the first four hours.",
    bodyEn: `A demonstration record about evidence handling. The archive presents the two scene logs side by side and marks every point where they diverge. The record does not draw a conclusion about what happened at the scene.`,
    category: "forensic-evidence",
    status: "under-review",
    sensitivity: "medium",
    startedOn: "2021-10-03",
    lastEventOn: "2025-04-19",
    lastEditorialUpdate: "2025-04-25T05:30:00Z",
    cover: { url: "/assets/covers/devpuri.jpg", alt: "Illustrative photograph of a bare room floor with faint chalk marks and daylight through a window", credit: "Illustrative image generated for demonstration" },
    states: ["IN-MP"],
    locations: [{ name: "Bhopal", kind: "city", stateCode: "IN-MP", lat: 23.2599, lng: 77.4126 }],
    people: [{ slug: "dr-p-lahane", role: "Forensic examiner consulted by the review", claimStatus: "confirmed" }],
    organisations: [{ name: "State Forensic Laboratory (demonstration)", kind: "laboratory", role: "Examining laboratory" }],
    branches: [
      { key: "scene", label: "Scene evidence", kind: "main", description: "Scene logs, photographs and chain-of-custody entries." },
      { key: "lab", label: "Laboratory examination", kind: "parallel", description: "Laboratory findings on items submitted from the scene." },
    ],
    events: [
      { date: "2021-10-03", precision: "exact", title: "First scene log opened", description: "The first scene log records the room sealed at 21:10 and lists eleven items collected.", eventType: "evidence", confidence: "verified", branch: "scene", cites: [0] },
      { date: "2021-10-04", precision: "exact", title: "Second scene log opened", description: "A second log, opened the following morning, lists nine items and notes that the outline was redrawn after photographs were taken.", eventType: "evidence", confidence: "verified", branch: "scene", cites: [0, 1] },
      { date: "2021-11-18", precision: "exact", title: "Items submitted to laboratory", description: "Nine of the eleven listed items reach the laboratory. Two items are recorded as 'retained at station'.", eventType: "evidence", confidence: "reported", branch: "lab", cites: [2] },
      { date: "2023-02-27", precision: "exact", title: "Review ordered", description: "A departmental review is ordered into the handling of scene exhibits.", eventType: "order", confidence: "verified", branch: "scene", cites: [1] },
      { date: "2025-04-19", precision: "exact", title: "Review report awaited", description: "The review has recorded evidence but has not issued a report. Status remains Under Review.", eventType: "hearing", confidence: "reported", branch: "scene" },
    ],
    sources: [
      { title: "Scene log, 3 October 2021 (demonstration)", sourceType: "primary_source", credibility: "primary_source", publisher: "District police (demonstration)", publishedOn: "2021-10-03" },
      { title: "Second scene log, 4 October 2021 (demonstration)", sourceType: "primary_source", credibility: "primary_source", publisher: "District police (demonstration)", publishedOn: "2021-10-04" },
      { title: "Laboratory submission receipt (demonstration)", sourceType: "government_report", credibility: "official", publisher: "State Forensic Laboratory (demonstration)", publishedOn: "2021-11-18" },
    ],
    documents: [
      { title: "Laboratory submission receipt (demonstration)", docType: "forensic_receipt", issuingAuthority: "State Forensic Laboratory (demonstration)", publisher: "Demonstration publisher", externalUrl: "https://example.gov.in/demo/forensic-receipt", documentDate: "2021-11-18" },
    ],
    statusHistory: [
      { status: "under-review", changedAt: "2023-02-27T00:00:00Z", explanation: "Departmental review ordered into exhibit handling.", eventIndex: 3 },
    ],
    changeLog: [
      { changedAt: "2024-05-20T09:15:00Z", kind: "initial_publication", summary: "Case published with both scene logs and laboratory metadata." },
      { changedAt: "2025-04-25T05:30:00Z", kind: "update", summary: "Recorded that no review report has been issued." },
    ],
    related: ["kotwali-nine-hours"],
  },
  {
    key: "salt-in-the-well",
    titleEn: "Salt in the Well",
    summaryEn: "A completed contamination inquiry, its published findings, and the remediation record that closed it.",
    bodyEn: `A demonstration record of a concluded matter. It exists to show how the archive presents a terminal outcome honestly: a published finding, the reasons recorded in it, and a remediation record — with the limitations of the sampling stated in their own section.`,
    category: "environmental-harm",
    status: "concluded",
    sensitivity: "low",
    startedOn: "2013-05-22",
    lastEventOn: "2022-06-14",
    lastEditorialUpdate: "2023-01-19T10:00:00Z",
    cover: { url: "/assets/covers/salt-well.jpg", alt: "Illustrative photograph of a stone well head surrounded by dry grass in low evening light", credit: "Illustrative image generated for demonstration" },
    states: ["IN-TN"],
    locations: [
      { name: "Ramanathapuram", kind: "district", stateCode: "IN-TN", lat: 9.3639, lng: 78.8395 },
      { name: "Chennai", kind: "city", stateCode: "IN-TN", lat: 13.0827, lng: 80.2707 },
    ],
    people: [{ slug: "kavita-menon", role: "Complainant and environmental engineer", claimStatus: "confirmed" }],
    organisations: [
      { name: "State Pollution Control Board (demonstration)", kind: "regulator", role: "Investigating regulator" },
      { name: "Coastal Aquifer Sampling Panel (demonstration)", kind: "expert_panel", role: "Sampling authority" },
    ],
    events: [
      { date: "2013-05-22", precision: "exact", title: "Complaint registered", description: "Residents register a complaint about salinity in four wells after a nearby pond is filled.", eventType: "filing", confidence: "verified", cites: [0] },
      { date: "2014-09-10", precision: "exact", title: "First sampling round", description: "The pollution control board samples eight wells. Two exceed the salinity threshold used by the panel.", eventType: "evidence", confidence: "verified", cites: [1] },
      { date: "2017-03-30", precision: "year", dateLabel: "2017", title: "Panel constituted", description: "An expert panel is constituted to establish whether the salinity change is attributable to the filling.", eventType: "proceeding", confidence: "verified", cites: [2] },
      { date: "2020-12-08", precision: "exact", title: "Panel report published", description: "The panel publishes findings attributing the change to the filling, while recording that pre-2013 baseline data is limited to four wells.", eventType: "finding", confidence: "verified", cites: [2] },
      { date: "2022-06-14", precision: "exact", title: "Remediation recorded as complete", description: "The board records completion of remediation and closes the file. Status is Concluded on the basis of this record, not on the panel's opinion alone.", eventType: "closure", confidence: "verified", cites: [3] },
    ],
    sources: [
      { title: "Complaint register entry (demonstration)", sourceType: "primary_source", credibility: "primary_source", publisher: "Pollution control board (demonstration)", publishedOn: "2013-05-22" },
      { title: "Sampling results, 2014 (demonstration)", sourceType: "government_report", credibility: "official", publisher: "Coastal Aquifer Sampling Panel (demonstration)", publishedOn: "2014-09-10" },
      { title: "Panel report (demonstration)", sourceType: "government_report", credibility: "official", publisher: "Coastal Aquifer Sampling Panel (demonstration)", publishedOn: "2020-12-08" },
      { title: "Remediation closure note (demonstration)", sourceType: "government_report", credibility: "official", publisher: "Pollution control board (demonstration)", publishedOn: "2022-06-14" },
    ],
    documents: [
      { title: "Panel report, December 2020 (demonstration)", docType: "expert_report", issuingAuthority: "Coastal Aquifer Sampling Panel (demonstration)", publisher: "Demonstration publisher", externalUrl: "https://example.gov.in/demo/panel-report", documentDate: "2020-12-08" },
    ],
    statusHistory: [
      { status: "ongoing", changedAt: "2013-05-22T00:00:00Z", explanation: "Complaint registered and investigation opened.", eventIndex: 0 },
      { status: "concluded", changedAt: "2022-06-14T00:00:00Z", explanation: "Remediation recorded complete and the regulatory file closed.", eventIndex: 4 },
    ],
    changeLog: [
      { changedAt: "2023-01-19T10:00:00Z", kind: "initial_publication", summary: "Concluded case published with its sampling limitations stated." },
    ],
    related: ["bridge-not-built"],
  },
  {
    key: "missing-file-1998",
    titleEn: "The Missing File of 1998",
    summaryEn: "An unresolved disappearance, a first information report with no chargesheet, and twenty-seven years of family correspondence.",
    bodyEn: `A demonstration record of an unresolved matter. The archive holds a documented chronology and correspondence from the family, and explicitly marks the point where the paper trail stops. The status will remain Unresolved unless a documented outcome is added.`,
    category: "missing-persons",
    status: "unresolved",
    sensitivity: "high",
    startedOn: "1998-08-14",
    lastEventOn: "2025-07-01",
    lastEditorialUpdate: "2025-07-08T08:00:00Z",
    cover: { url: "/assets/covers/missing-file.jpg", alt: "Illustrative photograph of cardboard case files tied with string on a darkened shelf", credit: "Illustrative image generated for demonstration" },
    states: ["IN-WB", "IN-JH"],
    locations: [
      { name: "Kolkata", kind: "city", stateCode: "IN-WB", lat: 22.5726, lng: 88.3639 },
      { name: "Howrah", kind: "city", stateCode: "IN-WB", lat: 22.5958, lng: 88.2636 },
      { name: "Dhanbad", kind: "district", stateCode: "IN-JH", lat: 23.7957, lng: 86.4304 },
    ],
    people: [{ slug: "sunita-ghadge", role: "Sibling of the missing person", claimStatus: "confirmed" }],
    organisations: [{ name: "District police (demonstration)", kind: "police_unit", role: "Investigating authority" }],
    branches: [
      { key: "fir", label: "FIR record", kind: "main", description: "First information report and its movement between offices." },
      { key: "family", label: "Family correspondence", kind: "parallel", description: "Letters and representations from the family; a record of requests, not of findings." },
    ],
    events: [
      { date: "1998-08-14", precision: "exact", title: "Missing person reported", description: "A family reports a person missing. A first information report is registered the same day.", eventType: "filing", confidence: "verified", branch: "fir", cites: [0] },
      { date: "1998-11-02", precision: "exact", title: "First status reply", description: "The investigating officer replies to the family that enquiries are continuing.", eventType: "correspondence", confidence: "verified", branch: "family", cites: [1] },
      { date: "2001-04-17", precision: "exact", title: "File transferred", description: "The file is recorded as transferred to a special unit. The receiving office's register shows no matching entry.", eventType: "record", confidence: "reported", branch: "fir", cites: [0, 2] },
      { date: "2009-10-30", precision: "exact", title: "Representation to senior officer", description: "The family submits a representation; a written acknowledgement is issued and retained.", eventType: "correspondence", confidence: "verified", branch: "family", cites: [1] },
      { date: "2018-02-06", precision: "exact", title: "Record sought under a transparency request", description: "A request for the case file returns a two-page extract and a note that the original file is not traceable.", eventType: "record", confidence: "verified", branch: "fir", cites: [2] },
      { date: "2025-07-01", precision: "month", dateLabel: "July 2025", title: "No further record", description: "The archive has no further documented development. The matter remains unresolved.", eventType: "note", confidence: "reported", branch: "fir" },
    ],
    sources: [
      { title: "First information report extract (demonstration)", sourceType: "primary_source", credibility: "primary_source", publisher: "District police (demonstration)", publishedOn: "1998-08-14" },
      { title: "Family correspondence bundle (demonstration)", sourceType: "primary_source", credibility: "primary_source", publisher: "Provided by the family (fiction)", note: "Fictional correspondence created for demonstration." },
      { title: "File transfer register entry (demonstration)", sourceType: "court_record", credibility: "official", publisher: "District records office (demonstration)", publishedOn: "2001-04-17" },
    ],
    documents: [
      { title: "Transparency request response (demonstration)", docType: "rti_response", issuingAuthority: "District records office (demonstration)", publisher: "Demonstration publisher", externalUrl: "https://example.gov.in/demo/rti-response", documentDate: "2018-02-06" },
    ],
    statusHistory: [
      { status: "unresolved", changedAt: "1998-08-14T00:00:00Z", explanation: "Registered and never concluded; the archive records it as unresolved from the outset rather than as ongoing." },
      { status: "ongoing", changedAt: "2001-04-17T00:00:00Z", explanation: "File transferred; enquiries documented as continuing.", eventIndex: 2 },
      { status: "unresolved", changedAt: "2018-02-06T00:00:00Z", explanation: "The original file is recorded as untraceable; no further documented progress.", eventIndex: 4 },
    ],
    changeLog: [
      { changedAt: "2024-09-12T12:00:00Z", kind: "initial_publication", summary: "Case published with both branches and a note on documentation gaps." },
      { changedAt: "2025-07-08T08:00:00Z", kind: "update", summary: "Added the July 2025 review note; status unchanged." },
    ],
    related: ["kotwali-nine-hours"],
    featured: true,
  },
  {
    key: "witness-14",
    titleEn: "Witness 14",
    summaryEn: "A protected witness, a relocation order that was never funded, and the hearing record of a trial that kept restarting.",
    bodyEn: `A demonstration record about witness protection, where the archive withholds the identity of a person by design. It shows how protected identities are represented: a numbered role, documented court orders, and no personal detail.`,
    category: "witness-protection",
    status: "ongoing",
    sensitivity: "high",
    startedOn: "2017-06-05",
    lastEventOn: "2025-05-21",
    lastEditorialUpdate: "2025-05-28T09:00:00Z",
    cover: { url: "/assets/covers/witness-14.jpg", alt: "Illustrative photograph of an empty witness box with a wooden rail in a courtroom", credit: "Illustrative image generated for demonstration" },
    states: ["IN-KA"],
    locations: [{ name: "Bengaluru", kind: "city", stateCode: "IN-KA", lat: 12.9716, lng: 77.5946 }],
    people: [
      { slug: "witness-14", role: "Protected witness, identified by number", claimStatus: "confirmed" },
      { slug: "justice-a-nagar", role: "Presiding judge", claimStatus: "confirmed" },
    ],
    organisations: [{ name: "District and Sessions Court (demonstration)", kind: "court", role: "Trial court" }],
    events: [
      { date: "2017-06-05", precision: "exact", title: "Testimony recorded in part", description: "A witness identified only as Witness 14 begins testimony. The court records a request for protection.", eventType: "hearing", confidence: "verified", cites: [0] },
      { date: "2017-09-18", precision: "exact", title: "Protection order passed", description: "The court passes an order directing relocation and a protected address. The order is recorded in full.", eventType: "order", confidence: "verified", cites: [0, 1] },
      { date: "2018-05-02", precision: "exact", title: "Trial restarts", description: "Following a transfer of the presiding officer, the trial restarts. The witness's earlier testimony is read back into the record.", eventType: "proceeding", confidence: "reported", cites: [1] },
      { date: "2021-11-15", precision: "exact", title: "Funding for relocation not recorded", description: "A review records that no budget line was created for the relocation ordered in 2017.", eventType: "finding", confidence: "reported", cites: [2] },
      { date: "2025-05-21", precision: "exact", title: "Matter listed for further evidence", description: "The court lists the matter for further evidence. No conclusion is recorded.", eventType: "hearing", confidence: "reported" },
    ],
    sources: [
      { title: "Court order, 18 September 2017 (demonstration)", sourceType: "court_record", credibility: "official", publisher: "District and Sessions Court (demonstration)", publishedOn: "2017-09-18" },
      { title: "Trial progress sheet (demonstration)", sourceType: "court_record", credibility: "official", publisher: "District and Sessions Court (demonstration)", publishedOn: "2018-05-02" },
      { title: "Administrative review note (demonstration)", sourceType: "government_report", credibility: "official", publisher: "Court administration (demonstration)", publishedOn: "2021-11-15" },
    ],
    statusHistory: [
      { status: "ongoing", changedAt: "2017-06-05T00:00:00Z", explanation: "Trial commenced and remains listed.", eventIndex: 0 },
    ],
    changeLog: [
      { changedAt: "2024-10-04T06:00:00Z", kind: "initial_publication", summary: "Published with identity withheld and court orders cited." },
      { changedAt: "2025-05-28T09:00:00Z", kind: "update", summary: "Added the May 2025 listing." },
    ],
    related: ["kotwali-nine-hours"],
  },
  {
    key: "duplicate-register",
    titleEn: "The Duplicate Register",
    summaryEn: "Two copies of one land register, a decade apart, and a completed inquiry into how the duplicate was created.",
    bodyEn: `A demonstration record of a concluded records case. The inquiry's finding, the disciplinary outcome and the corrective procedure now in force are each cited separately, so a reader can see which parts are established and which are procedural.`,
    category: "public-records-fraud",
    status: "concluded",
    sensitivity: "low",
    startedOn: "2009-02-17",
    lastEventOn: "2018-08-23",
    lastEditorialUpdate: "2022-11-02T07:20:00Z",
    cover: { url: "/assets/covers/duplicate-register.jpg", alt: "Illustrative photograph of two bound registers open side by side on a desk", credit: "Illustrative image generated for demonstration" },
    states: ["IN-RJ"],
    locations: [{ name: "Jaipur", kind: "city", stateCode: "IN-RJ", lat: 26.9124, lng: 75.7873 }],
    people: [
      { slug: "meera-vanjari", role: "Supervising officer at the time (documented)", claimStatus: "confirmed" },
      { slug: "farah-qureshi", role: "Auditor", claimStatus: "confirmed" },
    ],
    organisations: [{ name: "Sub-registrar office (demonstration)", kind: "government_office", role: "Register custodian" }],
    events: [
      { date: "2009-02-17", precision: "exact", title: "Duplicate volume discovered", description: "A second volume of the same register, with overlapping entry numbers, is discovered during routine indexing.", eventType: "record", confidence: "verified", cites: [0] },
      { date: "2010-06-09", precision: "exact", title: "Inquiry constituted", description: "The department constitutes an inquiry into the creation of the duplicate volume.", eventType: "proceeding", confidence: "verified", cites: [1] },
      { date: "2013-03-21", precision: "exact", title: "Inquiry report submitted", description: "The inquiry records that the duplicate was created through incorrect volume numbering and not through falsified entries.", eventType: "finding", confidence: "verified", cites: [1, 2] },
      { date: "2016-01-12", precision: "exact", title: "Corrective procedure issued", description: "A revised numbering and indexing procedure is issued, with quarterly audit checks.", eventType: "reform", confidence: "verified", cites: [2] },
      { date: "2018-08-23", precision: "exact", title: "File closed", description: "The department records compliance with the new procedure and closes the file.", eventType: "closure", confidence: "verified", cites: [3] },
    ],
    sources: [
      { title: "Register index comparison (demonstration)", sourceType: "primary_source", credibility: "primary_source", publisher: "Sub-registrar office (demonstration)", publishedOn: "2009-02-17" },
      { title: "Inquiry report (demonstration)", sourceType: "government_report", credibility: "official", publisher: "Department of Registration (demonstration)", publishedOn: "2013-03-21" },
      { title: "Revised numbering circular (demonstration)", sourceType: "government_report", credibility: "official", publisher: "Department of Registration (demonstration)", publishedOn: "2016-01-12" },
      { title: "Closure note (demonstration)", sourceType: "other", credibility: "official", publisher: "Department of Registration (demonstration)", publishedOn: "2018-08-23" },
    ],
    statusHistory: [
      { status: "ongoing", changedAt: "2009-02-17T00:00:00Z", explanation: "Inquiry process commenced.", eventIndex: 0 },
      { status: "concluded", changedAt: "2018-08-23T00:00:00Z", explanation: "File closed after compliance with the corrective procedure was recorded.", eventIndex: 4 },
    ],
    changeLog: [
      { changedAt: "2022-11-02T07:20:00Z", kind: "initial_publication", summary: "Concluded records case published." },
    ],
    related: ["kolarpeth-ledger"],
  },
  {
    key: "night-shift-weaving",
    titleEn: "Night Shift at the Weaving Unit",
    summaryEn: "A factory inspection record, an injury register that was not maintained, and a labour department review still in progress.",
    bodyEn: `A demonstration record on labour enforcement. The archive records the inspection findings and the gaps in the unit's own registers, and marks the departmental review as pending rather than drawing an inference about working conditions beyond what inspectors documented.`,
    category: "labour-rights",
    status: "under-review",
    sensitivity: "medium",
    startedOn: "2022-01-11",
    lastEventOn: "2025-08-09",
    lastEditorialUpdate: "2025-08-14T11:30:00Z",
    cover: { url: "/assets/covers/weaving-unit.jpg", alt: "Illustrative photograph of empty looms in a dim weaving shed with a shaft of light", credit: "Illustrative image generated for demonstration" },
    states: ["IN-HR"],
    locations: [
      { name: "Gurugram", kind: "city", stateCode: "IN-HR", lat: 28.4595, lng: 77.0266 },
      { name: "Faridabad", kind: "district", stateCode: "IN-HR", lat: 28.4089, lng: 77.3178 },
    ],
    people: [{ slug: "ramesh-tudu", role: "Worker named in the inspection record", claimStatus: "confirmed" }],
    organisations: [{ name: "District Labour Department (demonstration)", kind: "regulator", role: "Inspecting authority" }],
    events: [
      { date: "2022-01-11", precision: "exact", title: "Inspection conducted", description: "An inspection records that the unit's injury register had not been maintained for the preceding eight months.", eventType: "inspection", confidence: "verified", cites: [0] },
      { date: "2022-04-27", precision: "exact", title: "Show-cause notice issued", description: "The department issues a show-cause notice to the unit.", eventType: "order", confidence: "verified", cites: [0, 1] },
      { date: "2023-07-19", precision: "exact", title: "Unit reply filed", description: "The unit files a reply stating the register was computerised. No computerised record was produced.", eventType: "correspondence", confidence: "reported", cites: [1] },
      { date: "2024-12-03", precision: "exact", title: "Review committee constituted", description: "A departmental review committee is constituted to hear the matter.", eventType: "proceeding", confidence: "reported", cites: [2] },
      { date: "2025-08-09", precision: "exact", title: "Review pending", description: "The review remains pending with no recorded recommendation.", eventType: "note", confidence: "reported" },
    ],
    sources: [
      { title: "Inspection report (demonstration)", sourceType: "government_report", credibility: "official", publisher: "District Labour Department (demonstration)", publishedOn: "2022-01-11" },
      { title: "Show-cause notice and reply (demonstration)", sourceType: "government_report", credibility: "official", publisher: "District Labour Department (demonstration)", publishedOn: "2022-04-27" },
      { title: "Review committee order (demonstration)", sourceType: "other", credibility: "unverified", publisher: "District Labour Department (demonstration)", publishedOn: "2024-12-03" },
    ],
    statusHistory: [
      { status: "ongoing", changedAt: "2022-01-11T00:00:00Z", explanation: "Inspection opened enforcement action.", eventIndex: 0 },
      { status: "under-review", changedAt: "2024-12-03T00:00:00Z", explanation: "Departmental review committee constituted and hearing the matter.", eventIndex: 3 },
    ],
    changeLog: [
      { changedAt: "2024-12-20T10:00:00Z", kind: "initial_publication", summary: "Case published with inspection records." },
      { changedAt: "2025-08-14T11:30:00Z", kind: "update", summary: "Added August 2025 status note." },
    ],
    related: ["kolarpeth-ledger"],
  },
  {
    key: "bridge-not-built",
    titleEn: "The Bridge That Was Not Built",
    summaryEn: "A sanctioned footbridge, four revised estimates, and a village that still crosses by boat in the monsoon.",
    bodyEn: `A demonstration record on public infrastructure. The archive follows the paperwork — sanctions, revised estimates and site reports — without asserting that any officer or contractor acted improperly. The gap between sanction and delivery is documented; its cause is not.`,
    category: "public-infrastructure",
    status: "ongoing",
    sensitivity: "low",
    startedOn: "2018-11-06",
    lastEventOn: "2025-10-02",
    lastEditorialUpdate: "2025-10-06T07:40:00Z",
    cover: { url: "/assets/covers/bridge-not-built.jpg", alt: "Illustrative photograph of a small boat crossing a wide mountain river in monsoon light", credit: "Illustrative image generated for demonstration" },
    states: ["IN-UK", "IN-UP"],
    locations: [
      { name: "Chamoli", kind: "district", stateCode: "IN-UK", lat: 30.4043, lng: 79.3193 },
      { name: "Dehradun", kind: "city", stateCode: "IN-UK", lat: 30.3165, lng: 78.0322 },
      { name: "Bijnor", kind: "district", stateCode: "IN-UP", lat: 29.3724, lng: 78.1357 },
    ],
    people: [{ slug: "devraj-kulkarni", role: "Contractor named in the award record", claimStatus: "alleged" }],
    organisations: [{ name: "Public Works Department (demonstration)", kind: "government_department", role: "Executing agency" }],
    events: [
      { date: "2018-11-06", precision: "exact", title: "Footbridge sanctioned", description: "A footbridge is sanctioned for a river crossing used by three villages.", eventType: "sanction", confidence: "verified", cites: [0] },
      { date: "2020-02-19", precision: "exact", title: "First revised estimate", description: "A revised estimate increases cost by a documented margin, citing access road conditions.", eventType: "record", confidence: "verified", cites: [1] },
      { date: "2021-07-29", precision: "exact", title: "Contract awarded", description: "The work is awarded. The award record names the contractor and the completion date.", eventType: "contract", confidence: "verified", cites: [1, 2] },
      { date: "2023-04-11", precision: "exact", title: "Site recorded as inaccessible", description: "A site report records that no work has begun and that the site is inaccessible during the monsoon.", eventType: "site_report", confidence: "reported", cites: [2] },
      { date: "2024-09-17", precision: "month", dateLabel: "September 2024", title: "Third revised estimate", description: "A further revised estimate is submitted. No completion date is recorded.", eventType: "record", confidence: "verified", cites: [3] },
      { date: "2025-10-02", precision: "exact", title: "Work not begun", description: "The archive's most recent site record shows no construction. The status remains Ongoing.", eventType: "site_report", confidence: "reported", cites: [3] },
    ],
    sources: [
      { title: "Sanction order (demonstration)", sourceType: "government_report", credibility: "official", publisher: "Public Works Department (demonstration)", publishedOn: "2018-11-06" },
      { title: "Revised estimate, 2020 (demonstration)", sourceType: "government_report", credibility: "official", publisher: "Public Works Department (demonstration)", publishedOn: "2020-02-19" },
      { title: "Contract award record (demonstration)", sourceType: "court_record", credibility: "official", publisher: "Public Works Department (demonstration)", publishedOn: "2021-07-29" },
      { title: "Site inspection notes (demonstration)", sourceType: "other", credibility: "unverified", publisher: "Community group (fiction)", publishedOn: "2025-10-02", note: "Fictional notes supplied by a community group; not independently verified by the archive." },
    ],
    documents: [
      { title: "Sanction order (demonstration)", docType: "sanction_order", issuingAuthority: "Public Works Department (demonstration)", publisher: "Demonstration publisher", externalUrl: "https://example.gov.in/demo/sanction-order", documentDate: "2018-11-06" },
      { title: "Revised estimate, 2024 (demonstration)", docType: "estimate", issuingAuthority: "Public Works Department (demonstration)", publisher: "Demonstration publisher", externalUrl: "https://example.gov.in/demo/revised-estimate-2024", documentDate: "2024-09-17" },
    ],
    statusHistory: [
      { status: "ongoing", changedAt: "2018-11-06T00:00:00Z", explanation: "Sanction recorded; the project remains on the books.", eventIndex: 0 },
    ],
    changeLog: [
      { changedAt: "2024-10-02T08:00:00Z", kind: "initial_publication", summary: "Case published with sanction and estimate records." },
      { changedAt: "2025-10-06T07:40:00Z", kind: "update", summary: "Added the October 2025 site observation and noted that no construction is recorded." },
    ],
    related: ["bhojpur-river-fence", "salt-in-the-well"],
  },
];

export const seedTimelineHighlights = [
  { year: 1998, labelEn: "An unrecovered file enters the archive", caseKey: "missing-file-1998" },
  { year: 2009, labelEn: "A duplicate register is discovered", caseKey: "duplicate-register" },
  { year: 2011, labelEn: "Conflicting survey maps reach a district office", caseKey: "bhojpur-river-fence" },
  { year: 2013, labelEn: "A salinity complaint is registered", caseKey: "salt-in-the-well" },
  { year: 2016, labelEn: "A ward ledger stops", caseKey: "kolarpeth-ledger" },
  { year: 2017, labelEn: "A protection order is passed", caseKey: "witness-14" },
  { year: 2018, labelEn: "A footbridge is sanctioned", caseKey: "bridge-not-built" },
  { year: 2019, labelEn: "A nine-hour gap is recorded", caseKey: "kotwali-nine-hours" },
  { year: 2021, labelEn: "Two scene logs diverge", caseKey: "devpuri-chalk-line" },
  { year: 2022, labelEn: "An injury register is found unmaintained", caseKey: "night-shift-weaving" },
  { year: 2025, labelEn: "Corrections and updates recorded across the archive" },
];

export const seedYearOverviews: { year: number; introEn: string }[] = [
  { year: 1998, introEn: "The earliest material in this demonstration archive. Records from this period are sparse and paper-based, and the archive marks documentation gaps explicitly rather than filling them." },
  { year: 2018, introEn: "A year in which several demonstration records were either sanctioned or re-listed. Coverage is uneven: the archive holds fuller documentation for urban records than for district-level filings." },
  { year: 2024, introEn: "Most demonstration records show at least one documented development this year. Counts here reflect only what the archive holds, not the total number of such matters in India." },
  { year: 2025, introEn: "The current year's records are necessarily incomplete: several matters are listed but not concluded, and updates will continue to be added as documents become available." },
];

export const seedFaq = [
  { topic: "archive", q: "How is the archive organised?", a: "Cases are browsable chronologically, by category, state, status and year. The complete archive is a single filterable page; every case also appears on the year, category and state pages that its records support." },
  { topic: "archive", q: "Why is chronological order the only standard sort?", a: "Priority scores are internal editorial tooling. Public ordering is chronological so that the archive does not rank grief, urgency or attention. Filters narrow the set; they never re-rank it." },
  { topic: "case-ids", q: "What is a Case ID?", a: "A permanent identifier in the form #UIXXYYZZ, issued once when a case is created. It never changes, even if the title, status or content changes, and it is the only identifier in the public case URL." },
  { topic: "case-ids", q: "Can I search by Case ID?", a: "Yes. Enter the identifier with or without the leading #, in any letter case, in the search field." },
  { topic: "qr-codes", q: "What is encoded in a case QR code?", a: "Only permanent identity: the canonical case URL, the Case ID, the case title at the time of issuance, a short description and the publisher name. Status, statistics and recent developments are deliberately excluded, and the payload cannot be changed through any ordinary admin edit." },
  { topic: "qr-codes", q: "Can a QR payload be edited if a case is renamed?", a: "No. The issued identity payload is pinned at creation with a stored hash and a database trigger that rejects updates. The destination page can change; the issued identity cannot." },
  { topic: "sources", q: "What do the credibility labels mean?", a: "They describe the source, not the truth of every statement inside it: Official, Primary Source, Independent Reporting and Unverified. Where a document is unverified, the label says so." },
  { topic: "sources", q: "How do you separate facts from allegations?", a: "Every timeline event carries a confidence state — verified, reported, alleged, disputed or unverified — and every person-role link is marked confirmed, alleged or disputed." },
  { topic: "corrections", q: "How do I report an error?", a: "Use the corrections form. Corrections are reviewed by a person, and accepted corrections appear in the case's public change log with an explanation of what changed and why." },
  { topic: "submissions", q: "Will my submission be published automatically?", a: "No. Every submission enters a private moderation queue and requires human review, source verification and explicit publication approval." },
  { topic: "submissions", q: "Do I need an account to submit?", a: "No account is required. Submissions are rate limited and processed without creating public user profiles." },
  { topic: "privacy", q: "Do you host the documents you cite?", a: "No. The document index stores metadata and links to the original publisher. Files are never mirrored, proxied or re-uploaded." },
  { topic: "privacy", q: "What personal data is stored about visitors?", a: "No visitor accounts exist. For abuse prevention, submissions store a keyed hash of the network address rather than the address itself, and those records are purged on the retention schedule described in the legal centre." },
  { topic: "downloads", q: "What can I download?", a: "Case PDFs generated from published records, with the permanent Case ID and QR identity on the cover, and dataset exports where the records permit redistribution. Draft and moderation data are never included." },
  { topic: "downloads", q: "Why does an export show a version and timestamp?", a: "Because published content changes. Each export records the version of the case and the time it was generated, so a printed copy can be tied back to the record it came from." },
];
