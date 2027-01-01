import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Legal & Transparency Centre',
  description: 'Privacy, terms of use, disclaimers, copyright, data retention, and correction or takedown routes.',
};

export default function LegalPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
      <article className="max-w-3xl space-y-8">
        <div className="border-b border-rule pb-6 space-y-3">
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">Legal &amp; Transparency Centre</h1>
          <div role="note" className="p-4 border border-saffron-border bg-saffron-soft rounded-2xl text-sm text-ink">
            <strong>Legal review pending:</strong> These operational disclosures reflect the implemented software architecture and require formal review by qualified Indian legal counsel before public launch. No legal entity number, registered address, or advocate sign-off is claimed here.
          </div>
        </div>

        <section className="space-y-2">
          <h2 className="font-display text-2xl font-semibold text-ink">Privacy and Data Minimization</h2>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Public browsing, search, and PDF downloads require no user account, tracking profile, or newsletter registration. Voluntary public submissions and contact enquiries collect only what you enter and hash client IP addresses with a server-side salt solely for abuse and rate-limit logs.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-2xl font-semibold text-ink">Terms of Use and Disclaimers</h2>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Archive records summarize publicly cited material for informational and research purposes only. Nothing on this platform constitutes legal advice, a judicial determination, or a finding of guilt. Always consult the original external issuing authority or qualified counsel before relying on a record in legal proceedings.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-2xl font-semibold text-ink">External Links and Document Indexing</h2>
          <p className="text-sm text-ink-secondary leading-relaxed">
            The central document index links directly to original publishers and does not re-host third-party court orders or government PDFs. External destinations lie outside Unheard India&apos;s operational control.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-2xl font-semibold text-ink">Copyright, Attribution, and Takedown Route</h2>
          <p className="text-sm text-ink-secondary leading-relaxed">
            All third-party media assets require documented rights, licenses, and attribution before display. If you believe any record contains factual error, private personal data, court-restricted content, or unlicensed material, submit a correction or takedown enquiry via{' '}
            <Link href="/contact" className="text-saffron underline underline-offset-2">
              Contact
            </Link>{' '}
            or{' '}
            <Link href="/submit" className="text-saffron underline underline-offset-2">
              Submit Record
            </Link>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-2xl font-semibold text-ink">Security Disclosures</h2>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Administrative access at <span className="font-mono">/rstmc</span> uses Argon2id password hashing, mandatory TOTP authenticator enrollment, HttpOnly SameSite cookies, CSRF origin validation, RBAC permissions, and append-only audit logs. No plaintext secrets, passwords, or API keys are exposed to client code.
          </p>
        </section>
      </article>
    </div>
  );
}
