import type { Metadata } from 'next';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { listDocuments } from '@/server/dal';

export const metadata: Metadata = {
  title: 'Central Document Index',
  description: 'Bibliographic metadata index linking strictly to original external publisher documents.',
};

export default async function DocumentsPage() {
  const docs = await listDocuments();

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
      <div className="border-b border-rule pb-6 space-y-2 max-w-3xl">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">Central Document Index</h1>
        <p className="text-base text-ink-secondary">
          Unheard India does not mirror or re-host third-party source documents. Every entry records issuing authority metadata and links directly to the original external publisher.
        </p>
      </div>

      {docs.length > 0 ? (
        <div className="bg-bg-elevated border border-rule rounded-2xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <caption className="sr-only">Document metadata index with external publisher links</caption>
            <thead className="bg-bg-subtle text-xs text-ink-secondary">
              <tr>
                <th scope="col" className="p-4 font-medium">Document title</th>
                <th scope="col" className="p-4 font-medium">Type</th>
                <th scope="col" className="p-4 font-medium">Issuing authority</th>
                <th scope="col" className="p-4 font-medium">Date</th>
                <th scope="col" className="p-4 font-medium">Case ID</th>
                <th scope="col" className="p-4 font-medium">Source link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {docs.map((doc) => (
                <tr key={doc.id} className="hover:bg-bg-subtle/60">
                  <td className="p-4">
                    <div className="font-medium text-ink">{doc.title}</div>
                    {doc.accessLimitation ? (
                      <div className="text-xs text-ink-muted mt-0.5">{doc.accessLimitation}</div>
                    ) : null}
                  </td>
                  <td className="p-4 text-ink-secondary whitespace-nowrap">{doc.documentType}</td>
                  <td className="p-4 text-ink-secondary">{doc.issuingAuthority}</td>
                  <td className="p-4 font-mono text-xs text-ink-muted whitespace-nowrap">{doc.publishedDate ?? 'Undated'}</td>
                  <td className="p-4 font-mono text-xs whitespace-nowrap">
                    {doc.caseIds.map((id) => (
                      <Link key={id} href={`/case/${id}`} className="text-saffron hover:underline mr-2">
                        #{id}
                      </Link>
                    ))}
                  </td>
                  <td className="p-4 whitespace-nowrap">
                    <a
                      href={doc.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-chakra-indigo hover:underline"
                    >
                      <span>External URL</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-ink-muted bg-bg-elevated border border-rule rounded-2xl p-8">
          No external document metadata entries loaded yet.
        </p>
      )}
    </div>
  );
}
