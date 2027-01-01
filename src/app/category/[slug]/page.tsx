import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getRequestLocale } from '@/lib/server-locale';
import { listCategories, listPublishedCases } from '@/server/dal';
import { t } from '@/lib/format';
import { CaseCard } from '@/components/CaseCard';

export default async function CategoryDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [locale, categories, cases] = await Promise.all([
    getRequestLocale(),
    listCategories(),
    listPublishedCases(),
  ]);

  const cat = categories.find((c) => c.slug === slug);
  if (!cat) notFound();

  const matching = cases.filter((c) => c.categorySlugs.includes(slug));

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
      <div className="border-b border-rule pb-6 space-y-2 max-w-2xl">
        <Link href="/categories" className="text-xs font-medium text-saffron hover:underline">
          All Categories
        </Link>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">{t(cat.name, locale)}</h1>
        <p className="text-base text-ink-secondary">{t(cat.description, locale)}</p>
      </div>

      {matching.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {matching.map((c) => (
            <CaseCard key={c.caseId} record={c} locale={locale} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-ink-muted bg-bg-elevated border border-rule rounded-2xl p-8">
          No published records in this category yet.
        </p>
      )}
    </div>
  );
}
