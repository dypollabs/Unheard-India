export function DemoBanner({ text }: { text: string }) {
  return (
    <div
      role="status"
      className="w-full bg-[var(--band-marigold)] border-b border-rule-strong/60 text-ink text-xs sm:text-sm"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-2.5 flex items-center justify-between gap-3">
        <p className="leading-snug flex flex-wrap items-center gap-2.5 text-ink">
          <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#0F1E3D] text-[#FBBF24] shrink-0">
            DEMO
          </span>
          <span>{text}</span>
        </p>
      </div>
    </div>
  );
}
