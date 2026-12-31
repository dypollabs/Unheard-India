import type { Metadata } from "next";
import Link from "next/link";
import { getArchiveStats, getArchiveYears, getCaseCards, getCategoriesWithCounts, getStateFacts } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Site map",
  description: "A human-readable map of every major section, category, region and archive page on Unheard India.",
  alternates: { canonical: "/sitemap" },
};

export default async function SitemapPage() {
  const [categories, stateFacts, years, recent, stats] = await Promise.all([
    getCategoriesWithCounts(),
    getStateFacts(),
    getArchiveYears(),
    getCaseCards({ perPage: 24 }),
    getArchiveStats(),
  ]);

  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem" }}>
      <p className="eyebrow">Site map</p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.5rem" }}>
        Everything in the archive
      </h1>
      <p className="muted measure">
        A structured, human-readable index. Machine-readable sitemaps are generated at{" "}
        <a href="/sitemap.xml">/sitemap.xml</a> and cover public pages only — drafts, moderation queues, admin surfaces
        and private APIs are excluded.
      </p>

      <section className="case-section" style={{ marginTop: "2rem" }}>
        <h2>Core sections</h2>
        <div className="chips">
          {[
            ["/", "Homepage"],
            ["/archive", "Complete archive"],
            ["/search", "Search"],
            ["/people", "People"],
            ["/states", "States & territories"],
            ["/status", "Status dashboard"],
            ["/insights", "Insights"],
            ["/documents", "Document index"],
            ["/timeline", "National timeline"],
            ["/year", "Year archive"],
            ["/network", "Case network"],
            ["/methodology", "Methodology"],
            ["/contact", "Contact"],
            ["/legal", "Legal & transparency"],
            ["/faq", "FAQ"],
          ].map(([href, label]) => (
            <Link className="chip" href={href} key={href}>
              {label}
            </Link>
          ))}
        </div>
      </section>

      <section className="case-section">
        <h2>Categories ({categories.length})</h2>
        <div className="chips">
          {categories.map((category) => (
            <Link className="chip" href={`/archive?category=${category.slug}`} key={category.slug}>
              {category.nameEn} ({category.caseCount})
            </Link>
          ))}
        </div>
      </section>

      <section className="case-section">
        <h2>States and territories ({stateFacts.filter((s) => s.caseCount > 0).length} with records)</h2>
        <div className="chips">
          {stateFacts.map((state) => (
            <Link className="chip" href={`/states/${state.stateCode.toLowerCase().replace("in-", "")}`} key={state.stateCode}>
              {state.nameEn} ({state.caseCount})
            </Link>
          ))}
        </div>
      </section>

      <section className="case-section">
        <h2>Years ({years.length})</h2>
        <div className="chips">
          {years.map((year) => (
            <Link className="chip" href={`/year/${year.year}`} key={year.year}>
              {year.year} ({year.case_count})
            </Link>
          ))}
        </div>
      </section>

      <section className="case-section">
        <h2>Published cases ({stats.publishedCases})</h2>
        <ul style={{ columns: 2, gap: "1.5rem", fontSize: "var(--text-sm)", paddingLeft: "1rem" }}>
          {recent.items.map((item) => (
            <li key={item.id} style={{ marginBottom: "0.35rem", breakInside: "avoid" }}>
              <Link href={`/case/${item.permanentId.replace(/^#/, "")}`}>{item.titleEn}</Link>{" "}
              <span className="mono muted">{item.permanentId}</span>
            </li>
          ))}
        </ul>
        {recent.total > recent.items.length ? (
          <p className="small muted">
            Showing {recent.items.length} of {recent.total}. <Link href="/archive">Open the complete archive →</Link>
          </p>
        ) : null}
      </section>
    </div>
  );
}
