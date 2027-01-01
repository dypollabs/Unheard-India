export default function Loading() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-24 flex items-center justify-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="font-display text-2xl text-ink">Unheard India</span>
        <span className="text-xs font-mono text-ink-muted">Loading archive record...</span>
      </div>
    </div>
  );
}
