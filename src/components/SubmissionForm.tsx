'use client';

import { useState } from 'react';

export function SubmissionForm() {
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('submitting');
    setFeedback('');

    const form = e.currentTarget;
    const fd = new FormData(form);
    const payload = {
      submissionType: String(fd.get('submissionType') ?? 'new_case'),
      relatedCaseId: String(fd.get('relatedCaseId') ?? '').trim() || undefined,
      subject: String(fd.get('subject') ?? '').trim(),
      summary: String(fd.get('summary') ?? '').trim(),
      externalLink: String(fd.get('externalLink') ?? '').trim() || undefined,
      submitterContact: String(fd.get('submitterContact') ?? '').trim() || undefined,
      consentGiven: fd.get('consentGiven') === 'on',
      rightsConfirmed: fd.get('rightsConfirmed') === 'on',
    };

    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok?: boolean; id?: string; error?: string };
      if (!res.ok || !json.ok) {
        setStatus('error');
        setFeedback(json.error ?? 'Submission could not be stored.');
        return;
      }
      setStatus('success');
      setFeedback(`Submission received privately for moderation. Reference ID: ${json.id ?? 'recorded'}. Nothing is published automatically.`);
      form.reset();
    } catch {
      setStatus('error');
      setFeedback('Network error while sending submission. Please try again.');
    }
  }

  return (
    <form onSubmit={onSubmit} className="bg-bg-elevated border border-rule rounded-2xl p-6 sm:p-8 space-y-5 max-w-2xl">
      <div role="note" className="p-3.5 bg-bg-subtle border border-rule rounded-2xl text-xs text-ink-secondary leading-relaxed">
        <strong>Link-only mode active:</strong> Direct file uploads and malware scanning are paused until private object storage credentials are configured. Share verifiable public source URLs below. Never submit passwords, private addresses, or endangering material.
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="sub-type" className="block text-sm font-medium text-ink mb-1">Submission type</label>
          <select id="sub-type" name="submissionType" required className="w-full h-11 px-3 text-base sm:text-sm bg-bg border border-rule-strong rounded-full">
            <option value="new_case">New case suggestion</option>
            <option value="correction">Correction to existing case</option>
            <option value="document_link">Document or source link</option>
            <option value="timeline_evidence">Additional timeline information</option>
          </select>
        </div>

        <div>
          <label htmlFor="sub-case-id" className="block text-sm font-medium text-ink mb-1">Related Case ID (optional)</label>
          <input id="sub-case-id" name="relatedCaseId" type="text" placeholder="e.g. UI10DM01" className="w-full h-11 px-3 text-base sm:text-sm bg-bg border border-rule-strong rounded-full font-mono" />
        </div>
      </div>

      <div>
        <label htmlFor="sub-subject" className="block text-sm font-medium text-ink mb-1">Subject</label>
        <input id="sub-subject" name="subject" type="text" required minLength={5} maxLength={160} placeholder="Concise description of the record or correction" className="w-full h-11 px-3 text-base sm:text-sm bg-bg border border-rule-strong rounded-full" />
      </div>

      <div>
        <label htmlFor="sub-summary" className="block text-sm font-medium text-ink mb-1">Details and context</label>
        <textarea id="sub-summary" name="summary" required minLength={20} maxLength={3000} rows={5} placeholder="Describe the factual update, event date, or discrepancy clearly." className="w-full p-3 text-base sm:text-sm bg-bg border border-rule-strong rounded-2xl" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="sub-link" className="block text-sm font-medium text-ink mb-1">External source URL (optional)</label>
          <input id="sub-link" name="externalLink" type="url" placeholder="https://..." className="w-full h-11 px-3 text-base sm:text-sm bg-bg border border-rule-strong rounded-full" />
        </div>
        <div>
          <label htmlFor="sub-contact" className="block text-sm font-medium text-ink mb-1">Optional contact (email)</label>
          <input id="sub-contact" name="submitterContact" type="email" placeholder="email@example.com" autoComplete="email" className="w-full h-11 px-3 text-base sm:text-sm bg-bg border border-rule-strong rounded-full" />
        </div>
      </div>

      <div className="space-y-2.5 text-xs text-ink-secondary">
        <label className="flex items-start gap-2.5">
          <input name="consentGiven" type="checkbox" required className="mt-0.5 w-4 h-4 accent-saffron" />
          <span>I understand that all submissions stay private until reviewed and may not be published.</span>
        </label>
        <label className="flex items-start gap-2.5">
          <input name="rightsConfirmed" type="checkbox" required className="mt-0.5 w-4 h-4 accent-saffron" />
          <span>I confirm I am submitting lawfully accessible information without private passwords or sensitive personal data.</span>
        </label>
      </div>

      <button
        type="submit"
        disabled={status === 'submitting'}
        className="px-6 h-12 rounded-full bg-ink text-bg text-sm font-medium hover:bg-saffron disabled:opacity-60 transition-colors"
      >
        {status === 'submitting' ? 'Submitting...' : 'Submit for private moderation'}
      </button>

      {feedback ? (
        <div
          role={status === 'error' ? 'alert' : 'status'}
          className={`p-3.5 text-sm rounded-2xl border ${
            status === 'error'
              ? 'bg-status-unresolved-soft border-status-unresolved/40 text-status-unresolved'
              : 'bg-india-green-soft border-india-green/40 text-india-green'
          }`}
        >
          {feedback}
        </div>
      ) : null}
    </form>
  );
}
