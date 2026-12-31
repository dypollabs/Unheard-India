import type { Metadata } from "next";
import Link from "next/link";
import { getPeople } from "@/lib/queries";

export const metadata: Metadata = {
  title: "People archive",
  description:
    "Searchable index of people documented in the Unheard India archive, with their documented roles, associated cases and clear distinctions between confirmed roles, allegations and disputed claims.",
  alternates: { canonical: "/people" },
};

export default async function PeoplePage() {
  const people = await getPeople();
  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem" }}>
      <p className="eyebrow">People · {people.length} published profiles</p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.5rem" }}>
        People archive
      </h1>
      <p className="muted measure">
        A profile exists only where a role is documented in a published case. Every role is labelled confirmed, alleged
        or disputed. There is no separate organisation or court directory — those are found through search and case pages.
      </p>

      <div className="table-scroll" style={{ marginTop: "1.5rem" }}>
        <table className="data-table">
          <caption className="sr-only">Published people profiles</caption>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Documented in</th>
              <th scope="col">Cases</th>
            </tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.slug}>
                <td>
                  <Link href={`/people/${person.slug}`}>{person.name}</Link>{" "}
                  {person.isDemo ? <span className="badge badge-plain badge-demo">Demo</span> : null}
                </td>
                <td className="small muted">{person.summary ?? "—"}</td>
                <td className="mono">{person.caseCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!people.length ? <div className="empty-state">No published profiles.</div> : null}
    </div>
  );
}
