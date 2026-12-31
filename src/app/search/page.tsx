import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { getRunner } from "@/db/client";
import { search, type SearchResult } from "@/lib/search";
import { getCategoriesWithCounts, getStatusesWithCounts, getStateFacts } from "@/lib/queries";
import { LOCALE_COOKIE, localeFromCookies, t } from "@/lib/i18n";
import { highlightSegments, truncate } from "@/lib/format";
import { checkRateLimit } from "@/lib/rate-limit";
import { single, type SearchParamsInput } from "@/lib/archive-url";
import { CaseId } from "@/components/case-id";
import { normaliseCaseIdInput } from "@/lib/ids";
import { logger, errorContext } from "@/lib/logger";

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search cases, permanent Case IDs, people, organisations, places, events, documents, court references and categories across the Unheard India archive. Tolerant of typos, partial names and transliteration variants.",
  alternates: { canonical: "/search" },
  robots: { index: false, follow: true },
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParamsInput> }) {
  const params = await searchParams;
  const cookieStore = await cookies();
  const locale = localeFromCookies(cookieStore.get(LOCALE_COOKIE)?.value);

  const q = (single(params.q) ?? "").slice(0, 160);
  const type = single(params.type);
  const category = single(params.category);
  const state = single(params.state);
  const status = single(params.status);
  const page = Math.max(Number(single(params.page) ?? 1) || 1, 1);
  const perPage = 20;

  const [categories, statuses, stateFacts] = await Promise.all([
    getCategoriesWithCounts(),
    getStatusesWithCounts(),
    getStateFacts(),
  ]);

  let result: SearchResult = { hits: [], total: 0, query: q, terms: [], took: 0 };
  let rateLimited = false;
  let errorOccurred = false;

  if (q) {
    const limit = await checkRateLimit(`search:global`, { limit: 240, windowSeconds: 60 });
    if (!limit.allowed) rateLimited = true;
    else {
      try {
        const runner = await getRunner();
        // Direct Case ID lookup is handled first so a pasted identifier always
        // resolves, even if it is typed with or without the leading hash.
        result = await search(runner, q, {
          entityTypes: type ? [type] : undefined,
          category,
          state,
          status,
          limit: perPage,
          offset: (page - 1) * perPage,
        });
      } catch (error) {
        errorOccurred = true;
        logger.error("search.failed", { ...errorContext(error) });
      }
    }
  }

  const exactId = normaliseCaseIdInput(q);
  const suggestions = ["justice", "custody", "land", "water", "register", "witness"].filter(
    (suggestion) => !q.toLowerCase().includes(suggestion),
  );

  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem" }}>
      <div className="search-shell">
        <h1 className="section-title" style={{ fontSize: "var(--text-xl)", marginBottom: "0.35rem" }}>
          {t("nav.search", locale)}
        </h1>
        <p className="muted small" style={{ marginBottom: "1rem" }}>
          Searches case titles and aliases, permanent Case IDs, official identifiers, people, organisations, places,
          events, documents, sources and categories — with typo tolerance and partial matching.
        </p>

        <form action="/search" method="get" role="search">
          <div className="search-field">
            <label className="sr-only" htmlFor="q">
              {t("nav.search", locale)}
            </label>
            <input id="q" name="q" type="search" defaultValue={q} placeholder={t("search.placeholder", locale)} autoFocus />
            <button className="btn" type="submit">
              {t("search.submit", locale)}
            </button>
          </div>

          <details style={{ marginBottom: "1rem" }} open={Boolean(type || category || state || status)}>
            <summary style={{ cursor: "pointer", fontSize: "var(--text-sm)", fontWeight: 600 }}>
              {t("search.advanced", locale)}
            </summary>
            <div className="filters" style={{ marginTop: "0.75rem" }}>
              <div className="field">
                <label htmlFor="type">Record type</label>
                <select id="type" name="type" defaultValue={type ?? ""}>
                  <option value="">All types</option>
                  <option value="case">Cases</option>
                  <option value="event">Timeline events</option>
                  <option value="person">People</option>
                  <option value="location">Places</option>
                  <option value="document">Documents</option>
                  <option value="source">Sources</option>
                  <option value="official_id">Official identifiers</option>
                  <option value="organisation">Organisations</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="s-category">Category</label>
                <select id="s-category" name="category" defaultValue={category ?? ""}>
                  <option value="">All categories</option>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="s-state">State or territory</label>
                <select id="s-state" name="state" defaultValue={state ?? ""}>
                  <option value="">All regions</option>
                  {stateFacts.filter((s) => s.caseCount > 0).map((s) => (
                    <option key={s.stateCode} value={s.stateCode}>
                      {s.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="s-status">Status</label>
                <select id="s-status" name="status" defaultValue={status ?? ""}>
                  <option value="">Any status</option>
                  {statuses.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </details>
        </form>

        {rateLimited ? (
          <div className="form-message" data-tone="error">
            Search is receiving too many requests from this network. Please wait a moment and try again.
          </div>
        ) : null}
        {errorOccurred ? (
          <div className="form-message" data-tone="error">
            Search is temporarily unavailable. The archive pages remain browsable while this is investigated.
          </div>
        ) : null}

        {q ? (
          <div style={{ marginTop: "1.25rem" }}>
            <p className="result-count" aria-live="polite">
              {result.total} {t("search.results", locale)} for “{q}” {result.took ? `· ${result.took} ms` : ""}
            </p>

            {exactId ? (
              <p className="small" style={{ marginTop: "0.35rem" }}>
                Direct identifier match: <CaseId id={exactId} />{" "}
                <Link href={`/case/${exactId.replace(/^#/, "")}`}>open the record →</Link>
              </p>
            ) : null}

            {result.hits.length ? (
              <div style={{ marginTop: "0.75rem" }}>
                {result.hits.map((hit) => (
                  <div className="search-hit" key={`${hit.entityType}-${hit.entityId}`}>
                    <div className="search-hit-head">
                      <span className="search-hit-meta">{hit.entityType.replace(/_/g, " ")}</span>
                      <a className="search-hit-title" href={hit.url}>
                        {highlightSegments(hit.title, result.terms).map((segment, index) =>
                          segment.hit ? <mark key={index}>{segment.text}</mark> : <span key={index}>{segment.text}</span>,
                        )}
                      </a>
                      <span className="search-hit-meta">match: {hit.matchKind}</span>
                      {hit.caseRef ? <CaseId id={hit.caseRef} linked={false} /> : null}
                    </div>
                    {hit.subtitle ? <span className="small muted">{hit.subtitle}</span> : null}
                    {hit.body ? (
                      <p className="search-hit-snippet" style={{ margin: 0 }}>
                        {highlightSegments(truncate(hit.body, 220), result.terms).map((segment, index) =>
                          segment.hit ? <mark key={index}>{segment.text}</mark> : <span key={index}>{segment.text}</span>,
                        )}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ marginTop: "1rem" }}>
                <p style={{ margin: 0 }}>{t("search.noResults", locale)}</p>
                <div className="chips">
                  {suggestions.map((suggestion) => (
                    <Link className="chip" key={suggestion} href={`/search?q=${suggestion}`}>
                      {suggestion}
                    </Link>
                  ))}
                </div>
                <p className="small muted" style={{ margin: 0 }}>
                  Try browsing the <Link href="/archive">complete archive</Link>, the <Link href="/states">state map</Link>{" "}
                  or the <Link href="/status">status dashboard</Link>.
                </p>
              </div>
            )}

            {result.total > perPage ? (
              <nav className="pagination" aria-label="Search pagination">
                <Link
                  href={`/search?${new URLSearchParams({ q, ...(type ? { type } : {}), page: String(Math.max(page - 1, 1)) }).toString()}`}
                  aria-disabled={page <= 1}
                >
                  ← {t("pagination.previous", locale)}
                </Link>
                <span>
                  {t("pagination.page", locale)} {page} of {Math.ceil(result.total / perPage)}
                </span>
                <Link
                  href={`/search?${new URLSearchParams({ q, ...(type ? { type } : {}), page: String(page + 1) }).toString()}`}
                  aria-disabled={page >= Math.ceil(result.total / perPage)}
                >
                  {t("pagination.next", locale)} →
                </Link>
              </nav>
            ) : null}
          </div>
        ) : (
          <div className="empty-state" style={{ marginTop: "1rem", textAlign: "left", justifyItems: "start" }}>
            <p style={{ margin: 0, color: "var(--ink)" }}>
              <strong>What you can search</strong>
            </p>
            <p className="small muted" style={{ margin: 0 }}>
              Permanent Case IDs (with or without the #), FIR and court reference strings where an editor has added them,
              people and their documented roles, organisations, districts and cities, event descriptions, document
              titles and publishers, categories and status labels.
            </p>
            <div className="chips" style={{ margin: 0 }}>
              {suggestions.slice(0, 4).map((suggestion) => (
                <Link className="chip" key={suggestion} href={`/search?q=${suggestion}`}>
                  {suggestion}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
