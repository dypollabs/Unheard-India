import type { Metadata } from "next";
import Link from "next/link";
import { getSiteSettings } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Legal & transparency centre",
  description:
    "Privacy, terms, disclaimers, copyright and source attribution, editorial independence, data protection, submission and moderation, corrections policy, and limitations on public and third-party information.",
  alternates: { canonical: "/legal" },
};

export default async function LegalPage() {
  const settings = await getSiteSettings().catch(() => ({ contact: {} as Record<string, string> }));

  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem", maxWidth: 900 }}>
      <p className="eyebrow">Legal &amp; transparency</p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.5rem" }}>
        Legal &amp; transparency centre
      </h1>

      <div className="notice" data-tone="warning">
        <strong>Status of this text: draft for counsel review.</strong> This copy is a structural starting point written
        for an operator to review with qualified Indian counsel before publication. It is not legal advice, has not been
        reviewed by a lawyer, and creates no legal claims, registrations or certifications. Replace the bracketed
        placeholders and remove this notice only after professional review.
      </div>

      <nav className="chips" aria-label="Sections">
        {[
          ["privacy", "Privacy"],
          ["terms", "Terms of use"],
          ["disclaimers", "Disclaimers"],
          ["copyright", "Copyright & attribution"],
          ["independence", "Editorial independence"],
          ["data-protection", "Data protection"],
          ["submissions", "Submissions & moderation"],
          ["corrections", "Corrections"],
          ["limitations", "Limitations"],
        ].map(([id, label]) => (
          <a className="chip" href={`#${id}`} key={id}>
            {label}
          </a>
        ))}
      </nav>

      <section className="case-section" id="privacy">
        <h2>Privacy notice</h2>
        <div className="prose">
          <p>
            <strong>What is collected.</strong> The archive does not create visitor accounts and does not use advertising
            or third-party analytics. When you submit a correction, case suggestion, document reference or media
            enquiry, the text you provide is stored along with any contact details you choose to enter, and a keyed hash
            of your network address and browser user-agent for abuse prevention. Raw addresses are not stored.
          </p>
          <p>
            <strong>Why.</strong> To review and verify submissions, prevent spam and abuse, and keep an audit trail of
            editorial decisions. Legal basis, retention periods and the identity of the data controller must be
            completed by the operator: <span className="mono">[controller name, address, contact, retention periods]</span>.
          </p>
          <p>
            <strong>Cookies.</strong> Two first-party preferences are stored: your language choice and your theme choice.
            Both are strictly functional, contain no identifiers, and are not shared.
          </p>
          <p>
            <strong>Your rights.</strong> Requests about personal data — access, correction, deletion where applicable —
            go to the corrections channel (<span className="mono">{settings.contact.corrections ?? "not configured"}</span>).
            Where a record is retained for archival or public-interest reasons, the request will be assessed against those
            obligations and the outcome explained.
          </p>
        </div>
      </section>

      <section className="case-section" id="terms">
        <h2>Terms of use</h2>
        <div className="prose">
          <p>
            The archive is provided for information and research. Records describe documentation; they are not legal
            advice, and they are not findings of criminal or civil liability. You may read, quote and cite records with
            attribution. Bulk automated collection of the site, or use of it to build a competing dataset, requires
            written permission.
          </p>
          <p>
            The operator may change, correct, withdraw or republish records at any time. Availability is not guaranteed.
            [Governing law, jurisdiction and dispute-resolution text to be completed by counsel.]
          </p>
        </div>
      </section>

      <section className="case-section" id="disclaimers">
        <h2>Disclaimers</h2>
        <div className="prose">
          <p>
            Every case, person and document in this deployment is fictional demonstration material and is labelled as
            such. Once real records are published, the following applies: names appear because they appear in cited public
            records; inclusion is not an allegation of wrongdoing; allegations and disputed claims are labelled as such;
            and an unresolved status means the archive holds no documented conclusion.
          </p>
          <p>
            Nothing here should be read as a statement about the character, guilt or conduct of any person. If you believe
            a record is inaccurate or unfairly identifies you, use the corrections channel.
          </p>
        </div>
      </section>

      <section className="case-section" id="copyright">
        <h2>Copyright and source attribution</h2>
        <div className="prose">
          <p>
            Editorial text, chronology and record structure are published by Unheard India. Underlying documents remain
            the property of their publishers; the archive stores metadata and links only, never mirrored files. Quotations
            from third-party sources are attributed with a numbered reference and a link to the original where one exists.
          </p>
          <p>
            Illustrative imagery is generated or licensed for this archive and is labelled illustrative. It is never
            presented as documentary evidence and carries no claim to depict any real scene or person.
          </p>
        </div>
      </section>

      <section className="case-section" id="independence">
        <h2>Editorial independence</h2>
        <div className="prose">
          <p>
            No sponsor, political party, litigant or government body has approval rights over what the archive publishes.
            Where a funder or partner exists, it must be disclosed on this page. Current disclosure:{" "}
            <span className="mono">[funding and partnership disclosure to be supplied]</span>.
          </p>
        </div>
      </section>

      <section className="case-section" id="data-protection">
        <h2>Data protection and security</h2>
        <div className="prose">
          <p>
            Administrative access is restricted, protected by password plus a second factor, logged in an append-only
            audit trail, and reviewed periodically. Passwords are hashed with Argon2id; authenticator seeds are encrypted
            at rest; recovery codes are stored only as hashes. Submissions are held privately and are not exposed through
            any public endpoint.
          </p>
          <p>
            No system is perfectly secure. Residual risks — including operator error, third-party hosting incidents and
            account compromise — are documented in the repository&rsquo;s security notes and are the operator&rsquo;s
            responsibility to manage.
          </p>
        </div>
      </section>

      <section className="case-section" id="submissions">
        <h2>Submission and moderation policy</h2>
        <div className="prose">
          <p>
            Submissions must be lawful, must not include material you have no right to share, and must not contain
            personal data about third parties that is not necessary to the matter. Every submission is reviewed by a
            person; publication requires verification of the underlying source and, for sensitive material, editorial and
            legal review. The archive may decline a submission without giving reasons, and may keep a private record of
            the decision.
          </p>
          <p>
            Do not submit material obtained unlawfully, material that identifies a protected person, or content that
            could prejudice active proceedings.
          </p>
        </div>
      </section>

      <section className="case-section" id="corrections">
        <h2>Corrections policy</h2>
        <div className="prose">
          <p>
            Corrections are published in the affected record&rsquo;s public change log with a note explaining what
            changed. Where a correction materially changes the record, the previous wording is described rather than
            silently replaced. Private reviewer notes are never published. Permanent Case IDs and issued QR identity
            payloads are never altered by a correction.
          </p>
        </div>
      </section>

      <section className="case-section" id="limitations">
        <h2>Limitations on public and third-party information</h2>
        <div className="prose">
          <p>
            Court records, government reports and reporting may themselves be incomplete, inaccurate or contested. The
            archive reports what a document says — it does not certify that the document is correct. Where an external
            link breaks, the metadata remains and the link status is shown; files are never copied to this site.
          </p>
          <p>
            This archive cannot provide legal advice, cannot act on anyone&rsquo;s behalf, and cannot compel any authority
            to act. See the <Link href="/methodology">methodology</Link> for how records are assembled and reviewed.
          </p>
        </div>
      </section>
    </div>
  );
}
