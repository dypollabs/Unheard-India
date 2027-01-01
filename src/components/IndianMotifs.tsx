import { useId } from 'react';

interface FriezeProps {
  topColor: string;
  bottomColor: string;
  accentColor?: string;
  variant?: 'arch' | 'stepwell' | 'lotus';
  className?: string;
}

/**
 * Architectural stone-frieze dividers inspired by Rajasthani chhatris,
 * Chand Baori stepwells, and Ajrakh geometric block borders.
 */
export function ArchitecturalFrieze({
  topColor,
  bottomColor,
  accentColor = '#F59E0B',
  variant = 'arch',
  className = '',
}: FriezeProps) {
  const id = useId().replace(/:/g, '');

  if (variant === 'stepwell') {
    return (
      <div
        aria-hidden="true"
        className={`w-full overflow-hidden leading-none select-none ${className}`}
        style={{ backgroundColor: topColor }}
      >
        <svg width="100%" height="36" className="w-full h-[36px] block">
          <defs>
            <pattern id={`baori-${id}`} width="48" height="36" patternUnits="userSpaceOnUse">
              <polygon points="0,36 24,8 48,36" fill={bottomColor} />
              <polygon points="10,36 24,20 38,36" fill={topColor} opacity="0.22" />
              <circle cx="24" cy="14" r="2.2" fill={accentColor} />
            </pattern>
          </defs>
          <rect width="100%" height="36" fill={`url(#baori-${id})`} />
        </svg>
      </div>
    );
  }

  if (variant === 'lotus') {
    return (
      <div
        aria-hidden="true"
        className={`w-full overflow-hidden leading-none select-none ${className}`}
        style={{ backgroundColor: topColor }}
      >
        <svg width="100%" height="32" className="w-full h-[32px] block">
          <defs>
            <pattern id={`lotus-${id}`} width="64" height="32" patternUnits="userSpaceOnUse">
              <path
                d="M0 32 C16 32 16 10 32 10 C48 10 48 32 64 32 Z"
                fill={bottomColor}
              />
              <circle cx="32" cy="17" r="2.6" fill={accentColor} />
              <circle cx="0" cy="8" r="1.6" fill={accentColor} opacity="0.7" />
              <circle cx="64" cy="8" r="1.6" fill={accentColor} opacity="0.7" />
            </pattern>
          </defs>
          <rect width="100%" height="32" fill={`url(#lotus-${id})`} />
        </svg>
      </div>
    );
  }

  // Default: Mehrab scalloped chhatri arches
  return (
    <div
      aria-hidden="true"
      className={`w-full overflow-hidden leading-none select-none ${className}`}
      style={{ backgroundColor: topColor }}
    >
      <svg width="100%" height="42" className="w-full h-[42px] block">
        <defs>
          <pattern id={`mehrab-${id}`} width="72" height="42" patternUnits="userSpaceOnUse">
            <path
              d="M0 42 L0 36 Q18 28 36 8 Q54 28 72 36 L72 42 Z"
              fill={bottomColor}
            />
            <path
              d="M6 37 Q21 29 36 13 Q51 29 66 37"
              fill="none"
              stroke={accentColor}
              strokeWidth="1.2"
              opacity="0.75"
            />
            <circle cx="36" cy="24" r="2.2" fill={accentColor} />
          </pattern>
        </defs>
        <rect width="100%" height="42" fill={`url(#mehrab-${id})`} />
      </svg>
    </div>
  );
}

/**
 * 24-spoke Ashoka-inspired concentric dial. Rotates gently with page scroll
 * via CSS scroll-driven animation (zero endless idle spin).
 */
export function ChakraMandala({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 240"
      aria-hidden="true"
      className={`chakra-scroll-dial pointer-events-none select-none ${className}`}
    >
      <circle cx="120" cy="120" r="114" fill="none" stroke="currentColor" strokeWidth="0.9" strokeDasharray="3 5" opacity="0.55" />
      <circle cx="120" cy="120" r="100" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="120" cy="120" r="92" fill="none" stroke="currentColor" strokeWidth="0.8" />
      <circle cx="120" cy="120" r="22" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="120" cy="120" r="6" fill="currentColor" />
      {Array.from({ length: 24 }).map((_, i) => {
        const angle = (i * 15 * Math.PI) / 180;
        const rimAngle = ((i * 15 + 7.5) * Math.PI) / 180;
        const x1 = 120 + Math.cos(angle) * 22;
        const y1 = 120 + Math.sin(angle) * 22;
        const x2 = 120 + Math.cos(angle) * 92;
        const y2 = 120 + Math.sin(angle) * 92;
        const dx = 120 + Math.cos(rimAngle) * 96;
        const dy = 120 + Math.sin(rimAngle) * 96;
        return (
          <g key={i}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth="1.1" />
            <circle cx={dx} cy={dy} r="1.9" fill="currentColor" />
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Circular radial progress dial replacing flat SaaS progress bars in the
 * Insights / Archive Summary chamber.
 */
export function RadialGaugeRing({
  value,
  max,
  color,
  trackColor = 'rgba(251, 244, 232, 0.14)',
  label,
  size = 86,
}: {
  value: number;
  max: number;
  color: string;
  trackColor?: string;
  label: string;
  size?: number;
}) {
  const stroke = 7;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const ratio = max > 0 ? Math.max(0.06, Math.min(1, value / max)) : 0;
  const dashOffset = circ * (1 - ratio);

  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={trackColor}
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-display text-2xl font-bold text-[#FBF4E8] tabular-nums">
          {value}
        </span>
      </div>
      <span className="text-xs font-medium text-[#D6DCEB] leading-tight max-w-[11ch]">{label}</span>
    </div>
  );
}

/**
 * Bespoke curved branching timeline preview illustrating Unheard India's
 * multi-track investigative chronology inside the Jaipur Kumkum chapter.
 */
export function BranchingTimelineArt() {
  return (
    <svg
      viewBox="0 0 460 270"
      role="img"
      aria-label="Illustration of a main chronology branching into parallel laboratory and court inquiry tracks"
      className="w-full h-auto block"
    >
      {/* Subtle archival latitude rings */}
      <circle cx="230" cy="135" r="118" fill="none" stroke="#FCD34D" strokeOpacity="0.14" strokeWidth="1" strokeDasharray="4 6" />
      <circle cx="230" cy="135" r="76" fill="none" stroke="#FCD34D" strokeOpacity="0.18" strokeWidth="1" />

      {/* Main trunk */}
      <path
        d="M 48 228 C 120 228 150 184 215 164 C 280 144 335 120 412 52"
        fill="none"
        stroke="#FBF4E8"
        strokeWidth="4"
        strokeLinecap="round"
        className="branch-draw"
      />
      {/* Parallel laboratory inquiry branch */}
      <path
        d="M 155 190 C 175 110 235 66 320 64"
        fill="none"
        stroke="#FCD34D"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="6 4"
        className="branch-draw-delayed"
      />
      {/* Parallel civic petition branch rejoining main trunk */}
      <path
        d="M 215 164 C 260 218 338 206 374 102"
        fill="none"
        stroke="#5EEAD4"
        strokeWidth="3"
        strokeLinecap="round"
        className="branch-draw-delayed"
      />

      {/* Event nodes */}
      {[
        { cx: 48, cy: 228, fill: '#FCD34D', r: 9, label: 'Origin' },
        { cx: 155, cy: 190, fill: '#FBF4E8', r: 8, label: 'Split' },
        { cx: 215, cy: 164, fill: '#5EEAD4', r: 8, label: 'Filing' },
        { cx: 320, cy: 64, fill: '#FCD34D', r: 9, label: 'Lab Audit' },
        { cx: 374, cy: 102, fill: '#5EEAD4', r: 7, label: 'Rejoin' },
        { cx: 412, cy: 52, fill: '#FBF4E8', r: 10, label: 'Current' },
      ].map((n) => (
        <g key={n.label}>
          <circle cx={n.cx} cy={n.cy} r={n.r + 5} fill={n.fill} fillOpacity="0.18" />
          <circle cx={n.cx} cy={n.cy} r={n.r} fill={n.fill} stroke="#6B172B" strokeWidth="2.5" />
          <text
            x={n.cx}
            y={n.cy + (n.cy > 170 ? 25 : -17)}
            textAnchor={n.cx < 70 ? 'start' : n.cx > 395 ? 'end' : 'middle'}
            fill="#F9D5DE"
            fontSize="11"
            fontWeight="600"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            {n.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
