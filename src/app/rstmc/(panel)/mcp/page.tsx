import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/admin/session";
import { getMcpOverview } from "@/lib/admin/queries";
import { MCP_SCOPES, canDelegateScope, type McpScope } from "@/lib/admin/rbac";
import { config } from "@/lib/env";
import {
  createApiKeyAction,
  createClientAction,
  emergencyRevokeAllAction,
  registerRedirectAction,
  revokeApiKeyAction,
  revokeOAuthClientAction,
  toggleClientAction,
} from "@/app/rstmc/actions/mcp";
import { ActionForm } from "@/components/admin/action-form";
import { activeTokenCounts } from "@/lib/mcp/oauth";

export const metadata: Metadata = { title: "Master MCP", robots: { index: false, follow: false } };

const SCOPE_DETAIL: Record<McpScope, string> = {
  "archive:read": "Search and read published records, sources, documents and statistics.",
  "draft:write": "Create drafts, add timeline events and sources, file corrections for review.",
  "submissions:read": "Read the private review queue.",
  "submissions:review": "Record review decisions (no MCP tool exposed yet).",
  "export:generate": "Generate case PDF exports.",
  "admin:read": "Read audit and operational summaries.",
  "integrations:manage": "Manage MCP clients and credentials.",
};

const PROVIDERS = [
  {
    key: "chatgpt",
    name: "ChatGPT (connectors / developer mode)",
    guidance:
      "ChatGPT connectors require a reachable HTTPS MCP endpoint and OAuth or a supported header-based credential, depending on the plan and rollout. Add the endpoint in Settings → Connectors. Availability and supported auth change frequently: verify in your account before relying on it.",
  },
  {
    key: "claude",
    name: "Claude (custom connector)",
    guidance:
      "Claude supports remote MCP servers over Streamable HTTP with OAuth discovery for eligible plans. Add the endpoint URL as a custom connector, then complete the consent screen signed in as an administrator. API keys can be used only where the client allows custom headers.",
  },
  {
    key: "grok",
    name: "Grok / xAI",
    guidance:
      "Remote MCP support and authentication options vary by product and plan. If header-based credentials are supported, use a dedicated API key scoped to archive:read and review what data leaves the archive.",
  },
  {
    key: "generic",
    name: "Generic MCP client",
    guidance:
      "Use the endpoint with a Bearer credential. Clients that implement the MCP authorisation spec can discover our metadata automatically; others accept a static API key header.",
  },
] as const;

function ScopePicker({ allowed, prefix }: { allowed: McpScope[]; prefix: string }) {
  return (
    <fieldset className="field" style={{ border: "1px solid var(--line)", borderRadius: 10, padding: "0.6rem 0.8rem" }}>
      <legend className="small" style={{ fontWeight: 600 }}>Scopes</legend>
      {allowed.map((scope) => (
        <label className="checkbox" key={scope} style={{ alignItems: "flex-start" }}>
          <input type="checkbox" name="scopes" value={scope} defaultChecked={scope === "archive:read"} />
          <span>
            <span className="mono">{scope}</span>
            <span className="small muted" style={{ display: "block" }}>{SCOPE_DETAIL[scope]}</span>
          </span>
        </label>
      ))}
      <p className="small muted" style={{ margin: "0.4rem 0 0" }}>
        Only scopes your role can exercise are listed. {prefix}
      </p>
    </fieldset>
  );
}

export default async function McpPage() {
  const session = await requirePermission("integrations.read");
  const canManage = canDelegateScope(session.role, "integrations:manage") || session.role === "owner";
  const overview = await getMcpOverview();
  const tokenCounts = await activeTokenCounts();
  const delegable = (Object.keys(MCP_SCOPES) as McpScope[]).filter((scope) => canDelegateScope(session.role, scope));
  const endpoint = `${config.siteUrl}/mcp`;

  return (
    <>
      <div className="admin-topbar">
        <div>
          <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>Integrations</p>
          <h1 style={{ fontSize: "var(--text-xl)" }}>Master MCP / AI connections</h1>
        </div>
        <span className="badge badge-plain" data-kind={config.mcpWriteDisabled ? "unresolved" : "concluded"}>
          {config.mcpWriteDisabled ? "writes disabled by operator" : "writes enabled"}
        </span>
      </div>

      <div className="notice" data-tone="warning">
        <strong>Data leaves this service when you connect an AI client.</strong> Anything a client reads is sent to that
        provider and processed under that provider&rsquo;s policies. Grant the narrowest scope that does the job, prefer
        archive:read for research, and never paste credentials into an untrusted third-party interface.
      </div>

      <div className="admin-card">
        <h2>Endpoint</h2>
        <p className="mono" style={{ wordBreak: "break-all", margin: "0.2rem 0" }}>{endpoint}</p>
        <dl className="kv">
          <dt>Transport</dt>
          <dd>Streamable HTTP (JSON-RPC over POST; no server-initiated stream)</dd>
          <dt>Protocol</dt>
          <dd>MCP 2025-06-18, with 2025-03-26 and 2024-11-05 accepted at initialize</dd>
          <dt>Authentication</dt>
          <dd>Authorization: Bearer &lt;API key | OAuth access token&gt;</dd>
          <dt>Discovery</dt>
          <dd className="mono small">/.well-known/oauth-protected-resource · /.well-known/oauth-authorization-server</dd>
          <dt>Documentation</dt>
          <dd><Link href="/docs/mcp">/docs/mcp</Link> (rendered from the repository&rsquo;s docs folder after build)</dd>
        </dl>
        <p className="small muted">
          Writes can be disabled platform-wide with <span className="mono">MCP_WRITE_DISABLED=true</span>; read tools keep
          working. Every tool call is recorded in MCP activity and the audit log.
        </p>
      </div>

      {canManage ? (
        <div className="admin-card">
          <h2>Register a client</h2>
          <ActionForm action={createClientAction} submitLabel="Register client">
            <div className="admin-grid">
              <div className="field">
                <label htmlFor="client-name">Client name</label>
                <input id="client-name" name="name" type="text" required minLength={3} maxLength={120} placeholder="Research assistant" />
              </div>
              <div className="field">
                <label htmlFor="client-provider">Provider</label>
                <select id="client-provider" name="provider" defaultValue="generic">
                  <option value="chatgpt">ChatGPT</option>
                  <option value="claude">Claude</option>
                  <option value="grok">Grok</option>
                  <option value="generic">Generic MCP client</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="client-auth">Primary authentication</label>
                <select id="client-auth" name="authType" defaultValue="api_key">
                  <option value="api_key">API key</option>
                  <option value="oauth">OAuth 2.1 (PKCE)</option>
                </select>
              </div>
            </div>
            <ScopePicker allowed={delegable} prefix="A credential can never exceed your own permissions." />
          </ActionForm>
        </div>
      ) : (
        <div className="notice" data-tone="neutral">
          You have read-only access to integration settings. Registering clients, issuing keys and revoking access
          require the owner role.
        </div>
      )}

      <div className="admin-card">
        <h2>Clients ({overview.clients.length})</h2>
        {overview.clients.map((client) => {
          const keys = overview.keys.filter((key) => key.client_id === client.id);
          return (
            <div key={client.id} style={{ borderTop: "1px solid var(--line)", paddingTop: "0.8rem", marginTop: "0.8rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
                <div>
                  <strong>{client.name}</strong> <span className="mono small muted">{client.slug}</span>
                  <div className="small muted">
                    {client.provider} · {client.auth_type === "oauth" ? "OAuth" : "API key"} · scopes:{" "}
                    {client.scopes.join(", ") || "none"} · last used{" "}
                    {client.last_used_at ? new Date(client.last_used_at).toISOString().slice(0, 16).replace("T", " ") : "never"}
                  </div>
                </div>
                <span className="badge badge-plain" data-kind={client.status === "active" ? "concluded" : "unresolved"}>
                  {client.status}
                </span>
              </div>

              <div className="table-scroll" style={{ marginTop: "0.5rem" }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Key label</th>
                      <th scope="col">Prefix</th>
                      <th scope="col">Scopes</th>
                      <th scope="col">Created</th>
                      <th scope="col">Expires</th>
                      <th scope="col">Last used</th>
                      <th scope="col">State</th>
                      <th scope="col">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {keys.map((key) => (
                      <tr key={key.id}>
                        <td>{key.label}</td>
                        <td className="mono small">{key.key_prefix}…</td>
                        <td className="small">{key.scopes.join(", ")}</td>
                        <td className="mono small">{new Date(key.created_at).toISOString().slice(0, 10)}</td>
                        <td className="mono small">{key.expires_at ? new Date(key.expires_at).toISOString().slice(0, 10) : "never"}</td>
                        <td className="mono small">{key.last_used_at ? new Date(key.last_used_at).toISOString().slice(0, 16).replace("T", " ") : "never"}</td>
                        <td>
                          <span className="badge badge-plain" data-kind={key.revoked_at ? "unresolved" : "concluded"}>
                            {key.revoked_at ? "revoked" : "active"}
                          </span>
                        </td>
                        <td>
                          {key.revoked_at ? (
                            <span className="small muted">—</span>
                          ) : canManage ? (
                            <ActionForm action={revokeApiKeyAction} submitLabel="Revoke" confirmText="Revoke this API key immediately?">
                              <input type="hidden" name="keyId" value={key.id} />
                            </ActionForm>
                          ) : (
                            <span className="small muted">owner only</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!keys.length ? <p className="small muted">No API keys for this client yet.</p> : null}

              {canManage && client.status === "active" ? (
                <details style={{ marginTop: "0.5rem" }}>
                  <summary style={{ cursor: "pointer", fontWeight: 600 }}>Issue an API key</summary>
                  <ActionForm action={createApiKeyAction} submitLabel="Create key (shown once)">
                    <input type="hidden" name="clientId" value={client.id} />
                    <div className="admin-grid">
                      <div className="field">
                        <label htmlFor={`label-${client.id}`}>Label</label>
                        <input id={`label-${client.id}`} name="label" type="text" maxLength={80} placeholder="laptop-agent" />
                      </div>
                      <div className="field">
                        <label htmlFor={`expiry-${client.id}`}>Expires in days (0 = never)</label>
                        <input id={`expiry-${client.id}`} name="expiresInDays" type="number" min={0} max={365} defaultValue={90} />
                      </div>
                    </div>
                    <ScopePicker
                      allowed={client.scopes.filter((scope): scope is McpScope => Object.prototype.hasOwnProperty.call(MCP_SCOPES, scope))}
                      prefix="The key inherits at most the client's scopes and your own permissions."
                    />
                  </ActionForm>
                </details>
              ) : null}

              {canManage ? (
                <ActionForm
                  action={toggleClientAction}
                  submitLabel={client.status === "active" ? "Disable client" : "Re-enable client"}
                  confirmText={client.status === "active" ? "Disable this client and revoke its OAuth sessions?" : undefined}
                >
                  <input type="hidden" name="clientId" value={client.id} />
                  <input type="hidden" name="enable" value={client.status === "active" ? "false" : "true"} />
                </ActionForm>
              ) : null}
            </div>
          );
        })}
        {!overview.clients.length ? <div className="empty-state">No MCP clients registered.</div> : null}
      </div>

      {canManage ? (
        <div className="admin-card">
          <h2>Register an OAuth 2.1 client</h2>
          <p className="small muted">
            Clients that support dynamic registration can register themselves at{" "}
            <span className="mono">/api/oauth/register</span>. Use this form to pre-register a fixed set of redirect URIs.
            Authorisation always requires a signed-in administrator to approve a consent screen.
          </p>
          <ActionForm action={registerRedirectAction} submitLabel="Register OAuth client">
            <div className="field">
              <label htmlFor="oauth-name">Client name</label>
              <input id="oauth-name" name="clientName" type="text" required minLength={3} maxLength={120} />
            </div>
            <div className="field">
              <label htmlFor="oauth-uris">Redirect URIs (one per line, https only except loopback)</label>
              <textarea id="oauth-uris" name="redirectUris" rows={2} required placeholder="https://app.example.com/callback" />
            </div>
            <ScopePicker allowed={delegable} prefix="Requested scopes are intersected with the approving administrator's role." />
          </ActionForm>
        </div>
      ) : null}

      <div className="admin-card">
        <h2>OAuth clients ({overview.oauthClients.length})</h2>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Client ID</th>
                <th scope="col">Redirect URIs</th>
                <th scope="col">Scopes</th>
                <th scope="col">Active tokens</th>
                <th scope="col">State</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {overview.oauthClients.map((client) => (
                <tr key={client.client_id}>
                  <td>{client.client_name}</td>
                  <td className="mono small" style={{ maxWidth: 160, wordBreak: "break-all" }}>{client.client_id}</td>
                  <td className="small" style={{ maxWidth: 220, wordBreak: "break-all" }}>{client.redirect_uris.join(", ")}</td>
                  <td className="small">{client.scopes.join(", ")}</td>
                  <td className="mono">{tokenCounts.get(client.client_id) ?? 0}</td>
                  <td>
                    <span className="badge badge-plain" data-kind={client.revoked_at ? "unresolved" : "concluded"}>
                      {client.revoked_at ? "revoked" : "active"}
                    </span>
                  </td>
                  <td>
                    {client.revoked_at || !canManage ? (
                      <span className="small muted">—</span>
                    ) : (
                      <ActionForm action={revokeOAuthClientAction} submitLabel="Revoke" confirmText="Revoke this client and invalidate its tokens?">
                        <input type="hidden" name="clientId" value={client.client_id} />
                      </ActionForm>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!overview.oauthClients.length ? <p className="small muted">No OAuth clients registered.</p> : null}
      </div>

      <div className="admin-card">
        <h2>Recent MCP activity</h2>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">When (UTC)</th>
                <th scope="col">Tool</th>
                <th scope="col">Client</th>
                <th scope="col">Outcome</th>
                <th scope="col">Duration</th>
                <th scope="col">Error</th>
              </tr>
            </thead>
            <tbody>
              {overview.activity.map((row, index) => (
                <tr key={index}>
                  <td className="mono small">{new Date(row.created_at).toISOString().slice(0, 19).replace("T", " ")}</td>
                  <td className="mono small">{row.tool_name}</td>
                  <td className="mono small">{row.client_id ? row.client_id.slice(0, 8) : "—"}</td>
                  <td>{row.outcome}</td>
                  <td className="mono small">{row.duration_ms ?? "—"} ms</td>
                  <td className="mono small">{row.error_code ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!overview.activity.length ? <p className="small muted">No tool calls recorded yet.</p> : null}
        <p className="small muted">
          Argument values are not logged — only argument names — so record content and secrets never reach the activity
          table. Full authorisation outcomes are in the <Link href="/rstmc/audit">audit log</Link>.
        </p>
      </div>

      <div className="admin-card">
        <h2>Provider setup guidance</h2>
        <div className="admin-grid">
          {PROVIDERS.map((provider) => (
            <div key={provider.key}>
              <h3 style={{ fontSize: "var(--text-base)", marginBottom: "0.3rem" }}>{provider.name}</h3>
              <p className="small muted">{provider.guidance}</p>
            </div>
          ))}
        </div>
        <p className="small muted">
          Compatibility is not claimed beyond the automated tests in <span className="mono">tests/mcp.test.ts</span>. Each
          client&rsquo;s MCP support and authentication options change independently of this service; test with your own
          account and treat the result as provisional.
        </p>
      </div>

      {canManage ? (
        <div className="admin-card" style={{ borderColor: "var(--danger)" }}>
          <h2>Emergency revocation</h2>
          <p className="small muted">
            Revokes every MCP client, API key and OAuth token at once. Use this if a credential leaks. Read access for
            everyone stops immediately; clients must be re-registered afterwards.
          </p>
          <ActionForm action={emergencyRevokeAllAction} submitLabel="Revoke everything" danger confirmText="Revoke all MCP clients and credentials?">
            <div className="field">
              <label htmlFor="confirm">Type REVOKE ALL to confirm</label>
              <input id="confirm" name="confirm" type="text" autoComplete="off" required />
            </div>
          </ActionForm>
        </div>
      ) : null}
    </>
  );
}
