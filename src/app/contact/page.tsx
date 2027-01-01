import type { Metadata } from 'next';
import { ContactForm } from '@/components/ContactForm';

export const metadata: Metadata = {
  title: 'Contact Unheard India',
  description: 'Reach editorial desks for corrections, case submissions, media enquiries, and general questions.',
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
      <div className="border-b border-rule pb-6 space-y-2 max-w-2xl">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">Contact</h1>
        <p className="text-base text-ink-secondary">
          Select the appropriate channel below. No unapproved response-time guarantee or invented office address is displayed.
        </p>
      </div>
      <ContactForm />
    </div>
  );
}
