import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { getRequestLocale } from '@/lib/server-locale';
import { listCategories } from '@/server/dal';
import { t } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Archive Categories',
  description: 'Browse Unheard India records by thematic category.',
};

export default async function CategoriesPage() {
  const [locale, categories] = await Promise.all([getRequestLocale(), listCategories()]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-10">
      <div className="border-b border-rule pb-6 space-y-2 max-w-2xl">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">Archive Categories</h1>
        <p className="text-base text-ink-secondary">
          Cases may belong to multiple thematic categories where supported by editorial methodology.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((cat) => (
          <Link
            key={cat.slug}
            href={`/category/${cat.slug}`}
            className="bg-bg-elevated border border-rule rounded-2xl overflow-hidden flex flex-col hover:border-saffron transition-colors"
          >
            <div className="aspect-[4/3] w-full bg-bg-subtle overflow-hidden">
              <Image
                src={cat.imagePath}
                alt={`${t(cat.name, locale)} editorial illustration`}
                width={1152}
                height={864}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 space-y-2">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-2xl font-semibold text-ink">{t(cat.name, locale)}</h2>
                <span className="font-mono text-xs text-ink-muted tabular-nums">{cat.caseCount} records</span>
              </div>
              <p className="text-sm text-ink-secondary leading-relaxed">{t(cat.description, locale)}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
