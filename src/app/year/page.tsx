import type { Metadata } from "next";
import Link from "next/link";
import { getArchiveYears } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Year archive",
  description: "Browse the Unheard India archive year by year, with documented case counts and event counts for every year represented.",
  alternates: { canonical: "/year" },
};

export default async function YearIndexPage() {
  const years = await getArchiveYears();
  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem" }}>
      <p className="eyebrow">Year archive · {years.length} years represented</p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.5rem" }}>
        Browse by year
      </h1>
      <p className="muted measure">
        Each year page carries an editorial introduction, monthly navigation, the documented events of that year, and the
        cases whose records begin or continue in it. Years present in the archive are listed; there are no empty filler
        pages.
      </p>

      <div className="table-scroll" style={{ marginTop: "1.5rem" }}>
        <table className="data-table">
          <caption className="sr-only">Years represented in the archive</caption>
          <thead>
            <tr>
              <th scope="col">Year</th>
              <th scope="col">Cases started</th>
              <th scope="col">Documented events</th>
              <th scope="col">Open</th>
            </tr>
          </thead>
          <tbody>
            {[...years].reverse().map((year) => (
              <tr key={year.year}>
                <td className="mono">
                  <Link href={`/year/${year.year}`}>{year.year}</Link>
                </td>
                <td className="mono">{year.case_count}</td>
                <td className="mono">{year.event_count}</td>
                <td>
                  <Link href={`/year/${year.year}`}>Open →</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!years.length ? <div className="empty-state">No dated records yet.</div> : null}
    </div>
  );
}
