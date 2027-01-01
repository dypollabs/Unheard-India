import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getRequestLocale } from '@/lib/server-locale';
import { getIndiaStatesMeta } from '@/server/states';
import { listPublishedCases } from '@/server/dal';
import { CaseCard } from '@/components/CaseCard';

export default async function StateDetailPage({ params }: { params: Promise<{ stateSlug: string }> }) {
  const { stateSlug } = await params;
  const [locale, states, cases] = await Promise.all([
    getRequestLocale(),
    getIndiaStatesMeta(),
    listPublishedCases(),
  ]);

  const st = states.find((s) => s.slug === stateSlug);
  if (!st) notFound();

  const stateCases = cases.filter((c) => c.locations.some((l) => l.stateSlug === stateSlug));
  const cities = Array.from(
    new Map(
      stateCases
        .flatMap((c) => c.locations.filter((l) => l.stateSlug === stateSlug))
        .map((l) => [l.slug, l]),
    ).values(),
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
      <div className="border-b border-rule pb-6 space-y-2 max-w-3xl">
        <Link href="/states" className="text-xs font-medium text-saffron hover:underline">
          Back to India Map
        </Link>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">{st.name}</h1>
        <p className="text-sm text-ink-secondary">
          {st.kind} ({st.code}). {stateCases.length} documented record{stateCases.length === 1 ? '' : 's'} currently loaded.
        </p>
      </div>

      {cities.length > 0 ? (
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs text-ink-muted mr-1">Associated sites:</span>
          {cities.map((c) => (
            <Link
              key={c.slug}
              href={`/location/${c.slug}`}
              className="px-3 py-1.5 text-xs bg-bg-elevated border border-rule-strong rounded-full text-ink hover:border-saffron"
            >
              {c.name}
            </Link>
          ))}
        </div>
      ) : null}

      {stateCases.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stateCases.map((c) => (
            <CaseCard key={c.caseId} record={c} locale={locale} />
          ))}
        </div>
      ) : (
        <div className="bg-bg-elevated border border-rule rounded-2xl p-8 space-y-2">
          <h2 className="font-display text-2xl text-ink">No records loaded for {st.name}</h2>
          <p className="text-sm text-ink-secondary">
            Zero loaded entries reflects archive coverage gaps rather than absence of public-interest events.
          </p>
        </div>
      )}
    </div>
  );
}
