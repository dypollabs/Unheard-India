import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-20 sm:py-28">
      <div className="max-w-xl space-y-5">
        <div className="font-mono text-sm text-saffron">404: Record Not Found</div>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">
          This page is not in the public archive.
        </h1>
        <p className="text-base text-ink-secondary leading-relaxed">
          The URL may be mistyped, withdrawn, or awaiting publication. Search the complete archive by keyword or permanent <span className="font-mono">#UIXXYYZZ</span> identifier.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/search" className="px-5 h-11 inline-flex items-center bg-ink text-bg text-sm font-medium rounded-full hover:bg-saffron">
            Search Archive
          </Link>
          <Link href="/archive" className="px-5 h-11 inline-flex items-center border border-rule-strong bg-bg-elevated text-ink text-sm font-medium rounded-full hover:bg-bg-subtle">
            Browse Complete Archive
          </Link>
        </div>
      </div>
    </div>
  );
}
