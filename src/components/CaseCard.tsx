import Image from 'next/image';
import Link from 'next/link';
import type { Locale, PublicCaseRecord } from '@/lib/types';
import {
  STATUS_LABELS,
  formatCaseIdDisplay,
  formatDateShort,
  statusColorClasses,
  t,
} from '@/lib/format';

interface CaseCardProps {
  record: PublicCaseRecord;
  locale: Locale;
  variant?:
    | 'featured-main'
    | 'featured-secondary'
    | 'standard'
    | 'compact'
    | 'chamber-main'
    | 'chamber-side'
    | 'broadsheet';
  indexNumber?: string;
  priority?: boolean;
}

export function CaseCard({
  record,
  locale,
  variant = 'standard',
  indexNumber,
  priority = false,
}: CaseCardProps) {
  const href = locale === 'hi' ? `/hi/case/${record.caseId}` : `/case/${record.caseId}`;
  const stateLabel = Array.from(new Set(record.locations.map((l) => l.stateName))).slice(0, 2).join(', ');

  // Flagship dossier placed directly on the full-bleed Ajrakh Indigo chamber (zero box!)
  if (variant === 'chamber-main') {
    return (
      <article className="group flex flex-col gap-5 h-full">
        <Link
          href={href}
          className="block relative w-full max-w-[640px] aspect-[4/3] mehrab-arch overflow-hidden border-2 border-[#FBBF24]/70 bg-[#1A2B4D]"
        >
          <Image
            src={record.coverImage.src}
            alt={record.coverImage.alt}
            width={1152}
            height={864}
            priority={priority}
            sizes="(max-width: 1024px) 100vw, 55vw"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="font-mono font-semibold text-[#FBBF24] tabular-nums">
              {formatCaseIdDisplay(record.caseId)}
            </span>
            {record.isDemoFixture ? (
              <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FBBF24] text-[#0F1E3D]">
                DEMO
              </span>
            ) : null}
            <span className="px-3 py-0.5 rounded-full border border-[#5EEAD4]/50 text-[#5EEAD4] font-semibold">
              {t(STATUS_LABELS[record.status], locale)}
            </span>
          </div>

          <h3 className="font-display text-2xl sm:text-4xl font-bold text-[#FBF4E8] leading-[1.12]">
            <Link href={href} className="hover:text-[#FBBF24] transition-colors">
              {t(record.title, locale)}
            </Link>
          </h3>

          <p className="text-sm sm:text-base text-[#D6DCEB] leading-relaxed max-w-[60ch]">
            {t(record.shortDescription, locale)}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-mono text-[#A9B5CE] tabular-nums">
            <span className="text-[#FDBA8C] font-sans font-semibold">{stateLabel || 'India'}</span>
            <span>{formatDateShort(record.lastUpdatedAt, locale)}</span>
          </div>
        </div>
      </article>
    );
  }

  // Secondary dossier on deep indigo with circular cropped image medallion
  if (variant === 'chamber-side') {
    return (
      <article className="group flex items-start gap-4 sm:gap-5 py-6 first:pt-0 border-b border-[#FBF4E8]/15 last:border-b-0">
        <Link
          href={href}
          className="block relative w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 border-[#FDBA8C]/75 shrink-0 bg-[#1A2B4D]"
        >
          <Image
            src={record.coverImage.src}
            alt={record.coverImage.alt}
            width={1152}
            height={864}
            sizes="120px"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono font-semibold text-[#FBBF24] tabular-nums">
              {formatCaseIdDisplay(record.caseId)}
            </span>
            <span className="px-2.5 py-0.5 rounded-full border border-[#FBF4E8]/30 text-[#FBF4E8] font-medium">
              {t(STATUS_LABELS[record.status], locale)}
            </span>
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#FBF4E8] leading-snug">
            <Link href={href} className="hover:text-[#FBBF24] transition-colors">
              {t(record.title, locale)}
            </Link>
          </h3>
          <p className="text-xs sm:text-sm text-[#D6DCEB] line-clamp-2 leading-relaxed">
            {t(record.shortDescription, locale)}
          </p>
          <div className="text-xs text-[#5EEAD4] font-medium">{stateLabel || 'India'}</div>
        </div>
      </article>
    );
  }

  // Borderless open broadsheet column with dome-arched image and circular index stamp
  if (variant === 'broadsheet') {
    return (
      <article className="group flex flex-col gap-4 h-full">
        <div className="relative">
          <Link
            href={href}
            className="block relative w-full aspect-[4/3] mehrab-arch overflow-hidden border-2 border-rule-strong/70 bg-bg-subtle"
          >
            <Image
              src={record.coverImage.src}
              alt={record.coverImage.alt}
              width={1152}
              height={864}
              sizes="(max-width: 768px) 100vw, 33vw"
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </Link>
          {indexNumber ? (
            <span
              aria-hidden="true"
              className="absolute -bottom-3 left-4 w-9 h-9 rounded-full bg-[#C83E17] text-[#FBF4E8] border-2 border-bg font-mono text-xs font-bold inline-flex items-center justify-center tabular-nums"
            >
              {indexNumber}
            </span>
          ) : null}
        </div>

        <div className="pt-2 space-y-2.5 flex-1 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-saffron font-semibold tabular-nums">
              {formatCaseIdDisplay(record.caseId)}
            </span>
            <span className={`px-2.5 py-0.5 border rounded-full font-semibold ${statusColorClasses(record.status)}`}>
              {t(STATUS_LABELS[record.status], locale)}
            </span>
          </div>

          <h3 className="font-display text-xl sm:text-2xl font-bold text-ink leading-snug">
            <Link href={href} className="hover:text-saffron transition-colors">
              {t(record.title, locale)}
            </Link>
          </h3>

          <p className="text-sm text-ink-secondary line-clamp-3 leading-relaxed">
            {t(record.shortDescription, locale)}
          </p>

          <details className="mt-auto pt-3 border-t border-rule text-xs text-ink-secondary">
            <summary className="list-none flex items-center justify-between gap-2 min-h-[28px] font-semibold">
              <span className="text-chakra-indigo">{stateLabel || 'India'}</span>
              <span className="font-mono tabular-nums text-ink-muted">{formatDateShort(record.lastUpdatedAt, locale)}</span>
            </summary>
            <dl className="mt-2 pt-2 border-t border-rule/70 space-y-1.5">
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Started</dt>
                <dd className="text-ink text-right">{record.milestones.started}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Key step</dt>
                <dd className="text-ink text-right">{record.milestones.majorDevelopment}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Status</dt>
                <dd className="text-ink text-right">{record.milestones.currentStatus}</dd>
              </div>
            </dl>
          </details>
        </div>
      </article>
    );
  }

  // Borderless typographic ledger row (no nested white box!)
  if (variant === 'compact') {
    return (
      <article className="py-5 border-b border-rule flex flex-col sm:flex-row sm:items-center justify-between gap-3 group">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-saffron tabular-nums">
              {formatCaseIdDisplay(record.caseId)}
            </span>
            {record.isDemoFixture ? (
              <span className="text-[10px] font-bold px-2 py-0.5 bg-[#0F1E3D] text-[#FBBF24] rounded-full">
                DEMO
              </span>
            ) : null}
            <span className={`text-xs font-semibold px-2.5 py-0.5 border rounded-full ${statusColorClasses(record.status)}`}>
              {t(STATUS_LABELS[record.status], locale)}
            </span>
          </div>
          <h3 className="font-display text-lg sm:text-xl font-bold text-ink leading-snug">
            <Link href={href} className="group-hover:text-saffron transition-colors">
              {t(record.title, locale)}
            </Link>
          </h3>
        </div>
        <div className="text-xs sm:text-right shrink-0 tabular-nums font-mono flex sm:flex-col items-center sm:items-end gap-2">
          <span className="w-12 h-7 rounded-full bg-bg-subtle border border-rule-strong/60 inline-flex items-center justify-center font-bold text-ink">
            {record.yearStarted}
          </span>
          <span className="font-sans text-ink-muted font-medium">{stateLabel}</span>
        </div>
      </article>
    );
  }

  // Standard / archive view: sculptural arch-top image + open clean ledger body (no nested card border soup)
  return (
    <article className="group flex flex-col h-full">
      <Link
        href={href}
        className="block relative w-full aspect-[4/3] mehrab-arch overflow-hidden border-2 border-rule-strong/70 bg-bg-subtle mb-4"
      >
        <Image
          src={record.coverImage.src}
          alt={record.coverImage.alt}
          width={1152}
          height={864}
          priority={priority}
          sizes={
            variant === 'featured-main'
              ? '(max-width: 1024px) 100vw, 58vw'
              : '(max-width: 768px) 100vw, 33vw'
          }
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-col flex-1 gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-mono font-semibold text-saffron tabular-nums">
              {formatCaseIdDisplay(record.caseId)}
            </span>
            {record.isDemoFixture ? (
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-[#0F1E3D] text-[#FBBF24] rounded-full">
                DEMO
              </span>
            ) : null}
          </div>
          <span className={`px-2.5 py-0.5 border rounded-full font-semibold ${statusColorClasses(record.status)}`}>
            {t(STATUS_LABELS[record.status], locale)}
          </span>
        </div>

        <h3
          className={`font-display font-bold text-ink leading-snug ${
            variant === 'featured-main' ? 'text-2xl sm:text-3xl' : 'text-xl'
          }`}
        >
          <Link href={href} className="hover:text-saffron transition-colors">
            {t(record.title, locale)}
          </Link>
        </h3>

        <p className="text-sm text-ink-secondary leading-relaxed line-clamp-3">
          {t(record.shortDescription, locale)}
        </p>

        <details className="mt-auto pt-3 border-t border-rule text-xs text-ink-secondary">
          <summary className="list-none flex items-center justify-between gap-2 min-h-[28px] font-semibold">
            <span className="text-chakra-indigo">{stateLabel || 'India'}</span>
            <span className="font-mono tabular-nums text-ink-muted">{formatDateShort(record.lastUpdatedAt, locale)}</span>
          </summary>
          <dl className="mt-2 pt-2 border-t border-rule/60 space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Started</dt>
              <dd className="text-ink text-right">{record.milestones.started}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Key step</dt>
              <dd className="text-ink text-right">{record.milestones.majorDevelopment}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Status</dt>
              <dd className="text-ink text-right">{record.milestones.currentStatus}</dd>
            </div>
          </dl>
        </details>
      </div>
    </article>
  );
}
