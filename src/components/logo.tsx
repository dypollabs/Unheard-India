/**
 * Logo mark.
 *
 * The supplied Unheard India logo has three slightly tilted lines. Until the
 * official asset is placed at `public/assets/logo.svg` this component draws a
 * neutral, obviously-placeholder mark with the same three-line structure, and
 * the loading indicator animates those three lines into view sequentially.
 * Replace the paths here (and the asset) — do not redraw the real logo by eye.
 */
export function LogoMark({ className = "brand-mark", animate = false }: { className?: string; animate?: boolean }) {
  return (
    <svg
      className={animate ? "logo-anim" : className}
      viewBox="0 0 48 48"
      role="img"
      aria-label="Unheard India"
      fill="none"
      stroke="currentColor"
      strokeWidth={3.4}
      strokeLinecap="round"
    >
      <rect x="0.5" y="0.5" width="47" height="47" rx="8" stroke="none" fill="none" />
      <line data-line="1" x1="11" y1="16" x2="37" y2="13" />
      <line data-line="2" x1="10" y1="24" x2="34" y2="22.5" />
      <line data-line="3" x1="12" y1="32" x2="35" y2="34" />
    </svg>
  );
}

export function LoadingScreen({ label = "Loading" }: { label?: string }) {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <LogoMark animate />
      <span className="loading-label">{label}</span>
    </div>
  );
}
