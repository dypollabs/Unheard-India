import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getRequestLocale } from '@/lib/server-locale';
import { getPersonBySlug, listPublishedCases } from '@/server/dal';
import { t } from '@/lib/format';

export default async function PersonProfilePage({ params }: { params: Promise<{ personIdOrSlug: string }> }) {
  const { personIdOrSlug } = await params;
  const [locale, person, cases] = await Promise.all([
    getRequestLocale(),
    getPersonBySlug(personIdOrSlug),
    listPublishedCases(),
  ]);
  if (!person) notFound();

  const linkedCases = cases.filter((c) => person.caseIds.includes(c.caseId));

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8 max-w-4xl">
      <div className="border-b border-rule pb-6 space-y-3">
        <Link href="/people" className="text-xs font-medium text-saffron hover:underline">
          Back to People Archive
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-4xl font-semibold text-ink">{person.fullName}</h1>
          {person.isDemoFixture ? (
            <span className="font-mono text-xs px-2 py-0.5 border border-saffron-border bg-saffron-soft text-saffron rounded-full">
              DEMO FIXTURE
            </span>
          ) : null}
        </div>
        <p className="text-sm font-medium text-chakra-indigo">{person.documentedRole}</p>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-2xl font-semibold text-ink">Documented Context</h2>
        <p className="text-base text-ink-secondary leading-relaxed">{t(person.biography, locale)}</p>
        {person.biographySources.length > 0 ? (
          <div className="text-xs text-ink-muted pt-2">
            Sources: {person.biographySources.join('; ')}
          </div>
        ) : null}
      </section>

      <section className="space-y-4 pt-6 border-t border-rule">
        <h2 className="font-display text-2xl font-semibold text-ink">Associated Records</h2>
        <ul className="space-y-3">
          {linkedCases.map((c) => (
            <li key={c.caseId} className="bg-bg-elevated border border-rule rounded-2xl p-4">
              <span className="font-mono text-xs text-ink-muted mr-2">#{c.caseId}</span>
              <Link href={`/case/${c.caseId}`} className="font-display text-xl text-ink hover:text-saffron">
                {t(c.title, locale)}
              </Link>
              <p className="text-sm text-ink-secondary mt-1">{t(c.shortDescription, locale)}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
