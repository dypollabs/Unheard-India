'use client';

import Link from 'next/link';

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-20">
      <div className="max-w-xl space-y-4">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">
          Unable to load this view right now.
        </h1>
        <p className="text-sm text-ink-secondary">
          No internal error details are displayed to public visitors. Try reloading or return to the archive.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="px-5 h-11 bg-ink text-bg text-sm font-medium rounded-full hover:bg-saffron"
          >
            Try again
          </button>
          <Link href="/" className="px-5 h-11 inline-flex items-center border border-rule-strong rounded-full text-sm text-ink hover:bg-bg-subtle">
            Return home
          </Link>
        </div>
      </div>
    </div>
  );
}
