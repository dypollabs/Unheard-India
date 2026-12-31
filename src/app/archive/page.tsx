import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { CaseCard, CaseCardListRow } from "@/components/case-card";
import {
  getCaseCards,
  getCategoriesWithCounts,
  getStatusesWithCounts,
  getStateFacts,
  getArchiveYears,
} from "@/lib/queries";
import { LOCALE_COOKIE, localeFromCookies, t } from "@/lib/i18n";
import { stateName } from "@/lib/india";
import { buildQuery, single, PAGE_SIZE, type SearchParamsInput } from "@/lib/archive-url";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "Complete archive",
  description:
    "Every published case in the Unheard India archive, filterable by category, state or territory, status and year. Chronological order is the only standard sort.",
  alternates: { canonical: "/archive" },
};

export default async function ArchivePage({ searchParams }: { searchParams: Promise<SearchParamsInput> }) {
  const params = await searchParams;
  const cookieStore = await cookies();
  const locale = localeFromCookies(cookieStore.get(LOCALE_COOKIE)?.value);

  const category = single(params.category);
  const state = single(params.state);
  const status = single(params.status);
  const yearParam = single(params.year);
  const year = yearParam ? Number(yearParam) : undefined;
  const q = single(params.q);
  const view = single(params.view) === "list" ? "list" : "grid";
  const page = Math.max(Number(single(params.page) ?? 1) || 1, 1);

  const [result, categories, statuses, stateFacts, years] = await Promise.all([
    getCaseCards({ category, state, status, year, q, page, perPage: PAGE_SIZE }),
    getCategoriesWithCounts(),
    getStatusesWithCounts(),
    getStateFacts(),
    getArchiveYears(),
  ]);

  const base = { category, state, status, year, q, view };
  const without = (key: string) => buildQuery({ ...base, [key]: undefined, page: undefined });

  const activeFilters: { label: string; href: string }[] = [];
  if (category)
    activeFilters.push({
      label: `Category: ${categories.find((c) => c.slug === category)?.nameEn ?? category}`,
      href: `/archive${without("category")}`,
    });
  if (state) activeFilters.push({ label: `State: ${stateName(state)}`, href: `/archive${without("state")}` });
  if (status)
    activeFilters.push({
      label: `Status: ${statuses.find((s) => s.slug === status)?.nameEn ?? status}`,
      href: `/archive${without("status")}`,
    });
  if (year) activeFilters.push({ label: `Year: ${year}`, href: `/archive${without("year")}` });
  if (q) activeFilters.push({ label: `Search: “${q}”`, href: `/archive${without("q")}` });

  const totalPages = Math.max(Math.ceil(result.total / result.perPage), 1);
  const statesWithCases = stateFacts.filter((s) => s.caseCount > 0);

  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem" }}>
      <p className="eyebrow">Chronological · {formatNumber(result.total)} records</p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.5rem" }}>
        {t("archive.title", locale)}
      </h1>
      <p className="muted measure">
        Filtering narrows the set; it never re-ranks it. Every case is ordered by its most recent documented event,
        newest first. There is no priority or popularity sort — internal priority never influences public order.
      </p>

      <form className="filters" method="get" action="/archive" aria-label={t("archive.filters", locale)}>
        <div className="field">
          <label htmlFor="filter-q">Search within archive</label>
          <input id="filter-q" name="q" type="search" defaultValue={q ?? ""} placeholder="Title or Case ID" maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="filter-category">{t("archive.category", locale)}</label>
          <select id="filter-category" name="category" defaultValue={category ?? ""}>
            <option value="">{t("common.all", locale)}</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.nameEn} ({c.caseCount})
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-state">{t("archive.state", locale)}</label>
          <select id="filter-state" name="state" defaultValue={state ?? ""}>
            <option value="">{t("common.all", locale)}</option>
            {statesWithCases.map((s) => (
              <option key={s.stateCode} value={s.stateCode}>
                {s.nameEn} ({s.caseCount})
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-status">{t("archive.status", locale)}</label>
          <select id="filter-status" name="status" defaultValue={status ?? ""}>
            <option value="">{t("common.all", locale)}</option>
            {statuses.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.nameEn} ({s.caseCount})
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-year">{t("archive.year", locale)}</label>
          <select id="filter-year" name="year" defaultValue={year ? String(year) : ""}>
            <option value="">{t("common.all", locale)}</option>
            {years.map((y) => (
              <option key={y.year} value={y.year}>
                {y.year} ({y.case_count})
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-sort">{t("archive.sort", locale)}</label>
          <select id="filter-sort" name="sort" defaultValue="chrono" disabled>
            <option value="chrono">{t("archive.sort.chrono", locale)}</option>
          </select>
        </div>
        <input type="hidden" name="view" value={view} />
        <div className="field" style={{ alignSelf: "end" }}>
          <button className="btn" type="submit">
            Apply filters
          </button>
        </div>
      </form>

      <div className="archive-toolbar">
        <span className="result-count">
          {formatNumber(result.total)} {t("search.results", locale)} · {t("pagination.page", locale)} {result.page} of {totalPages}
        </span>
        <div className="view-toggle" role="group" aria-label="View">
          <Link
            href={`/archive${buildQuery({ ...base, view: "grid", page: undefined })}`}
            aria-current={view === "grid" ? "true" : undefined}
          >
            {t("archive.grid", locale)}
          </Link>
          <Link
            href={`/archive${buildQuery({ ...base, view: "list", page: undefined })}`}
            aria-current={view === "list" ? "true" : undefined}
          >
            {t("archive.list", locale)}
          </Link>
        </div>
      </div>

      {activeFilters.length ? (
        <div className="chips">
          <span className="small muted">Active:</span>
          {activeFilters.map((filter) => (
            <Link className="chip" href={filter.href} key={filter.label}>
              {filter.label} <span aria-hidden="true">×</span>
            </Link>
          ))}
          <Link className="chip chip-clear" href="/archive">
            {t("archive.reset", locale)}
          </Link>
        </div>
      ) : null}

      {result.items.length ? (
        view === "grid" ? (
          <div className="case-grid">
            {result.items.map((item) => (
              <CaseCard key={item.id} item={item} locale={locale} />
            ))}
          </div>
        ) : (
          <div className="case-grid" data-view="list">
            {result.items.map((item) => (
              <CaseCardListRow key={item.id} item={item} locale={locale} />
            ))}
          </div>
        )
      ) : (
        <div className="empty-state">
          <p style={{ margin: 0 }}>{t("archive.empty", locale)}</p>
          <Link className="btn btn-secondary" href="/archive">
            {t("archive.reset", locale)}
          </Link>
        </div>
      )}

      {totalPages > 1 ? (
        <nav className="pagination" aria-label="Pagination">
          <Link href={`/archive${buildQuery({ ...base, page: Math.max(page - 1, 1) })}`} aria-disabled={page <= 1}>
            ← {t("pagination.previous", locale)}
          </Link>
          <span aria-current="page">
            {t("pagination.page", locale)} {page} of {totalPages}
          </span>
          <Link href={`/archive${buildQuery({ ...base, page: Math.min(page + 1, totalPages) })}`} aria-disabled={page >= totalPages}>
            {t("pagination.next", locale)} →
          </Link>
        </nav>
      ) : null}
    </div>
  );
}
