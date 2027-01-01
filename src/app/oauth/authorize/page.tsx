import type { Metadata } from 'next';
import Link from 'next/link';
import { getCurrentAdmin } from '@/server/auth';
import { isDatabaseConfigured } from '@/db';

export const metadata: Metadata = {
  title: 'OAuth Authorization Consent',
  robots: { index: false, follow: false },
};

export default async function OAuthAuthorizePage({
  searchParams,
}: {
  searchParams: Promise<{ client_id?: string; redirect_uri?: string; scope?: string; state?: string }>;
}) {
  const [admin, sp] = await Promise.all([getCurrentAdmin(), searchParams]);

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <div className="bg-bg-elevated border border-rule rounded-2xl p-6 sm:p-8 space-y-5">
        <h1 className="font-display text-3xl font-semibold text-ink">Master MCP Authorization</h1>
        {!isDatabaseConfigured() ? (
          <div className="p-4 border border-saffron-border bg-saffron-soft rounded-2xl text-sm text-ink space-y-2">
            <p className="font-medium">Database configuration required</p>
            <p className="text-xs text-ink-secondary">
              OAuth 2.1 authorization codes require Neon PostgreSQL (<code className="font-mono">DATABASE_URL</code>) and registered clients in <code className="font-mono">oauth_clients</code>.
            </p>
          </div>
        ) : !admin || !admin.mfaVerified ? (
          <div className="space-y-4">
            <p className="text-sm text-ink-secondary">
              Sign in with your administrator account and authenticator code before reviewing this client connection request.
            </p>
            <Link href="/rstmc" className="inline-flex items-center px-5 h-11 bg-ink text-bg text-sm font-medium rounded-full hover:bg-saffron">
              Sign in at /rstmc
            </Link>
          </div>
        ) : (
          <div className="space-y-4 text-sm">
            <p className="text-ink-secondary">
              Signed in as <strong className="text-ink">{admin.displayName}</strong>. Review requested client parameters before authorizing:
            </p>
            <dl className="bg-bg-subtle border border-rule rounded-2xl p-4 space-y-2 text-xs font-mono">
              <div><dt className="text-ink-muted">Client ID</dt><dd className="text-ink break-all">{sp.client_id ?? 'Missing'}</dd></div>
              <div><dt className="text-ink-muted">Redirect URI</dt><dd className="text-ink break-all">{sp.redirect_uri ?? 'Missing'}</dd></div>
              <div><dt className="text-ink-muted">Requested Scopes</dt><dd className="text-ink break-all">{sp.scope ?? 'archive:read'}</dd></div>
            </dl>
            <p className="text-xs text-ink-muted">
              Register and audit approved redirect URIs in <Link href="/rstmc/mcp" className="text-saffron underline">/rstmc/mcp</Link> before completing external client handshakes.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
