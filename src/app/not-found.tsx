import Link from "next/link";
import { getCaseCards, getCategoriesWithCounts } from "@/lib/queries";
import { CaseCard } from "@/components/case-card";

/**
 * Branded 404 with search and archive navigation. Rendered on the server so it
 * still works if client JavaScript fails.
 */
export default async function NotFound() {
  let suggestions: Awaited<ReturnType<typeof getCaseCards>>["items"] = [];
  let categories: Awaited<ReturnType<typeof getCategoriesWithCounts>> = [];
  try {
    const [cards, categoryRows] = await Promise.all([getCaseCards({ perPage: 3 }), getCategoriesWithCounts()]);
    suggestions = cards.items;
    categories = categoryRows;
  } catch {
    suggestions = [];
    categories = [];
  }

  return (
    <div className="wrap" style={{ paddingBlock: "3rem" }}>
      <p className="error-code">404 — NOT FOUND</p>
      <h1 style={{ fontSize: "var(--text-2xl)", marginBottom: "0.75rem" }}>This record is not here.</h1>
      <p className="muted measure" style={{ marginBottom: "1.5rem" }}>
        The page may have moved, or the reference may be incorrect. Case URLs use the permanent identifier only, for
        example <span className="mono">/case/UI42AB78</span>. Try searching the archive by case title, Case ID,
        person or place.
      </p>

      <form className="search-field" action="/search" method="get" role="search" style={{ maxWidth: 620 }}>
        <label className="sr-only" htmlFor="notfound-search">
          Search the archive
        </label>
        <input id="notfound-search" name="q" type="search" placeholder="Search cases, people, places, IDs…" />
        <button className="btn" type="submit">
          Search
        </button>
      </form>

      <div className="chips" style={{ marginTop: "1rem" }}>
        <Link className="chip" href="/archive">
          Complete archive
        </Link>
        <Link className="chip" href="/states">
          Browse by state
        </Link>
        {categories.slice(0, 4).map((c) => (
          <Link className="chip" href={`/archive?category=${c.slug}`} key={c.slug}>
            {c.nameEn} ({c.caseCount})
          </Link>
        ))}
      </div>

      {suggestions.length ? (
        <section style={{ marginTop: "2.5rem" }}>
          <h2 className="section-title" style={{ marginBottom: "1rem", fontSize: "var(--text-lg)" }}>
            Recently published records
          </h2>
          <div className="case-grid">
            {suggestions.map((item) => (
              <CaseCard key={item.id} item={item} locale="en" />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
