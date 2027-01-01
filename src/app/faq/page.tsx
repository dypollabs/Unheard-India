import type { Metadata } from 'next';
import { getRequestLocale } from '@/lib/server-locale';
import { listFaqs } from '@/server/dal';
import { FaqClient } from '@/components/FaqClient';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions',
  description: 'Answers about permanent Case IDs, methodology, maps, sources, translations, submissions, and privacy.',
};

export default async function FaqPage() {
  const [locale, faqs] = await Promise.all([getRequestLocale(), listFaqs()]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
      <div className="border-b border-rule pb-6 space-y-2 max-w-2xl">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">Frequently Asked Questions</h1>
        <p className="text-base text-ink-secondary">
          Answers reflect only features implemented in the current release.
        </p>
      </div>
      <FaqClient items={faqs} locale={locale} />
    </div>
  );
}
