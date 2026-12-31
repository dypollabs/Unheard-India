/**
 * Restrained Indian-inspired line illustrations for category cards.
 * Inline SVG: no extra requests, scales cleanly, inherits the accent colour.
 */
const paths: Record<string, React.ReactNode> = {
  shield: (
    <>
      <path d="M24 6 38 12v12c0 10-8 16-14 18-6-2-14-8-14-18V12Z" />
      <path d="M24 18v14M18 25h12" />
    </>
  ),
  lantern: (
    <>
      <path d="M24 6v6M16 12h16l3 8-3 14H13l-3-14Z" />
      <path d="M24 18c3 3 3 7 0 10-3-3-3-7 0-10Z" />
    </>
  ),
  field: (
    <>
      <path d="M6 34h36M9 34l6-16h18l6 16" />
      <path d="M15 18v-5M24 18v-5M33 18v-5" />
      <path d="M6 40c6-3 12-3 18 0s12 3 18 0" />
    </>
  ),
  river: (
    <>
      <path d="M4 16c6-4 12 4 18 0s12 4 18 0" />
      <path d="M4 26c6-4 12 4 18 0s12 4 18 0" />
      <path d="M4 36c6-4 12 4 18 0s12 4 18 0" />
    </>
  ),
  ledger: (
    <>
      <path d="M10 8h24a4 4 0 0 1 4 4v28H14a4 4 0 0 1-4-4Z" />
      <path d="M14 8v32M20 18h12M20 25h12M20 32h8" />
    </>
  ),
  archive: (
    <>
      <rect x="8" y="10" width="32" height="10" rx="2" />
      <rect x="8" y="24" width="32" height="10" rx="2" />
      <path d="M18 15h12M18 29h12" />
    </>
  ),
  loom: (
    <>
      <path d="M8 12h32M8 36h32M14 12v24M24 12v24M34 12v24" />
      <path d="M8 24h32" />
    </>
  ),
  bridge: (
    <>
      <path d="M4 30c8-12 32-12 40 0" />
      <path d="M4 30h40M12 30v8M24 24v14M36 30v8" />
    </>
  ),
  eye: (
    <>
      <path d="M4 24s8-11 20-11 20 11 20 11-8 11-20 11S4 24 4 24Z" />
      <circle cx="24" cy="24" r="5" />
    </>
  ),
  microscope: (
    <>
      <path d="M18 8h8v14h-8Z" />
      <path d="M14 34h20M22 22c8 0 12 5 12 12" />
      <path d="M10 40h28" />
    </>
  ),
  chakra: (
    <>
      <circle cx="24" cy="24" r="16" />
      <circle cx="24" cy="24" r="5" />
      <path d="M24 8v32M8 24h32M13 13l22 22M35 13 13 35" />
    </>
  ),
};

export function CategoryArt({ illustration, accent }: { illustration: string; accent?: string }) {
  const colour = accent ? `var(--${accent})` : "var(--saffron)";
  return (
    <span className="category-art" aria-hidden="true" style={{ color: colour }}>
      <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
        {paths[illustration] ?? paths.chakra}
      </svg>
    </span>
  );
}
