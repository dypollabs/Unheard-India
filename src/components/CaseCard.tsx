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
  variant?: 'featured-main' | 'featured-secondary' | 'standard' | 'compact';
  priority?: boolean;
}

export function CaseCard({ record, locale, variant = 'standard', priority = false }: CaseCardProps) {
  const href = locale === 'hi' ? `/hi/case/${record.caseId}` : `/case/${record.caseId}`;
  const stateLabel = Array.from(new Set(record.locations.map((l) => l.stateName))).slice(0, 2).join(', ');

  if (variant === 'compact') {
    return (
      <article className="mb-3 p-4 rounded-2xl bg-bg-elevated border border-rule hover:border-saffron-border shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-bg-subtle text-ink-secondary tabular-nums">
              {formatCaseIdDisplay(record.caseId)}
            </span>
            {record.isDemoFixture ? (
              <span className="text-[11px] font-semibold px-2.5 py-0.5 bg-saffron-soft text-saffron border border-saffron-border/50 rounded-full">
                DEMO
              </span>
            ) : null}
            <span className={`text-xs font-medium px-2.5 py-0.5 border rounded-full ${statusColorClasses(record.status)}`}>
              {t(STATUS_LABELS[record.status], locale)}
            </span>
          </div>
          <h3 className="font-display text-lg font-semibold text-ink leading-snug">
            <Link href={href} className="hover:text-saffron transition-colors">
              {t(record.title, locale)}
            </Link>
          </h3>
        </div>
        <div className="text-xs text-ink-secondary sm:text-right shrink-0 tabular-nums font-mono flex sm:flex-col items-center sm:items-end gap-1.5">
          <span className="px-2.5 py-0.5 rounded-full bg-chakra-soft text-chakra-indigo font-semibold">
            {record.yearStarted}
          </span>
          <span className="text-ink-muted">{stateLabel}</span>
        </div>
      </article>
    );
  }

  return (
    <article className="group bg-bg-elevated border border-rule hover:border-saffron-border/80 rounded-3xl shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-0.5 transition-all overflow-hidden flex flex-col h-full">
      {/* Keep text strictly off cover photography per Section 2.4 & 4.2 */}
      <Link href={href} className="block relative w-full aspect-[4/3] overflow-hidden bg-bg-subtle">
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

      <div className={`flex flex-col flex-1 ${variant === 'featured-main' ? 'p-6 sm:p-7 gap-4' : 'p-5 sm:p-6 gap-3'}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-mono px-2.5 py-1 rounded-full bg-bg-subtle text-ink-secondary tabular-nums font-medium">
              {formatCaseIdDisplay(record.caseId)}
            </span>
            {record.isDemoFixture ? (
              <span className="font-mono text-[11px] font-semibold px-2.5 py-1 border border-saffron-border/60 bg-saffron-soft text-saffron rounded-full">
                DEMO
              </span>
            ) : null}
          </div>
          <span className={`px-3 py-1 border rounded-full font-semibold ${statusColorClasses(record.status)}`}>
            {t(STATUS_LABELS[record.status], locale)}
          </span>
        </div>

        <h3
          className={`font-display font-semibold text-ink leading-snug ${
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

        {/* Adaptive 3-milestone summary revealed on desktop hover or available natively for touch */}
        <details className="mt-auto px-4 py-2.5 rounded-2xl bg-bg-subtle/70 border border-rule text-xs text-ink-secondary">
          <summary className="list-none flex items-center justify-between gap-2 min-h-[28px] font-semibold">
            <span className="text-chakra-indigo">{stateLabel || 'India'}</span>
            <span className="font-mono tabular-nums text-ink-muted">{formatDateShort(record.lastUpdatedAt, locale)}</span>
          </summary>
          <dl className="mt-2 pt-2 border-t border-rule space-y-1.5 text-xs">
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
