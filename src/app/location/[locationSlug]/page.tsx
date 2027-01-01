import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getRequestLocale } from '@/lib/server-locale';
import { listPublishedCases } from '@/server/dal';
import { CaseCard } from '@/components/CaseCard';

export default async function LocationDetailPage({ params }: { params: Promise<{ locationSlug: string }> }) {
  const { locationSlug } = await params;
  const [locale, cases] = await Promise.all([getRequestLocale(), listPublishedCases()]);

  const matches = cases.filter((c) => c.locations.some((l) => l.slug === locationSlug));
  const loc = matches.flatMap((c) => c.locations).find((l) => l.slug === locationSlug);
  if (!loc) notFound();

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
      <div className="border-b border-rule pb-6 space-y-2 max-w-2xl">
        <Link href={`/state/${loc.stateSlug}`} className="text-xs font-medium text-saffron hover:underline">
          {loc.stateName} Archive
        </Link>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">{loc.name}</h1>
        <p className="text-sm text-ink-secondary">
          Exact private residential addresses are never published. Showing {matches.length} associated public-interest record{matches.length === 1 ? '' : 's'}.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {matches.map((c) => (
          <CaseCard key={c.caseId} record={c} locale={locale} />
        ))}
      </div>
    </div>
  );
}
