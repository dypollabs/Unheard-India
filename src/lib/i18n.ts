/**
 * Localisation architecture.
 *
 * - English is the default. The preference is stored in the `ui-lang` cookie
 *   and applies to every page for the duration of the visit, even though the
 *   toggle is only rendered on the homepage.
 * - `?lang=hi` (or `?lang=en`) is honoured as an explicit, shareable override
 *   and is what hreflang alternates point to, so a Hindi URL exists without
 *   duplicating every route.
 * - Editorial content is only shown in Hindi when a *verified* translation
 *   exists (`cases.translation_status = 'verified'` and a Hindi title). Where
 *   it does not, the interface says so explicitly rather than passing English
 *   off as Hindi.
 */
export type Locale = "en" | "hi";
export const LOCALE_COOKIE = "ui-lang";
export const DEFAULT_LOCALE: Locale = "en";

type Dict = Record<string, { en: string; hi: string }>;

export const dictionary: Dict = {
  "site.name": { en: "Unheard India", hi: "अनहर्ड इंडिया" },
  "site.tagline": { en: "An archive of documented Indian cases, investigations and proceedings.", hi: "भारतीय मामलों, जाँचों और कार्यवाहियों का दस्तावेज़ी संग्रह।" },
  "nav.home": { en: "Home", hi: "मुख्य पृष्ठ" },
  "nav.archive": { en: "Complete archive", hi: "संपूर्ण संग्रह" },
  "nav.explore": { en: "Explore", hi: "अन्वेषण" },
  "nav.people": { en: "People", hi: "व्यक्ति" },
  "nav.states": { en: "States", hi: "राज्य" },
  "nav.status": { en: "Case status", hi: "मामले की स्थिति" },
  "nav.insights": { en: "Insights", hi: "विश्लेषण" },
  "nav.documents": { en: "Documents", hi: "दस्तावेज़" },
  "nav.timeline": { en: "National timeline", hi: "राष्ट्रीय समयरेखा" },
  "nav.methodology": { en: "Methodology", hi: "कार्यप्रणाली" },
  "nav.about": { en: "About", hi: "परिचय" },
  "nav.contact": { en: "Contact", hi: "संपर्क" },
  "nav.legal": { en: "Legal & transparency", hi: "विधिक और पारदर्शिता" },
  "nav.faq": { en: "FAQ", hi: "सामान्य प्रश्न" },
  "nav.yearArchive": { en: "Year archive", hi: "वर्ष संग्रह" },
  "nav.network": { en: "Case network", hi: "मामला नेटवर्क" },
  "nav.sitemap": { en: "Site map", hi: "साइट मानचित्र" },
  "nav.search": { en: "Search the archive", hi: "संग्रह में खोजें" },
  "nav.menu": { en: "Menu", hi: "मेन्यू" },
  "nav.close": { en: "Close", hi: "बंद करें" },
  "search.placeholder": { en: "Search cases, people, places, IDs…", hi: "मामले, व्यक्ति, स्थान, आईडी खोजें…" },
  "search.submit": { en: "Search", hi: "खोजें" },
  "search.results": { en: "results", hi: "परिणाम" },
  "search.noResults": { en: "No records matched. Try a shorter phrase, a Case ID, or a different spelling.", hi: "कोई अभिलेख नहीं मिला। छोटा वाक्यांश, केस आईडी या दूसरी वर्तनी आज़माएँ।" },
  "search.advanced": { en: "Advanced filters", hi: "विस्तृत फ़िल्टर" },
  "home.hero.eyebrow": { en: "A public-interest archive", hi: "एक लोकहितकारी संग्रह" },
  "home.hero.title": { en: "The record, kept open.", hi: "अभिलेख, खुला हुआ।" },
  "home.hero.intro": {
    en: "Unheard India documents cases, investigations, proceedings and their consequences — chronologically, with sources attached and gaps left visible.",
    hi: "अनहर्ड इंडिया मामलों, जाँचों, कार्यवाहियों और उनके परिणामों को कालक्रम में प्रलेखित करता है — स्रोतों के साथ, और रिक्तियों को छिपाए बिना।",
  },
  "home.featured": { en: "Featured cases", hi: "चयनित मामले" },
  "home.featured.note": { en: "Featured by the editorial desk. Featured status never changes the archive's chronological order.", hi: "संपादकीय डेस्क द्वारा चयनित। चयनित होना संग्रह के कालक्रम को कभी नहीं बदलता।" },
  "home.categories": { en: "Browse by category", hi: "श्रेणी के अनुसार देखें" },
  "home.states": { en: "Browse by state & territory", hi: "राज्य और क्षेत्र के अनुसार देखें" },
  "home.recent": { en: "Recently updated", hi: "हाल में अद्यतन" },
  "home.recent.note": { en: "Only cases with a documented editorial update appear here.", hi: "यहाँ केवल वे मामले दिखते हैं जिनका प्रलेखित संपादकीय अद्यतन है।" },
  "home.archivePreview": { en: "From the complete archive", hi: "संपूर्ण संग्रह से" },
  "home.archivePreview.cta": { en: "Explore complete archive", hi: "संपूर्ण संग्रह देखें" },
  "home.timeline": { en: "National timeline", hi: "राष्ट्रीय समयरेखा" },
  "home.timeline.note": { en: "Selected documented milestones. Each point links to the case that holds the record.", hi: "चयनित प्रलेखित पड़ाव। प्रत्येक बिंदु उस मामले से जुड़ा है जिसमें अभिलेख है।" },
  "home.stats": { en: "The archive in numbers", hi: "संख्याओं में संग्रह" },
  "home.stats.note": { en: "Counts are computed from published records at request time. Definitions are published in the methodology.", hi: "गणनाएँ प्रकाशित अभिलेखों से प्रत्येक अनुरोध पर की जाती हैं। परिभाषाएँ कार्यप्रणाली में प्रकाशित हैं।" },
  "card.status": { en: "Status", hi: "स्थिति" },
  "card.started": { en: "Started", hi: "प्रारंभ" },
  "card.development": { en: "Major development", hi: "प्रमुख घटनाक्रम" },
  "card.current": { en: "Current status", hi: "वर्तमान स्थिति" },
  "card.locations": { en: "Locations", hi: "स्थान" },
  "card.updated": { en: "Updated", hi: "अद्यतन" },
  "card.viewCase": { en: "Open case", hi: "मामला खोलें" },
  "case.overview": { en: "Overview", hi: "अवलोकन" },
  "case.keyFacts": { en: "Key facts", hi: "मुख्य तथ्य" },
  "case.timeline": { en: "Timeline", hi: "समयरेखा" },
  "case.people": { en: "People", hi: "व्यक्ति" },
  "case.locations": { en: "Locations", hi: "स्थान" },
  "case.documents": { en: "Documents", hi: "दस्तावेज़" },
  "case.references": { en: "References", hi: "संदर्भ" },
  "case.related": { en: "Related cases", hi: "संबंधित मामले" },
  "case.changeLog": { en: "Change log & corrections", hi: "परिवर्तन और सुधार" },
  "case.statusHistory": { en: "Status history", hi: "स्थिति इतिहास" },
  "case.credits": { en: "Credits", hi: "श्रेय" },
  "case.mode.normal": { en: "Editorial view", hi: "संपादकीय दृश्य" },
  "case.mode.immersive": { en: "Immersive timeline", hi: "गहन समयरेखा" },
  "case.download": { en: "Download PDF", hi: "पीडीएफ डाउनलोड करें" },
  "case.share": { en: "Share", hi: "साझा करें" },
  "case.qr": { en: "Permanent identity QR", hi: "स्थायी पहचान क्यूआर" },
  "case.sensitivity": { en: "Sensitivity", hi: "संवेदनशीलता" },
  "case.lastUpdated": { en: "Last editorial update", hi: "अंतिम संपादकीय अद्यतन" },
  "case.demoNotice": { en: "Demonstration record. This case is fictional and exists to show how the archive works.", hi: "प्रदर्शन अभिलेख। यह मामला काल्पनिक है और संग्रह कैसे काम करता है यह दिखाने के लिए है।" },
  "case.hindiUnavailable": { en: "This record is currently available in English only.", hi: "यह अभिलेख अभी केवल अंग्रेज़ी में उपलब्ध है।" },
  "case.confidence.verified": { en: "Verified / documented", hi: "सत्यापित / प्रलेखित" },
  "case.confidence.reported": { en: "Reported", hi: "सूचित" },
  "case.confidence.alleged": { en: "Alleged", hi: "आरोपित" },
  "case.confidence.disputed": { en: "Disputed", hi: "विवादित" },
  "case.confidence.unverified": { en: "Unverified", hi: "असत्यापित" },
  "archive.title": { en: "Complete archive", hi: "संपूर्ण संग्रह" },
  "archive.filters": { en: "Filters", hi: "फ़िल्टर" },
  "archive.category": { en: "Category", hi: "श्रेणी" },
  "archive.state": { en: "State or territory", hi: "राज्य या क्षेत्र" },
  "archive.status": { en: "Status", hi: "स्थिति" },
  "archive.year": { en: "Year", hi: "वर्ष" },
  "archive.sort": { en: "Order", hi: "क्रम" },
  "archive.sort.chrono": { en: "Chronological (newest first)", hi: "कालक्रम (नवीनतम पहले)" },
  "archive.reset": { en: "Reset filters", hi: "फ़िल्टर हटाएँ" },
  "archive.grid": { en: "Grid", hi: "ग्रिड" },
  "archive.list": { en: "List", hi: "सूची" },
  "archive.empty": { en: "No published cases match these filters.", hi: "इन फ़िल्टर से कोई प्रकाशित मामला नहीं मिला।" },
  "pagination.previous": { en: "Previous", hi: "पिछला" },
  "pagination.next": { en: "Next", hi: "अगला" },
  "pagination.page": { en: "Page", hi: "पृष्ठ" },
  "footer.aboutTitle": { en: "About Unheard India", hi: "अनहर्ड इंडिया के बारे में" },
  "footer.about": {
    en: "An independent public-interest archive documenting cases, investigations, proceedings and their consequences across India. Records are published only after editorial review, with sources attached and uncertainty stated.",
    hi: "भारत भर के मामलों, जाँचों, कार्यवाहियों और उनके परिणामों को प्रलेखित करने वाला एक स्वतंत्र लोकहितकारी संग्रह। अभिलेख संपादकीय समीक्षा के बाद ही प्रकाशित होते हैं, स्रोतों के साथ।",
  },
  "footer.theme": { en: "Appearance", hi: "रूप" },
  "footer.theme.light": { en: "Light", hi: "हल्का" },
  "footer.theme.dark": { en: "Dark", hi: "गहरा" },
  "footer.contactNote": { en: "Contact channels are placeholders until real addresses are supplied.", hi: "वास्तविक पते मिलने तक संपर्क माध्यम प्लेसहोल्डर हैं।" },
  "common.readMore": { en: "Read more", hi: "और पढ़ें" },
  "common.all": { en: "All", hi: "सभी" },
  "common.loading": { en: "Loading", hi: "लोड हो रहा है" },
  "common.backHome": { en: "Back to homepage", hi: "मुख्य पृष्ठ पर लौटें" },
  "common.skip": { en: "Skip to content", hi: "सामग्री पर जाएँ" },
  "common.viewAll": { en: "View all", hi: "सभी देखें" },
  "common.caseId": { en: "Case ID", hi: "केस आईडी" },
  "common.illustrative": { en: "Illustrative image", hi: "उदाहरणात्मक चित्र" },
};

export function t(key: string, locale: Locale): string {
  const entry = dictionary[key];
  if (!entry) return key;
  return entry[locale] ?? entry.en;
}

export function translator(locale: Locale) {
  return (key: string) => t(key, locale);
}

export function normaliseLocale(value: string | undefined | null): Locale {
  return value === "hi" ? "hi" : "en";
}

export function localeFromCookies(cookieValue: string | undefined, searchParam?: string): Locale {
  if (searchParam === "hi" || searchParam === "en") return searchParam;
  return normaliseLocale(cookieValue);
}

/** Editorial content picker that never claims Hindi when none exists. */
export function pickLocalised(
  locale: Locale,
  fields: { en: string | null | undefined; hi: string | null | undefined; verified?: boolean },
): { text: string; language: Locale; hasHindi: boolean } {
  const hasHindi = Boolean(fields.hi && fields.verified !== false);
  if (locale === "hi" && hasHindi) return { text: fields.hi as string, language: "hi", hasHindi };
  return { text: fields.en ?? "", language: "en", hasHindi };
}
