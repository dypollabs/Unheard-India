import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentAdmin } from '@/server/auth';
import { getDb, isDatabaseConfigured, schema } from '@/db';
import { count } from 'drizzle-orm';

export default async function AdminDashboardPage() {
  const admin = await getCurrentAdmin();
  if (!admin || !admin.mfaVerified) {
    redirect('/rstmc');
  }

  const db = getDb();
  let caseCount = 0;
  let pendingSubmissions = 0;
  let pendingApprovals = 0;
  let auditCount = 0;

  if (db) {
    const [cRes, sRes, aRes, logRes] = await Promise.all([
      db.select({ n: count() }).from(schema.cases),
      db.select({ n: count() }).from(schema.publicSubmissions),
      db.select({ n: count() }).from(schema.mcpApprovals),
      db.select({ n: count() }).from(schema.auditEvents),
    ]);
    caseCount = cRes[0]?.n ?? 0;
    pendingSubmissions = sRes[0]?.n ?? 0;
    pendingApprovals = aRes[0]?.n ?? 0;
    auditCount = logRes[0]?.n ?? 0;
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-rule pb-5 space-y-1">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">Operational Dashboard</h1>
        <p className="text-sm text-ink-secondary">
          Live operational summary and integration readiness for Unheard India.
        </p>
      </div>

      <dl className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Database cases', value: caseCount, href: '/rstmc/cases' },
          { label: 'Submissions queue', value: pendingSubmissions, href: '/rstmc/submissions' },
          { label: 'MCP approvals', value: pendingApprovals, href: '/rstmc/mcp' },
          { label: 'Audit events', value: auditCount, href: '/rstmc/audit' },
        ].map((stat) => (
          <Link key={stat.label} href={stat.href} className="bg-bg-elevated border border-rule rounded-2xl p-5 hover:border-saffron transition-colors">
            <dt className="text-xs text-ink-muted">{stat.label}</dt>
            <dd className="font-display text-3xl font-semibold text-ink tabular-nums mt-1">{stat.value}</dd>
          </Link>
        ))}
      </dl>

      <section className="bg-bg-elevated border border-rule rounded-2xl p-6 space-y-3">
        <h2 className="font-display text-2xl font-semibold text-ink">Integration Health</h2>
        <ul className="divide-y divide-rule text-sm">
          <li className="py-2.5 flex justify-between gap-2">
            <span>Neon PostgreSQL</span>
            <span className="font-mono text-xs">{isDatabaseConfigured() ? 'Connected' : 'Awaiting DATABASE_URL'}</span>
          </li>
          <li className="py-2.5 flex justify-between gap-2">
            <span>Private Object Storage</span>
            <span className="font-mono text-xs">{process.env.STORAGE_BUCKET ? 'Configured' : 'Link-only mode (awaiting credentials)'}</span>
          </li>
          <li className="py-2.5 flex justify-between gap-2">
            <span>Malware Scanner</span>
            <span className="font-mono text-xs">{process.env.MALWARE_SCAN_PROVIDER ? 'Configured' : 'Awaiting credentials'}</span>
          </li>
          <li className="py-2.5 flex justify-between gap-2">
            <span>Master MCP Endpoint</span>
            <span className="font-mono text-xs">/mcp (Streamable HTTP + OAuth 2.1 + API Key)</span>
          </li>
        </ul>
      </section>
    </div>
  );
}
