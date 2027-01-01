export function DemoBanner({ text }: { text: string }) {
  return (
    <div
      role="status"
      className="w-full border-b border-saffron-border/40 bg-saffron-soft text-ink text-xs sm:text-sm"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-2.5 flex items-center justify-between gap-3">
        <p className="leading-snug text-ink flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-saffron-vivid text-white tracking-wide shrink-0">
            DEMO
          </span>
          <span>{text}</span>
        </p>
      </div>
    </div>
  );
}
