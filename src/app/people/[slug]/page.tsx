import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPerson } from "@/lib/queries";
import { CaseId } from "@/components/case-id";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPerson(slug).catch(() => null);
  if (!data) return { title: "Profile not found" };
  return {
    title: `${data.person.name_en} — documented roles`,
    description: data.person.summary_en ?? `Documented roles for ${data.person.name_en} in the Unheard India archive.`,
    alternates: { canonical: `/people/${data.person.slug}` },
  };
}

export default async function PersonPage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getPerson(slug);
  if (!data) notFound();
  const { person, cases } = data;

  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem", maxWidth: 860 }}>
      <p className="eyebrow">
        <Link href="/people">People</Link> / Profile
      </p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.4rem" }}>
        {person.name_en}
      </h1>
      {person.summary_en ? <p className="case-deck" style={{ marginTop: 0 }}>{person.summary_en}</p> : null}
      {person.is_demo ? (
        <p className="notice" data-tone="neutral">
          Demonstration profile. This person is fictional and is shown to illustrate how documented roles, allegations
          and disputed claims are displayed. Nothing here describes a real individual.
        </p>
      ) : null}

      {person.bio_en ? (
        <details open style={{ marginTop: "1.25rem" }}>
          <summary style={{ cursor: "pointer", fontWeight: 600 }}>Biography</summary>
          <p className="prose" style={{ marginTop: "0.6rem" }}>{person.bio_en}</p>
        </details>
      ) : null}

      <h2 className="section-title" style={{ fontSize: "var(--text-lg)", marginTop: "2rem", marginBottom: "0.6rem" }}>
        Documented roles
      </h2>
      <p className="small muted">
        Each role is tied to a published case and labelled. An allegation is labelled as an allegation; a disputed claim
        is labelled as disputed. The archive does not treat any of these labels as a finding of fact.
      </p>
      <div className="table-scroll" style={{ marginTop: "0.75rem" }}>
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Case</th>
              <th scope="col">Role in record</th>
              <th scope="col">Claim status</th>
              <th scope="col">Case status</th>
            </tr>
          </thead>
          <tbody>
            {cases.map((row) => (
              <tr key={`${row.permanent_id}-${row.role_en}`}>
                <td>
                  <Link href={`/case/${row.permanent_id.replace(/^#/, "")}`}>{row.title_en}</Link>{" "}
                  <CaseId id={row.permanent_id} linked={false} />
                </td>
                <td>{row.role_en}</td>
                <td>
                  <span className="badge badge-plain" data-kind={row.claim_status === "confirmed" ? "concluded" : row.claim_status === "alleged" ? "ongoing" : "other"}>
                    {row.claim_status}
                  </span>
                </td>
                <td>{row.status_name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!cases.length ? <div className="empty-state">No published cases linked to this profile.</div> : null}

      <p className="small muted" style={{ marginTop: "2rem" }}>
        If you believe this profile contains an error, please use the{" "}
        <Link href="/contact">corrections channel</Link>. Corrections are reviewed before publication and recorded in the
        affected case&rsquo;s public change log.
      </p>
    </div>
  );
}
