import type { Locale } from './types';

export interface UiDictionary {
  brandName: string;
  brandSubtitle: string;
  skipToMain: string;
  nav: {
    archive: string;
    states: string;
    timeline: string;
    insights: string;
    people: string;
    documents: string;
    methodology: string;
    submit: string;
    searchPlaceholder: string;
    searchButton: string;
    more: string;
    categories: string;
    status: string;
    faq: string;
    contact: string;
    legal: string;
    sitemap: string;
    admin: string;
    menu: string;
    closeMenu: string;
  };
  hero: {
    headline: string;
    lead: string;
    primaryCta: string;
    secondaryCta: string;
    prevFeatured: string;
    nextFeatured: string;
    featuredLabel: string;
    plateCaption: string;
  };
  sections: {
    featuredCases: string;
    browseCategoryState: string;
    categoriesLabel: string;
    statesQuickLink: string;
    recentlyUpdated: string;
    timelineShowcase: string;
    openFullTimeline: string;
    archivePreview: string;
    exploreCompleteArchive: string;
    nationalTimeline: string;
    archiveFigures: string;
    asOfLabel: string;
    methodologyLink: string;
  };
  casePage: {
    normalMode: string;
    immersiveMode: string;
    exitImmersive: string;
    permanentId: string;
    qrIdentity: string;
    qrNote: string;
    overview: string;
    keyFacts: string;
    peopleAndRoles: string;
    locationsRoute: string;
    timeline: string;
    evidenceWall: string;
    sources: string;
    documents: string;
    statusHistory: string;
    changeLog: string;
    relatedCases: string;
    credits: string;
    limitations: string;
    downloadPdf: string;
    exportJson: string;
    copyLink: string;
    copied: string;
    lastUpdated: string;
    demoNotice: string;
  };
  footer: {
    aboutHeading: string;
    aboutBody: string;
    archiveCol: string;
    referenceCol: string;
    legalCol: string;
    themeLabel: string;
    lightMode: string;
    darkMode: string;
    languageHint: string;
    illustrativeNote: string;
    copyrightNote: string;
  };
  demoBanner: string;
}

export const DICTIONARY: Record<Locale, UiDictionary> = {
  en: {
    brandName: 'Unheard India',
    brandSubtitle: 'Public-interest investigative archive',
    skipToMain: 'Skip to main content',
    nav: {
      archive: 'Archive',
      states: 'States',
      timeline: 'Timeline',
      insights: 'Insights',
      people: 'People',
      documents: 'Documents',
      methodology: 'Methodology',
      submit: 'Submit Record',
      searchPlaceholder: 'Search cases, #UI ID, states, people, sources',
      searchButton: 'Search',
      more: 'Index',
      categories: 'Categories',
      status: 'Status',
      faq: 'FAQ',
      contact: 'Contact',
      legal: 'Legal Centre',
      sitemap: 'Sitemap',
      admin: 'Control Panel',
      menu: 'Menu',
      closeMenu: 'Close menu',
    },
    hero: {
      headline: 'Public records, preserved with evidence.',
      lead: 'An editorial archive tracing inquiries, court proceedings, documents, and outcomes across India.',
      primaryCta: 'Open Complete Archive',
      secondaryCta: 'Read Methodology',
      prevFeatured: 'Previous featured record',
      nextFeatured: 'Next featured record',
      featuredLabel: 'Featured sample',
      plateCaption: 'Editorial archival plate. Illustrative artwork, not case evidence.',
    },
    sections: {
      featuredCases: 'Featured Records',
      browseCategoryState: 'Browse by Category and State',
      categoriesLabel: 'Archive Categories',
      statesQuickLink: 'Open India Map and State Index',
      recentlyUpdated: 'Recently Updated',
      timelineShowcase: 'Timeline Showcase',
      openFullTimeline: 'Open National Timeline',
      archivePreview: 'Archive Preview and Indicators',
      exploreCompleteArchive: 'Explore Complete Archive',
      nationalTimeline: 'National Timeline',
      archiveFigures: 'Published Record Summary',
      asOfLabel: 'As of',
      methodologyLink: 'How these counts are calculated',
    },
    casePage: {
      normalMode: 'Normal Mode',
      immersiveMode: 'Immersive Timeline',
      exitImmersive: 'Return to Normal Mode',
      permanentId: 'Permanent Case ID',
      qrIdentity: 'Immutable QR Identity',
      qrNote: 'Encodes only the permanent Case ID and canonical URL. Never changes with case updates.',
      overview: 'Case Overview',
      keyFacts: 'Key Facts and Classification',
      peopleAndRoles: 'People and Documented Roles',
      locationsRoute: 'Locations and Multi-Site Route',
      timeline: 'Interactive Case Timeline',
      evidenceWall: 'Event-Linked Visual Material',
      sources: 'Numbered References',
      documents: 'Linked External Documents',
      statusHistory: 'Status History',
      changeLog: 'Update and Correction Log',
      relatedCases: 'Related Records',
      credits: 'Research Credits',
      limitations: 'Limitations of This Record',
      downloadPdf: 'Download Case PDF',
      exportJson: 'Export JSON',
      copyLink: 'Copy permanent link',
      copied: 'Copied',
      lastUpdated: 'Last updated',
      demoNotice: 'Illustrative demo record. All details, references, and IDs are synthetic fixtures for software verification.',
    },
    footer: {
      aboutHeading: 'About Unheard India',
      aboutBody:
        'Unheard India documents public-interest incidents, inquiries, court proceedings, and long-term outcomes using neutral sourcing and explicit claim classification. It does not replace courts, investigators, or official public records.',
      archiveCol: 'Archive',
      referenceCol: 'Reference',
      legalCol: 'Transparency',
      themeLabel: 'Appearance',
      lightMode: 'Light paper',
      darkMode: 'Dark slate',
      languageHint: 'Switch between English and Hindi on the homepage.',
      illustrativeNote: 'Illustrations on demo plates are editorial artwork, not documentary evidence.',
      copyrightNote: 'Unheard India. Public-interest archive record. Legal review pending prior to live launch.',
    },
    demoBanner:
      'Demonstration mode: showing 6 clearly labelled synthetic fixture records because no live published records are loaded yet. Set ALLOW_DEMO_FIXTURES=false to disable.',
  },
  hi: {
    brandName: 'अनहर्ड इंडिया',
    brandSubtitle: 'जनहित खोजी अभिलेखागार',
    skipToMain: 'मुख्य सामग्री पर जाएं',
    nav: {
      archive: 'अभिलेखागार',
      states: 'राज्य',
      timeline: 'समयरेखा',
      insights: 'आँकड़े',
      people: 'व्यक्ति',
      documents: 'दस्तावेज़',
      methodology: 'कार्यप्रणाली',
      submit: 'जानकारी भेजें',
      searchPlaceholder: 'मामले, #UI आईडी, राज्य, व्यक्ति या स्रोत खोजें',
      searchButton: 'खोजें',
      more: 'सूची',
      categories: 'श्रेणियाँ',
      status: 'स्थिति',
      faq: 'सामान्य प्रश्न',
      contact: 'संपर्क',
      legal: 'कानूनी केंद्र',
      sitemap: 'साइटमैप',
      admin: 'नियंत्रण कक्ष',
      menu: 'मेनू',
      closeMenu: 'मेनू बंद करें',
    },
    hero: {
      headline: 'साक्ष्य के साथ सुरक्षित सार्वजनिक अभिलेख।',
      lead: 'भारत भर की जाँचों, न्यायालयी कार्यवाहियों, दस्तावेज़ों और परिणामों को जोड़ने वाला एक संपादकीय अभिलेखागार।',
      primaryCta: 'संपूर्ण अभिलेखागार खोलें',
      secondaryCta: 'कार्यप्रणाली पढ़ें',
      prevFeatured: 'पिछला प्रमुख अभिलेख',
      nextFeatured: 'अगला प्रमुख अभिलेख',
      featuredLabel: 'प्रमुख नमूना',
      plateCaption: 'संपादकीय अभिलेखीय चित्र। यह प्रतीकात्मक कलाकृति है, वास्तविक साक्ष्य नहीं।',
    },
    sections: {
      featuredCases: 'प्रमुख अभिलेख',
      browseCategoryState: 'श्रेणी और राज्य के अनुसार देखें',
      categoriesLabel: 'अभिलेखागार श्रेणियाँ',
      statesQuickLink: 'भारत मानचित्र और राज्य सूची खोलें',
      recentlyUpdated: 'हाल ही में अद्यतित',
      timelineShowcase: 'समयरेखा झलक',
      openFullTimeline: 'राष्ट्रीय समयरेखा खोलें',
      archivePreview: 'अभिलेखागार झलक और संकेतक',
      exploreCompleteArchive: 'संपूर्ण अभिलेखागार देखें',
      nationalTimeline: 'राष्ट्रीय समयरेखा',
      archiveFigures: 'प्रकाशित अभिलेख सारांश',
      asOfLabel: 'तिथि तक',
      methodologyLink: 'ये आँकड़े कैसे गिने जाते हैं',
    },
    casePage: {
      normalMode: 'सामान्य दृश्य',
      immersiveMode: 'इमर्सिव समयरेखा',
      exitImmersive: 'सामान्य दृश्य पर लौटें',
      permanentId: 'स्थायी मामला आईडी',
      qrIdentity: 'अपरिवर्तनीय क्यूआर पहचान',
      qrNote: 'इसमें केवल स्थायी मामला आईडी और मूल यूआरएल दर्ज है। यह कभी नहीं बदलता।',
      overview: 'मामले का सारांश',
      keyFacts: 'प्रमुख तथ्य और वर्गीकरण',
      peopleAndRoles: 'व्यक्ति और प्रलेखित भूमिकाएँ',
      locationsRoute: 'स्थान और बहु-स्थलीय मार्ग',
      timeline: 'संवादात्मक समयरेखा',
      evidenceWall: 'घटना से जुड़ी दृश्य सामग्री',
      sources: 'क्रमांकित संदर्भ',
      documents: 'बाहरी दस्तावेज़ लिंक',
      statusHistory: 'स्थिति इतिहास',
      changeLog: 'अद्यतन और सुधार लॉग',
      relatedCases: 'संबंधित अभिलेख',
      credits: 'शोध श्रेय',
      limitations: 'इस अभिलेख की सीमाएँ',
      downloadPdf: 'पीडीएफ डाउनलोड करें',
      exportJson: 'JSON निर्यात करें',
      copyLink: 'स्थायी लिंक कॉपी करें',
      copied: 'कॉपी हो गया',
      lastUpdated: 'अंतिम अद्यतन',
      demoNotice: 'प्रतीकात्मक डेमो अभिलेख। सभी विवरण, संदर्भ और आईडी सॉफ़्टवेयर सत्यापन के लिए बनाए गए नमूने हैं।',
    },
    footer: {
      aboutHeading: 'अनहर्ड इंडिया के बारे में',
      aboutBody:
        'अनहर्ड इंडिया निष्पक्ष स्रोतों और स्पष्ट दावा वर्गीकरण के साथ जनहित घटनाओं, जाँचों और न्यायालयी कार्यवाहियों को दर्ज करता है। यह न्यायालयों या आधिकारिक अभिलेखों का विकल्प नहीं है।',
      archiveCol: 'अभिलेखागार',
      referenceCol: 'संदर्भ',
      legalCol: 'पारदर्शिता',
      themeLabel: 'प्रदर्शन',
      lightMode: 'हल्का कागज़',
      darkMode: 'गहरा स्लेट',
      languageHint: 'अंग्रेज़ी और हिंदी बदलने के लिए मुख्य पृष्ठ पर जाएँ।',
      illustrativeNote: 'डेमो प्लेट के चित्र संपादकीय कलाकृति हैं, वास्तविक दस्तावेज़ी साक्ष्य नहीं।',
      copyrightNote: 'अनहर्ड इंडिया। जनहित अभिलेखागार। लाइव प्रकाशन से पूर्व कानूनी समीक्षा लंबित।',
    },
    demoBanner:
      'डेमो मोड: अभी कोई लाइव प्रकाशित अभिलेख लोड न होने के कारण 6 स्पष्ट रूप से चिह्नित प्रतीकात्मक नमूना अभिलेख दिखाए जा रहे हैं। बंद करने के लिए ALLOW_DEMO_FIXTURES=false सेट करें।',
  },
};

export const LOCALE_COOKIE_NAME = 'ui_locale';

export function resolveLocale(raw: string | undefined | null): Locale {
  return raw === 'hi' ? 'hi' : 'en';
}
