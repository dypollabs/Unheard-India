import type { Metadata } from 'next';
import Link from 'next/link';
import { listCategories, listPublishedCases } from '@/server/dal';

export const metadata: Metadata = {
  title: 'Sitemap',
  description: 'Structured directory of all public routes on Unheard India.',
};

export default async function SitemapPage() {
  const [categories, cases] = await Promise.all([listCategories(), listPublishedCases()]);
  const years = Array.from(new Set(cases.map((c) => c.yearStarted))).sort((a, b) => b - a);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-10">
      <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink border-b border-rule pb-6">
        Site Directory
      </h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-10 text-sm">
        <div className="space-y-3">
          <h2 className="font-display text-2xl font-semibold text-ink">Primary Sections</h2>
          <ul className="space-y-2 text-ink-secondary">
            {[
              ['/', 'Homepage'],
              ['/archive', 'Complete Archive'],
              ['/categories', 'Categories'],
              ['/states', 'India Map & State Archive'],
              ['/people', 'People Archive'],
              ['/timeline', 'National Timeline'],
              ['/insights', 'Insights Dashboard'],
              ['/status', 'Status Overview'],
              ['/documents', 'Central Document Index'],
              ['/search', 'Smart Search'],
              ['/submit', 'Submit Record / Correction'],
              ['/methodology', 'Methodology'],
              ['/contact', 'Contact'],
              ['/legal', 'Legal & Transparency Centre'],
              ['/faq', 'FAQ'],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href as string} className="hover:text-saffron hover:underline">{label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-ink">Categories</h2>
            <ul className="space-y-2 text-ink-secondary">
              {categories.map((c) => (
                <li key={c.slug}><Link href={`/category/${c.slug}`} className="hover:text-saffron hover:underline">{c.name.en}</Link></li>
              ))}
            </ul>
          </div>
          <div className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-ink">Archive Years</h2>
            <ul className="flex flex-wrap gap-2">
              {years.map((y) => (
                <li key={y}>
                  <Link href={`/archive/year/${y}`} className="font-mono text-xs px-3 py-1.5 border border-rule-strong rounded-full hover:border-saffron">{y}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-2xl font-semibold text-ink">Published Records</h2>
          <ul className="space-y-2 text-ink-secondary">
            {cases.map((c) => (
              <li key={c.caseId}>
                <Link href={`/case/${c.caseId}`} className="hover:text-saffron hover:underline">
                  <span className="font-mono text-xs text-ink-muted mr-2">#{c.caseId}</span>
                  {c.title.en}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
