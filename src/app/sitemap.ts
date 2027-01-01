import type { MetadataRoute } from 'next';
import { listCategories, listPeople, listPublishedCases } from '@/server/dal';

const BASE = (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/+$/, '');

// Generate at request time so builds succeed before DB migrations run and live records stay fresh.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cases, categories, people] = await Promise.all([
    listPublishedCases(),
    listCategories(),
    listPeople(),
  ]);

  const staticPaths = [
    '/', '/archive', '/categories', '/states', '/people', '/timeline',
    '/insights', '/status', '/documents', '/methodology', '/contact',
    '/legal', '/faq', '/submit', '/sitemap-page',
  ];

  const entries: MetadataRoute.Sitemap = staticPaths.map((p) => ({
    url: `${BASE}${p}`,
    changeFrequency: p === '/' ? 'daily' : 'weekly',
    priority: p === '/' ? 1 : 0.7,
  }));

  for (const cat of categories) {
    entries.push({ url: `${BASE}/category/${cat.slug}`, changeFrequency: 'weekly', priority: 0.6 });
  }

  for (const c of cases) {
    entries.push({
      url: `${BASE}/case/${c.caseId}`,
      lastModified: new Date(c.lastUpdatedAt),
      changeFrequency: 'weekly',
      priority: 0.9,
      alternates: {
        languages: {
          en: `${BASE}/case/${c.caseId}`,
          hi: `${BASE}/hi/case/${c.caseId}`,
        },
      },
    });
  }

  for (const p of people) {
    entries.push({ url: `${BASE}/person/${p.slug}`, changeFrequency: 'monthly', priority: 0.5 });
  }

  return entries;
}
