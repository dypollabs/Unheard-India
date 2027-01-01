import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getRequestLocale } from '@/lib/server-locale';
import { listPublishedCases } from '@/server/dal';
import { CaseCard } from '@/components/CaseCard';

export default async function YearArchivePage({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  const yearNum = Number(year);
  if (!Number.isInteger(yearNum) || yearNum < 1900 || yearNum > 2100) {
    notFound();
  }

  const [locale, cases] = await Promise.all([getRequestLocale(), listPublishedCases()]);
  const yearCases = cases.filter((c) => c.yearStarted === yearNum);
  const yearEvents = cases
    .flatMap((c) => c.timeline.filter((e) => e.year === yearNum).map((e) => ({ ...e, caseTitle: c.title.en })))
    .sort((a, b) => (a.eventDate ?? '').localeCompare(b.eventDate ?? ''));

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-10">
      <div className="border-b border-rule pb-6 space-y-2">
        <Link href="/archive" className="text-xs text-saffron font-medium hover:underline">
          Back to Complete Archive
        </Link>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">
          Archive Year {yearNum}
        </h1>
        <p className="text-sm text-ink-secondary">
          Showing {yearCases.length} record{yearCases.length === 1 ? '' : 's'} initiated in {yearNum} and {yearEvents.length} timeline milestone{yearEvents.length === 1 ? '' : 's'} dated to {yearNum}.
        </p>
      </div>

      {yearCases.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {yearCases.map((c) => (
            <CaseCard key={c.caseId} record={c} locale={locale} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-ink-muted bg-bg-elevated border border-rule rounded-2xl p-8">
          No records initiated in {yearNum} are currently loaded.
        </p>
      )}

      {yearEvents.length > 0 ? (
        <section className="space-y-4 pt-6 border-t border-rule">
          <h2 className="font-display text-2xl font-semibold text-ink">Timeline Events in {yearNum}</h2>
          <ul className="space-y-3">
            {yearEvents.map((ev) => (
              <li key={ev.id} className="bg-bg-elevated border border-rule rounded-2xl p-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div>
                  <span className="font-mono text-xs text-saffron mr-2">{ev.displayDate}</span>
                  <Link href={`/case/${ev.caseId}#${ev.id}`} className="font-display text-lg text-ink hover:text-saffron">
                    {ev.title.en}
                  </Link>
                  <p className="text-xs text-ink-secondary mt-1">{ev.summary.en}</p>
                </div>
                <span className="font-mono text-xs text-ink-muted shrink-0">#{ev.caseId}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
