import type { MetadataRoute } from "next";
import { config } from "@/lib/env";
import { getCaseCards, getArchiveYears, getStateFacts, getCategoriesWithCounts } from "@/lib/queries";
import { indiaStates } from "@/lib/india";

/**
 * Machine-readable sitemap. Only public, indexable surfaces are included:
 * drafts, unpublished records, moderation queues, admin pages and private APIs
 * are excluded, as are search result pages (which are noindex).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = config.siteUrl;
  const now = new Date();

  const staticPaths = ["", "/archive", "/states", "/status", "/insights", "/documents", "/timeline", "/year", "/people", "/network", "/methodology", "/contact", "/legal", "/faq", "/sitemap"];

  let cases: MetadataRoute.Sitemap = [];
  let years: MetadataRoute.Sitemap = [];
  let categories: MetadataRoute.Sitemap = [];
  let states: MetadataRoute.Sitemap = [];

  try {
    const [cards, archiveYears, stateFacts, categoryList] = await Promise.all([
      getCaseCards({ perPage: 48 }),
      getArchiveYears(),
      getStateFacts(),
      getCategoriesWithCounts(),
    ]);
    cases = cards.items.map((item) => ({
      url: `${base}/case/${item.permanentId.replace(/^#/, "")}`,
      lastModified: item.lastEditorialUpdate ? new Date(item.lastEditorialUpdate) : now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    }));
    years = archiveYears.map((year) => ({
      url: `${base}/year/${year.year}`,
      lastModified: now,
      changeFrequency: "yearly" as const,
      priority: 0.5,
    }));
    categories = categoryList
      .filter((category) => category.caseCount > 0)
      .map((category) => ({
        url: `${base}/archive?category=${category.slug}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      }));
    states = stateFacts
      .filter((state) => state.caseCount > 0)
      .map((state) => ({
        url: `${base}/states/${state.stateCode.toLowerCase().replace("in-", "")}`,
        lastModified: now,
        changeFrequency: "monthly" as const,
        priority: 0.6,
      }));
  } catch {
    // A sitemap must never take the site down; static entries still ship.
  }

  return [
    ...staticPaths.map((path) => ({
      url: `${base}${path}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : 0.7,
    })),
    ...cases,
    ...categories,
    ...states,
    ...years,
  ];
}

export const runtime = "nodejs";
export const revalidate = 3600;
export const dynamic = "force-static";
export { indiaStates };
