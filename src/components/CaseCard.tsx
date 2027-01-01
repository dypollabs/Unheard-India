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
      <article className="py-4 border-b border-rule flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-ink-muted tabular-nums">
              {formatCaseIdDisplay(record.caseId)}
            </span>
            {record.isDemoFixture ? (
              <span className="text-[11px] font-medium px-1.5 py-0.5 border border-saffron-border/70 bg-saffron-soft text-saffron rounded-sm">
                DEMO
              </span>
            ) : null}
            <span className={`text-xs px-2 py-0.5 border rounded-sm ${statusColorClasses(record.status)}`}>
              {t(STATUS_LABELS[record.status], locale)}
            </span>
          </div>
          <h3 className="font-display text-lg font-medium text-ink leading-snug">
            <Link href={href} className="hover:text-saffron transition-colors">
              {t(record.title, locale)}
            </Link>
          </h3>
        </div>
        <div className="text-xs text-ink-muted sm:text-right shrink-0 tabular-nums font-mono">
          <div>{record.yearStarted}</div>
          <div>{stateLabel}</div>
        </div>
      </article>
    );
  }

  return (
    <article className="group bg-bg-elevated border border-rule rounded-sm overflow-hidden flex flex-col h-full">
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
          className="w-full h-full object-cover"
        />
      </Link>

      <div className={`flex flex-col flex-1 ${variant === 'featured-main' ? 'p-6 sm:p-7 gap-4' : 'p-5 gap-3'}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-mono text-ink-muted tabular-nums">
              {formatCaseIdDisplay(record.caseId)}
            </span>
            {record.isDemoFixture ? (
              <span className="font-mono text-[11px] px-1.5 py-0.5 border border-saffron-border/70 bg-saffron-soft text-saffron rounded-sm">
                DEMO
              </span>
            ) : null}
          </div>
          <span className={`px-2 py-0.5 border rounded-sm font-medium ${statusColorClasses(record.status)}`}>
            {t(STATUS_LABELS[record.status], locale)}
          </span>
        </div>

        <h3
          className={`font-display font-medium text-ink leading-snug ${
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
        <details className="mt-auto pt-3 border-t border-rule text-xs text-ink-muted group-hover:text-ink-secondary">
          <summary className="list-none flex items-center justify-between gap-2 min-h-[32px] font-medium">
            <span>{stateLabel || 'India'}</span>
            <span className="font-mono tabular-nums">{formatDateShort(record.lastUpdatedAt, locale)}</span>
          </summary>
          <dl className="mt-2 pt-2 border-t border-rule/60 space-y-1 text-xs">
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
