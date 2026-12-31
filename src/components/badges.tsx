import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";

export function StatusBadge({
  status,
  locale,
}: {
  status: { nameEn: string; nameHi?: string | null; kind: string } | null;
  locale: Locale;
}) {
  if (!status) return <span className="badge badge-plain">Status not set</span>;
  const label = locale === "hi" && status.nameHi ? status.nameHi : status.nameEn;
  return (
    <span className="badge" data-kind={status.kind}>
      {label}
    </span>
  );
}

/**
 * Sensitivity is shown as a level only. No scoring rationale is exposed here —
 * that is internal editorial information. Colour is not the sole signal: the
 * level is always written out and the bars are decorative.
 */
export function SensitivityBadge({ level, locale }: { level: "low" | "medium" | "high"; locale: Locale }) {
  const labels = { low: "Low", medium: "Medium", high: "High" } as const;
  const hi = { low: "कम", medium: "मध्यम", high: "उच्च" } as const;
  return (
    <span className="sensitivity" data-level={level} title={`${t("case.sensitivity", locale)}: ${labels[level]}`}>
      <span className="sensitivity-bars" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      {t("case.sensitivity", locale)}: {locale === "hi" ? hi[level] : labels[level]}
    </span>
  );
}

export function ConfidenceBadge({ state, locale }: { state: string; locale: Locale }) {
  const key = `case.confidence.${state}`;
  return (
    <span className="badge badge-confidence" data-confidence={state}>
      {t(key, locale)}
    </span>
  );
}

export function DemoBadge({ locale }: { locale: Locale }) {
  return (
    <span className="badge badge-plain badge-demo" title={t("case.demoNotice", locale)}>
      {locale === "hi" ? "प्रदर्शन अभिलेख" : "Demonstration record"}
    </span>
  );
}
