'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';

export function AdminLoginForm({ dbConfigured }: { dbConfigured: boolean }) {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, totpCode: totpCode || undefined }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; mfaEnrollmentRequired?: boolean };
      if (!res.ok || !json.ok) {
        setError(json.error ?? 'Sign-in failed.');
        return;
      }
      if (json.mfaEnrollmentRequired) {
        router.push('/rstmc/security?enrol=1');
      } else {
        router.push('/rstmc/dashboard');
      }
      router.refresh();
    } catch {
      setError('Network error during authentication.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto bg-bg-elevated border border-rule rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-chakra-soft text-chakra-indigo flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Control Panel Sign-In</h1>
          <p className="text-xs font-mono text-ink-muted">/rstmc · Restricted Editorial Access</p>
        </div>
      </div>

      {!dbConfigured ? (
        <div role="note" className="p-4 border border-saffron-border bg-saffron-soft rounded-2xl text-xs text-ink space-y-1.5 leading-relaxed">
          <div className="font-semibold text-saffron">Awaiting Neon PostgreSQL configuration</div>
          <p>
            No default password or bypass URL exists. Set <code className="font-mono">DATABASE_URL</code>, <code className="font-mono">DATABASE_URL_DIRECT</code>, <code className="font-mono">APP_SECRET</code>, and run <code className="font-mono">npm run db:migrate</code> followed by <code className="font-mono">npm run db:bootstrap-owner</code>.
          </p>
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="admin-user" className="block text-sm font-medium text-ink mb-1">Admin ID / username</label>
          <input
            id="admin-user"
            type="text"
            autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full h-11 px-3 text-base sm:text-sm bg-bg border border-rule-strong rounded-2xl text-ink"
          />
        </div>

        <div>
          <label htmlFor="admin-pass" className="block text-sm font-medium text-ink mb-1">Password</label>
          <input
            id="admin-pass"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-11 px-3 text-base sm:text-sm bg-bg border border-rule-strong rounded-2xl text-ink"
          />
        </div>

        <div>
          <label htmlFor="admin-totp" className="block text-sm font-medium text-ink mb-1">
            Authenticator code (TOTP)
          </label>
          <input
            id="admin-totp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="6-digit code (required once enrolled)"
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value)}
            className="w-full h-11 px-3 text-base sm:text-sm bg-bg border border-rule-strong rounded-2xl font-mono text-ink"
          />
        </div>

        {error ? (
          <div role="alert" className="p-3 text-xs border border-status-unresolved/40 bg-status-unresolved-soft text-status-unresolved rounded-2xl">
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-12 rounded-full bg-ink text-bg text-sm font-medium hover:bg-saffron disabled:opacity-60 transition-colors"
        >
          {loading ? 'Verifying...' : 'Sign in to /rstmc'}
        </button>
      </form>

      <p className="text-[11px] text-ink-muted leading-relaxed border-t border-rule pt-4">
        Passwords are verified with Argon2id. Sessions use HttpOnly, SameSite=Lax cookies and server-side CSRF origin validation. All authentication attempts are logged to the append-only audit trail.
      </p>
    </div>
  );
}
