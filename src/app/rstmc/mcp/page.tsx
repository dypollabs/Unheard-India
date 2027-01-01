import { redirect } from 'next/navigation';
import { getCurrentAdmin } from '@/server/auth';
import {
  MCP_COMPATIBILITY_MATRIX,
  MCP_TOOL_CATALOGUE,
  PROHIBITED_CAPABILITIES,
} from '@/server/mcp/policy';

export default async function AdminMcpPage() {
  const admin = await getCurrentAdmin();
  if (!admin || !admin.mfaVerified) {
    redirect('/rstmc');
  }

  const endpoint = `${(process.env.NEXT_PUBLIC_APP_URL ?? 'https://your-domain.example').replace(/\/+$/, '')}/mcp`;

  return (
    <div className="space-y-8">
      <div className="border-b border-rule pb-5 space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">Master MCP Connections &amp; Governance</h1>
        <p className="text-sm text-ink-secondary">
          Manage standards-based AI agent connections via OAuth 2.1 (PKCE S256) or scoped, SHA-256-hashed API keys. Tier 3 mutations always wait for human approval.
        </p>
      </div>

      <section className="bg-bg-elevated border border-rule rounded-2xl p-6 space-y-3">
        <h2 className="font-display text-2xl font-semibold text-ink">Canonical Endpoint</h2>
        <div className="p-3 bg-bg-subtle border border-rule-strong rounded-2xl font-mono text-sm text-ink break-all">
          {endpoint}
        </div>
        <div className="text-xs text-ink-muted space-y-1">
          <div>Protected Resource Metadata: <code className="font-mono">/.well-known/oauth-protected-resource</code></div>
          <div>Authorization Server Metadata: <code className="font-mono">/.well-known/oauth-authorization-server</code></div>
          <div>API-key header option: <code className="font-mono">x-mcp-api-key: ui_mcp_...</code> or <code className="font-mono">Authorization: Bearer ui_mcp_...</code></div>
        </div>
      </section>

      <section className="bg-bg-elevated border border-rule rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-2xl font-semibold text-ink">Registered Tool Catalogue &amp; Risk Tiers</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-bg-subtle text-xs text-ink-secondary">
              <tr>
                <th scope="col" className="p-3">Tool</th>
                <th scope="col" className="p-3">Tier</th>
                <th scope="col" className="p-3">Required scope</th>
                <th scope="col" className="p-3">Approval</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {MCP_TOOL_CATALOGUE.map((tool) => (
                <tr key={tool.name}>
                  <td className="p-3">
                    <div className="font-mono text-xs font-medium text-ink">{tool.name}</div>
                    <div className="text-xs text-ink-muted">{tool.description}</div>
                  </td>
                  <td className="p-3 font-mono text-xs">Tier {tool.riskTier}</td>
                  <td className="p-3 font-mono text-xs text-chakra-indigo">{tool.requiredScope}</td>
                  <td className="p-3 text-xs">{tool.requiresApproval ? 'Mandatory human approval' : 'Policy-gated'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-bg-elevated border border-rule rounded-2xl p-6 space-y-3">
        <h2 className="font-display text-2xl font-semibold text-ink">Client Compatibility Matrix</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-bg-subtle text-ink-secondary">
              <tr>
                <th scope="col" className="p-3">Client</th>
                <th scope="col" className="p-3">Auth mode</th>
                <th scope="col" className="p-3">Discovery</th>
                <th scope="col" className="p-3">Limitations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {MCP_COMPATIBILITY_MATRIX.map((row) => (
                <tr key={row.client}>
                  <td className="p-3 font-medium text-ink">{row.client}</td>
                  <td className="p-3 text-ink-secondary">{row.authMode}</td>
                  <td className="p-3 text-ink-secondary">{row.discoveryTested}</td>
                  <td className="p-3 text-ink-muted">{row.limitations}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-status-unresolved-soft border border-status-unresolved/30 rounded-2xl p-5 space-y-2">
        <h2 className="font-sans text-sm font-semibold text-status-unresolved">Prohibited MCP Capabilities (Tier 4 Blocked)</h2>
        <ul className="list-disc list-inside text-xs text-ink-secondary space-y-1">
          {PROHIBITED_CAPABILITIES.map((cap) => (
            <li key={cap}>{cap}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
