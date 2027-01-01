'use client';

import { useState } from 'react';

export function ContactForm() {
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('submitting');
    setFeedback('');
    const form = e.currentTarget;
    const fd = new FormData(form);
    const payload = {
      channel: String(fd.get('channel') ?? 'general'),
      senderName: String(fd.get('senderName') ?? '').trim() || undefined,
      senderEmail: String(fd.get('senderEmail') ?? '').trim() || undefined,
      relatedCaseId: String(fd.get('relatedCaseId') ?? '').trim() || undefined,
      message: String(fd.get('message') ?? '').trim(),
    };
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok?: boolean; id?: string; error?: string };
      if (!res.ok || !json.ok) {
        setStatus('error');
        setFeedback(json.error ?? 'Enquiry could not be stored.');
        return;
      }
      setStatus('success');
      setFeedback(`Enquiry recorded (Reference ${json.id ?? 'saved'}). No fixed response-time SLA is promised.`);
      form.reset();
    } catch {
      setStatus('error');
      setFeedback('Network error while sending enquiry.');
    }
  }

  return (
    <form onSubmit={onSubmit} className="bg-bg-elevated border border-rule rounded-2xl p-6 sm:p-8 space-y-4 max-w-2xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="contact-channel" className="block text-sm font-medium text-ink mb-1">Channel</label>
          <select id="contact-channel" name="channel" required className="w-full h-11 px-3 text-base sm:text-sm bg-bg border border-rule-strong rounded-full">
            <option value="corrections">Corrections &amp; takedowns</option>
            <option value="submissions">Case submissions</option>
            <option value="media">Media enquiries</option>
            <option value="general">General questions</option>
          </select>
        </div>
        <div>
          <label htmlFor="contact-case" className="block text-sm font-medium text-ink mb-1">Case ID (optional)</label>
          <input id="contact-case" name="relatedCaseId" type="text" placeholder="e.g. UI10DM01" className="w-full h-11 px-3 text-base sm:text-sm bg-bg border border-rule-strong rounded-full font-mono" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="contact-name" className="block text-sm font-medium text-ink mb-1">Your name (optional)</label>
          <input id="contact-name" name="senderName" type="text" placeholder="Your Name" className="w-full h-11 px-3 text-base sm:text-sm bg-bg border border-rule-strong rounded-full" />
        </div>
        <div>
          <label htmlFor="contact-email" className="block text-sm font-medium text-ink mb-1">Reply email (optional)</label>
          <input id="contact-email" name="senderEmail" type="email" placeholder="email@example.com" autoComplete="email" className="w-full h-11 px-3 text-base sm:text-sm bg-bg border border-rule-strong rounded-full" />
        </div>
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-sm font-medium text-ink mb-1">Message</label>
        <textarea id="contact-message" name="message" required minLength={10} maxLength={3000} rows={5} placeholder="Include relevant citation numbers or URLs." className="w-full p-3 text-base sm:text-sm bg-bg border border-rule-strong rounded-2xl" />
      </div>

      <button type="submit" disabled={status === 'submitting'} className="px-6 h-12 rounded-full bg-ink text-bg text-sm font-medium hover:bg-saffron disabled:opacity-60">
        {status === 'submitting' ? 'Sending...' : 'Send enquiry'}
      </button>

      {feedback ? (
        <div role={status === 'error' ? 'alert' : 'status'} className={`p-3.5 text-sm rounded-2xl border ${status === 'error' ? 'bg-status-unresolved-soft border-status-unresolved/40 text-status-unresolved' : 'bg-india-green-soft border-india-green/40 text-india-green'}`}>
          {feedback}
        </div>
      ) : null}
    </form>
  );
}
