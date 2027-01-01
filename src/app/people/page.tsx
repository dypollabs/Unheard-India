import type { Metadata } from 'next';
import Link from 'next/link';
import { getRequestLocale } from '@/lib/server-locale';
import { listPeople } from '@/server/dal';
import { t } from '@/lib/format';

export const metadata: Metadata = {
  title: 'People Archive',
  description: 'Searchable archive of documented public roles linked to Unheard India records.',
};

export default async function PeoplePage() {
  const [locale, people] = await Promise.all([getRequestLocale(), listPeople()]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
      <div className="border-b border-rule pb-6 space-y-2 max-w-2xl">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">People Archive</h1>
        <p className="text-base text-ink-secondary">
          Documented roles presented in neutral language with explicit source citations. Private contact details and home addresses are excluded.
        </p>
      </div>

      {people.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {people.map((person) => (
            <article key={person.id} className="bg-bg-elevated border border-rule rounded-2xl p-6 space-y-3 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-2xl font-semibold text-ink">
                  <Link href={`/person/${person.slug}`} className="hover:text-saffron">
                    {person.fullName}
                  </Link>
                </h2>
                {person.isDemoFixture ? (
                  <span className="font-mono text-[11px] px-1.5 py-0.5 border border-saffron-border bg-saffron-soft text-saffron rounded-full shrink-0">
                    DEMO
                  </span>
                ) : null}
              </div>
              <p className="text-xs font-medium text-chakra-indigo">{person.documentedRole}</p>
              <p className="text-sm text-ink-secondary leading-relaxed">{t(person.biography, locale)}</p>
              <div className="mt-auto pt-3 border-t border-rule text-xs font-mono text-ink-muted">
                Linked cases: {person.caseIds.map((id) => `#${id}`).join(', ') || 'None'}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="text-sm text-ink-muted bg-bg-elevated border border-rule rounded-2xl p-8">
          No public profiles currently loaded.
        </p>
      )}
    </div>
  );
}
