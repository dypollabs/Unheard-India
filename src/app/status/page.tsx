import type { Metadata } from 'next';
import Link from 'next/link';
import { getRequestLocale } from '@/lib/server-locale';
import { listPublishedCases } from '@/server/dal';
import { STATUS_LABELS, statusColorClasses, t } from '@/lib/format';
import type { CaseStatus } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Case Status Overview',
  description: 'Browse Unheard India records by ongoing, unresolved, concluded, paused, or under-review status.',
};

const ORDERED_STATUSES: CaseStatus[] = ['ongoing', 'unresolved', 'under_review', 'paused', 'concluded'];

export default async function StatusPage() {
  const [locale, cases] = await Promise.all([getRequestLocale(), listPublishedCases()]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-10">
      <div className="border-b border-rule pb-6 space-y-2 max-w-3xl">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">Status Overview</h1>
        <p className="text-base text-ink-secondary">
          Unresolved matters stay unresolved until primary records establish closure. Cases may track separate proceeding-level statuses internally.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {ORDERED_STATUSES.map((st) => {
          const matching = cases.filter((c) => c.status === st);
          return (
            <section key={st} className="bg-bg-elevated border border-rule rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className={`px-2.5 py-1 text-xs border rounded-full font-medium ${statusColorClasses(st)}`}>
                  {t(STATUS_LABELS[st], locale)}
                </span>
                <span className="font-mono text-2xl font-semibold text-ink tabular-nums">{matching.length}</span>
              </div>
              <ul className="space-y-2 text-sm">
                {matching.slice(0, 4).map((c) => (
                  <li key={c.caseId} className="border-b border-rule/60 pb-2 last:border-0">
                    <Link href={`/case/${c.caseId}`} className="text-ink hover:text-saffron font-medium block">
                      {t(c.title, locale)}
                    </Link>
                    <span className="font-mono text-[11px] text-ink-muted">#{c.caseId}</span>
                  </li>
                ))}
                {matching.length === 0 ? (
                  <li className="text-xs text-ink-muted">No records currently in this state.</li>
                ) : null}
              </ul>
              <Link href={`/archive?status=${st}`} className="text-xs font-medium text-chakra-indigo hover:underline inline-block">
                Browse in archive
              </Link>
            </section>
          );
        })}
      </div>
    </div>
  );
}
