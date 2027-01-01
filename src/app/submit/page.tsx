import type { Metadata } from 'next';
import { SubmissionForm } from '@/components/SubmissionForm';

export const metadata: Metadata = {
  title: 'Submit a Record or Correction',
  description: 'Suggest a new case, correction, or external source link for private editorial moderation.',
};

export default function SubmitPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
      <div className="border-b border-rule pb-6 space-y-2 max-w-2xl">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">Submit a Record or Correction</h1>
        <p className="text-base text-ink-secondary">
          No public account is required. Every entry enters a private moderation queue in <span className="font-mono">/rstmc/submissions</span> and is never published automatically.
        </p>
      </div>
      <SubmissionForm />
    </div>
  );
}
