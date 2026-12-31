import type { Metadata } from "next";
import { getPublicFaq } from "@/lib/queries";
import { FaqSearch } from "@/components/faq-search";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description:
    "Answers about archive navigation, methodology, Case IDs, QR codes, sources and credibility labels, corrections, submissions, privacy and downloads.",
  alternates: { canonical: "/faq" },
};

export default async function FaqPage() {
  const entries = await getPublicFaq();
  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem", maxWidth: 900 }}>
      <p className="eyebrow">FAQ · {entries.length} published answers</p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.5rem" }}>
        Frequently asked questions
      </h1>
      <p className="muted measure">
        Grouped by topic and searchable. If your question is not answered here, the contact page routes to the right
        review queue.
      </p>
      <FaqSearch entries={entries} />
    </div>
  );
}
