export function DemoBanner({ text }: { text: string }) {
  return (
    <div
      role="status"
      className="w-full border-b border-saffron-border/60 bg-saffron-soft text-ink text-xs sm:text-sm"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-2 flex items-center justify-between gap-3">
        <p className="leading-snug text-ink">
          <span className="font-mono font-medium text-saffron mr-2">DEMO FIXTURES</span>
          {text}
        </p>
      </div>
    </div>
  );
}
