import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/contact-form";
import { getSiteSettings } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Separate channels for corrections, case submissions, document references, media enquiries and general questions. Submissions are moderated and never published automatically.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  let contact: Record<string, string> = {};
  try {
    contact = (await getSiteSettings()).contact;
  } catch {
    contact = {};
  }

  const channels = [
    { label: "Corrections", key: "corrections", description: "Errors, missing context or misattributed sources in a published record." },
    { label: "Case submissions", key: "submissions", description: "A matter with a documentary trail the archive does not yet hold." },
    { label: "Media enquiries", key: "media", description: "Journalists, researchers and documentary producers." },
    { label: "General questions", key: "general", description: "Anything else, including accessibility and data-protection requests." },
  ];

  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem", maxWidth: 980 }}>
      <p className="eyebrow">Contact</p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.5rem" }}>
        Contact the editorial desk
      </h1>
      <p className="muted measure">
        Choose a channel so your message reaches the right review queue. We do not promise response times we cannot
        meet, and we cannot give legal advice or act as a representative in any proceeding.
      </p>

      <div className="admin-grid" style={{ margin: "1.5rem 0" }}>
        {channels.map((channel) => (
          <div className="admin-card" key={channel.key}>
            <h2 style={{ fontSize: "var(--text-base)" }}>{channel.label}</h2>
            <p className="small muted" style={{ marginBottom: "0.5rem" }}>{channel.description}</p>
            <p className="mono small" style={{ margin: 0, wordBreak: "break-all" }}>
              {contact[channel.key] ?? "not configured"}
            </p>
          </div>
        ))}
      </div>
      <p className="small muted">
        These addresses are configuration placeholders in this deployment. No real mailbox is monitored until the
        operator supplies one — do not send sensitive material to an unverified address.
      </p>

      <div style={{ marginTop: "1.5rem" }}>
        <ContactForm />
      </div>

      <section className="case-section" style={{ marginTop: "2rem" }}>
        <h2>What happens to a submission</h2>
        <ol className="prose">
          <li>It is stored in a private moderation queue; nothing is published automatically.</li>
          <li>A reviewer checks provenance, the source link and any rights or privacy implications.</li>
          <li>Where a correction is accepted, the case&rsquo;s public change log records what changed and why.</li>
          <li>Where a submission cannot be used, the reason is recorded internally. We may not be able to reply to every submission.</li>
        </ol>
        <p className="small muted">
          Never send us material you do not have the right to share. Read the{" "}
          <Link href="/legal#submissions">submission and moderation policy</Link> and the{" "}
          <Link href="/legal#privacy">privacy notice</Link> first.
        </p>
      </section>
    </div>
  );
}
