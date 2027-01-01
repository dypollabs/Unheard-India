import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DICTIONARY } from '@/lib/i18n';
import { getPublishedCaseById } from '@/server/dal';
import { renderQrSvg } from '@/server/case-id';
import { CaseViewClient } from '@/components/CaseViewClient';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

export async function generateMetadata({ params }: { params: Promise<{ caseId: string }> }): Promise<Metadata> {
  const { caseId } = await params;
  const record = await getPublishedCaseById(caseId);
  if (!record) return { title: 'अभिलेख नहीं मिला' };

  return {
    title: `#${record.caseId} ${record.title.hi ?? record.title.en}`,
    description: record.shortDescription.hi ?? record.shortDescription.en,
    alternates: {
      canonical: `${APP_URL}/case/${record.caseId}`,
      languages: {
        en: `${APP_URL}/case/${record.caseId}`,
        hi: `${APP_URL}/hi/case/${record.caseId}`,
      },
    },
  };
}

export default async function HindiCasePage({ params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = await params;
  const record = await getPublishedCaseById(caseId);
  if (!record) notFound();

  const qrSvg = await renderQrSvg(record.qrPayload);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
      <CaseViewClient record={record} qrSvg={qrSvg} locale="hi" dict={DICTIONARY.hi} />
    </div>
  );
}
