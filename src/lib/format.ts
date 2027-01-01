import type { CaseStatus, ClaimClassification, Locale, LocalizedText, SensitivityLevel, SourceCredibility } from './types';

export function t(value: LocalizedText, locale: Locale): string {
  if (locale === 'hi' && value.hi && value.hi.trim().length > 0) {
    return value.hi;
  }
  return value.en;
}

export function hasHindiTranslation(value: LocalizedText): boolean {
  return Boolean(value.hi && value.hi.trim().length > 0);
}

export function formatCaseIdDisplay(caseId: string): string {
  return caseId.startsWith('#') ? caseId : `#${caseId}`;
}

export function normalizeCaseIdInput(raw: string): string {
  return raw.trim().replace(/^#/, '').toUpperCase();
}

export const CASE_ID_REGEX = /^UI\d{2}[A-Z]{2}\d{2}$/;

export function formatDateShort(isoOrDate: string | null | undefined, locale: Locale): string {
  if (!isoOrDate) return locale === 'hi' ? 'तिथि अज्ञात' : 'Date unrecorded';
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoOrDate;
  }
  return new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(parsed);
}

export const STATUS_LABELS: Record<CaseStatus, LocalizedText> = {
  ongoing: { en: 'Ongoing', hi: 'प्रगति पर' },
  unresolved: { en: 'Unresolved', hi: 'अनसुलझा' },
  concluded: { en: 'Concluded', hi: 'निष्कर्षित' },
  under_review: { en: 'Under Review', hi: 'समीक्षाधीन' },
  paused: { en: 'Paused', hi: 'स्थगित' },
};

export const CLAIM_LABELS: Record<ClaimClassification, LocalizedText> = {
  verified_fact: { en: 'Verified Fact', hi: 'सत्यापित तथ्य' },
  allegation: { en: 'Allegation', hi: 'आरोप' },
  disputed_claim: { en: 'Disputed Claim', hi: 'विवादित दावा' },
  reported_account: { en: 'Reported Account', hi: 'प्रकाशित विवरण' },
  editorial_context: { en: 'Editorial Context', hi: 'संपादकीय संदर्भ' },
  unconfirmed: { en: 'Unconfirmed', hi: 'अपुष्ट' },
};

export const CREDIBILITY_LABELS: Record<SourceCredibility, LocalizedText> = {
  official: { en: 'Official', hi: 'आधिकारिक' },
  primary_source: { en: 'Primary Source', hi: 'प्राथमिक स्रोत' },
  independent_reporting: { en: 'Independent Reporting', hi: 'स्वतंत्र रिपोर्टिंग' },
  unverified: { en: 'Unverified', hi: 'असत्यापित' },
};

export const SENSITIVITY_LABELS: Record<SensitivityLevel, LocalizedText> = {
  low: { en: 'Low Sensitivity', hi: 'कम संवेदनशीलता' },
  medium: { en: 'Medium Sensitivity', hi: 'मध्यम संवेदनशीलता' },
  high: { en: 'High Sensitivity', hi: 'उच्च संवेदनशीलता' },
};

export function statusColorClasses(status: CaseStatus): string {
  switch (status) {
    case 'concluded':
      return 'bg-india-green-soft text-india-green border-india-green/30';
    case 'unresolved':
      return 'bg-status-unresolved-soft text-status-unresolved border-status-unresolved/30';
    case 'under_review':
      return 'bg-status-review-soft text-status-review border-status-review/30';
    case 'paused':
      return 'bg-bg-subtle text-ink-secondary border-rule-strong';
    case 'ongoing':
    default:
      return 'bg-saffron-soft text-saffron border-saffron-border';
  }
}

export function claimColorClasses(claim: ClaimClassification): string {
  switch (claim) {
    case 'verified_fact':
      return 'bg-india-green-soft text-india-green border-india-green/30';
    case 'allegation':
      return 'bg-status-unresolved-soft text-status-unresolved border-status-unresolved/30';
    case 'disputed_claim':
      return 'bg-status-review-soft text-status-review border-status-review/30';
    case 'editorial_context':
      return 'bg-chakra-soft text-chakra-indigo border-chakra-indigo/25';
    default:
      return 'bg-bg-subtle text-ink-secondary border-rule-strong';
  }
}
