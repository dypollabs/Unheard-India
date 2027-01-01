import type { Metadata } from 'next';
import Link from 'next/link';
import { getRequestLocale } from '@/lib/server-locale';
import { listPublishedCases } from '@/server/dal';
import { CLAIM_LABELS, claimColorClasses, formatCaseIdDisplay, t } from '@/lib/format';

export const metadata: Metadata = {
  title: 'National Timeline',
  description: 'Chronological view connecting documented milestones across Unheard India records.',
};

export default async function TimelinePage() {
  const [locale, cases] = await Promise.all([getRequestLocale(), listPublishedCases()]);

  const events = cases
    .flatMap((c) =>
      c.timeline.map((ev) => ({
        ...ev,
        caseTitle: t(c.title, locale),
        isDemo: c.isDemoFixture,
      })),
    )
    .sort((a, b) => (a.eventDate ?? String(a.year ?? 0)).localeCompare(b.eventDate ?? String(b.year ?? 0)));

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-10">
      <div className="border-b border-rule pb-6 space-y-2 max-w-2xl">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">National Timeline</h1>
        <p className="text-base text-ink-secondary">
          Combined chronology preserving exact, month, and year precision from source records. Never invents missing days.
        </p>
      </div>

      {events.length > 0 ? (
        <ol className="space-y-4 border-l-2 border-rule-strong pl-5 sm:pl-8 max-w-4xl">
          {events.map((ev) => (
            <li key={ev.id} className="bg-bg-elevated border border-rule rounded-2xl p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-saffron font-medium tabular-nums">{ev.displayDate}</span>
                  <span className="font-mono text-ink-muted">{formatCaseIdDisplay(ev.caseId)}</span>
                  {ev.isDemo ? (
                    <span className="font-mono text-[11px] px-1.5 py-0.5 border border-saffron-border bg-saffron-soft text-saffron rounded-full">
                      DEMO
                    </span>
                  ) : null}
                </div>
                <span className={`px-2 py-0.5 border rounded-full font-medium ${claimColorClasses(ev.claimType)}`}>
                  {t(CLAIM_LABELS[ev.claimType], locale)}
                </span>
              </div>
              <h2 className="font-display text-2xl font-medium text-ink">
                <Link href={`/case/${ev.caseId}#${ev.id}`} className="hover:text-saffron">
                  {t(ev.title, locale)}
                </Link>
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed">{t(ev.summary, locale)}</p>
              <div className="text-xs text-ink-muted">
                Record: <Link href={`/case/${ev.caseId}`} className="text-chakra-indigo hover:underline">{ev.caseTitle}</Link>
                {ev.locationLabel ? ` · ${ev.locationLabel}` : ''}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-ink-muted bg-bg-elevated border border-rule rounded-2xl p-8">
          No published timeline events loaded yet.
        </p>
      )}
    </div>
  );
}
