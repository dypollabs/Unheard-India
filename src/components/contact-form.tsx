"use client";

import { useActionState } from "react";
import { submitContactAction } from "@/app/contact/actions";
import type { SubmissionResult } from "@/lib/submissions";

const CHANNELS = [
  { key: "correction", label: "Corrections", hint: "Something in a published record is wrong or incomplete." },
  { key: "case_suggestion", label: "Case submission", hint: "A matter the archive does not yet hold." },
  { key: "document", label: "Document or link", hint: "A public document the archive should cite." },
  { key: "media", label: "Photograph or media", hint: "Media references with clear provenance and rights." },
  { key: "media_enquiry", label: "Media enquiry", hint: "Journalists and researchers." },
  { key: "general", label: "General", hint: "Anything else." },
];

/**
 * Structured submission form. Required consent, rights declaration, and a
 * moderation-first outcome. No account is required or created.
 */
export function ContactForm() {
  const [state, action, pending] = useActionState<SubmissionResult | null, FormData>(submitContactAction, null);

  if (state?.ok) {
    return (
      <div className="admin-card" role="status" aria-live="polite">
        <h2>Submission received</h2>
        <p>{state.message}</p>
        <p className="small muted">
          Reference: <span className="mono">{state.reference}</span> — keep this if you need to follow up. No account has
          been created and nothing has been published.
        </p>
      </div>
    );
  }

  return (
    <form className="admin-card admin-form" action={action} noValidate>
      <h2>Send a submission</h2>
      <div className="field">
        <label htmlFor="kind">Channel</label>
        <select id="kind" name="kind" defaultValue="correction">
          {CHANNELS.map((channel) => (
            <option key={channel.key} value={channel.key}>
              {channel.label} — {channel.hint}
            </option>
          ))}
        </select>
      </div>

      <div className="admin-grid">
        <div className="field">
          <label htmlFor="name">Your name (optional)</label>
          <input id="name" name="name" type="text" maxLength={120} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="email">Email (optional, for replies)</label>
          <input id="email" name="email" type="email" maxLength={200} autoComplete="email" />
        </div>
      </div>

      <div className="admin-grid">
        <div className="field">
          <label htmlFor="caseReference">Case reference (optional)</label>
          <input id="caseReference" name="caseReference" type="text" placeholder="#UI42AB78" maxLength={40} />
          {state?.fieldErrors?.caseReference ? <span className="form-message" data-tone="error">{state.fieldErrors.caseReference[0]}</span> : null}
        </div>
        <div className="field">
          <label htmlFor="supportingUrl">Link to a public source (optional)</label>
          <input id="supportingUrl" name="supportingUrl" type="url" maxLength={500} placeholder="https://" />
          {state?.fieldErrors?.supportingUrl ? <span className="form-message" data-tone="error">{state.fieldErrors.supportingUrl[0]}</span> : null}
        </div>
      </div>

      <div className="field">
        <label htmlFor="message">What should we know?</label>
        <textarea id="message" name="message" rows={7} minLength={20} maxLength={5000} required />
        {state?.fieldErrors?.message ? <span className="form-message" data-tone="error">{state.fieldErrors.message[0]}</span> : null}
      </div>

      <label className="checkbox">
        <input type="checkbox" name="consentRights" required />
        <span>
          I confirm I have the right to share this material, that it contains no unlawful content, and that I understand
          it may be independently verified before any use.
        </span>
      </label>
      <label className="checkbox">
        <input type="checkbox" name="consentPrivacy" required />
        <span>
          I understand submissions are stored privately for moderation, that a keyed hash of my network address is kept
          for abuse prevention, and that no public account is created.
        </span>
      </label>

      {state?.fieldErrors?.consentRights || state?.fieldErrors?.consentPrivacy ? (
        <div className="form-message" data-tone="error">
          Both declarations must be confirmed before a submission can be accepted.
        </div>
      ) : null}
      {state && !state.ok ? (
        <div className="form-message" data-tone="error" role="alert">
          {state.message}
        </div>
      ) : null}

      <div>
        <button className="btn" type="submit" disabled={pending}>
          {pending ? "Sending…" : "Send for moderation"}
        </button>
      </div>
      <p className="small muted" style={{ margin: 0 }}>
        Submissions are never published automatically. Review involves source verification and, where needed, editorial
        and legal checks. We cannot promise a response time; every submission is read.
      </p>
    </form>
  );
}
