interface IconProps {
  className?: string;
}

/**
 * Custom Indian editorial iconography designed with unified 1.8px stroke geometry
 * and rounded brass finials so the site avoids a generic uniform icon-pack look.
 */
export function KalashWaterIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M9 5h6M10 5l-1 3h6l-1-3" />
      <path d="M7.5 11.5C6.2 13 6 15.8 7.6 18c1.1 1.5 2.7 2.2 4.4 2.2s3.3-.7 4.4-2.2c1.6-2.2 1.4-5 .1-6.5L15 8H9l-1.5 3.5Z" />
      <path d="M9.2 14.5c1 .8 1.8.8 2.8 0s1.8-.8 2.8 0" />
    </svg>
  );
}

export function RailArchIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M4 20V11c0-4 3.5-7 8-7s8 3 8 7v9" />
      <path d="M8 20v-7a4 4 0 0 1 8 0v7" />
      <line x1="2.5" y1="20" x2="21.5" y2="20" />
      <circle cx="12" cy="7.2" r="1" fill="currentColor" />
    </svg>
  );
}

export function LotusLeafIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 4c2.4 3.1 3.6 6.2 3.6 9.2 0 2.5-1.6 4.8-3.6 6.3-2-1.5-3.6-3.8-3.6-6.3C8.4 10.2 9.6 7.1 12 4Z" />
      <path d="M12 19.5c-3.8-.3-7-2.6-8.4-6.4 2.7-.2 5 .7 6.8 2.4" />
      <path d="M12 19.5c3.8-.3 7-2.6 8.4-6.4-2.7-.2-5 .7-6.8 2.4" />
    </svg>
  );
}

export function StepwellIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 5h18M5 9h14M7.5 13h9M10 17h4" />
      <path d="M4 5l4 15h8l4-15" />
    </svg>
  );
}

export function DiyaLampIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3.5c2 2.4 2.6 4.3 1.4 5.9a1.8 1.8 0 0 1-2.8 0C9.4 7.8 10 5.9 12 3.5Z" />
      <path d="M4 13.5c0 4 3.6 6.5 8 6.5s8-2.5 8-6.5l-4 .9c-2.6.6-5.4.6-8 0l-4-.9Z" />
      <line x1="8" y1="20" x2="16" y2="20" />
    </svg>
  );
}

export function SealScrollIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M7 4h9a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
      <line x1="8.5" y1="8.5" x2="14.5" y2="8.5" />
      <line x1="8.5" y1="12" x2="14.5" y2="12" />
      <circle cx="11.5" cy="16" r="1.8" />
    </svg>
  );
}

export function BrandMedallionMark({ className = 'w-8 h-8' }: IconProps) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="18.5" fill="#FBF4E8" stroke="#B83214" strokeWidth="1.6" />
      <circle cx="20" cy="20" r="14.5" fill="none" stroke="#0F1E3D" strokeWidth="0.9" strokeDasharray="2 2.4" />
      <path d="M12 29V18.5C12 13.8 15.6 10.5 20 8.5C24.4 10.5 28 13.8 28 18.5V29" stroke="#0F1E3D" strokeWidth="1.9" strokeLinecap="round" />
      <line x1="15.5" y1="27" x2="15.5" y2="18.5" stroke="#EA580C" strokeWidth="2.1" strokeLinecap="round" />
      <line x1="20" y1="27" x2="20" y2="15" stroke="#0F1E3D" strokeWidth="2.1" strokeLinecap="round" />
      <line x1="24.5" y1="27" x2="24.5" y2="18.5" stroke="#0A5E5A" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="20" cy="11.6" r="1.3" fill="#F59E0B" />
    </svg>
  );
}

export function CategoryIndianIcon({ slug, className = 'w-5 h-5' }: { slug: string; className?: string }) {
  switch (slug) {
    case 'public-water':
      return <KalashWaterIcon className={className} />;
    case 'rail-transport':
      return <RailArchIcon className={className} />;
    case 'environment':
      return <LotusLeafIcon className={className} />;
    case 'civic-infrastructure':
      return <StepwellIcon className={className} />;
    case 'education-health':
      return <DiyaLampIcon className={className} />;
    default:
      return <SealScrollIcon className={className} />;
  }
}
