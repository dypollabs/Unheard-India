import type { Metadata } from 'next';
import Link from 'next/link';
import { getCurrentAdmin } from '@/server/auth';

export const metadata: Metadata = {
  title: 'Control Panel',
  robots: { index: false, follow: false },
};

const ADMIN_NAV = [
  { href: '/rstmc/dashboard', label: 'Dashboard' },
  { href: '/rstmc/cases', label: 'Cases' },
  { href: '/rstmc/timeline', label: 'Timeline' },
  { href: '/rstmc/people', label: 'People' },
  { href: '/rstmc/locations', label: 'Locations' },
  { href: '/rstmc/documents', label: 'Documents' },
  { href: '/rstmc/sources', label: 'Sources' },
  { href: '/rstmc/submissions', label: 'Submissions' },
  { href: '/rstmc/media', label: 'Media Rights' },
  { href: '/rstmc/insights', label: 'Heatmap Formula' },
  { href: '/rstmc/exports', label: 'Exports' },
  { href: '/rstmc/users', label: 'Users & Roles' },
  { href: '/rstmc/security', label: 'Security & MFA' },
  { href: '/rstmc/mcp', label: 'Master MCP' },
  { href: '/rstmc/audit', label: 'Audit Trail' },
  { href: '/rstmc/settings', label: 'Settings' },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getCurrentAdmin();

  if (!admin || !admin.mfaVerified) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-14 sm:py-20">
        {children}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-3 bg-bg-elevated border border-rule rounded-2xl p-4 space-y-4">
          <div className="border-b border-rule pb-3">
            <div className="font-mono text-xs text-saffron">/rstmc · Signed in</div>
            <div className="font-medium text-ink text-sm">{admin.displayName}</div>
            <div className="text-xs text-ink-muted">{admin.roles.join(', ')}</div>
          </div>
          <nav aria-label="Control panel" className="grid grid-cols-2 lg:grid-cols-1 gap-1">
            {ADMIN_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="px-3 py-2 text-sm text-ink-secondary hover:text-ink hover:bg-bg-subtle rounded-full min-h-[40px] flex items-center"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <form action="/api/auth/logout" method="post" className="pt-2 border-t border-rule">
            <button type="submit" className="w-full h-10 text-xs font-medium border border-rule-strong rounded-full text-ink hover:bg-bg-subtle">
              Sign out
            </button>
          </form>
        </aside>
        <div className="lg:col-span-9 min-w-0">{children}</div>
      </div>
    </div>
  );
}
