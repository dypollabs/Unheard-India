import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/admin/session";
import { getOAuthClient, redirectUriAllowed, parseScopes } from "@/lib/mcp/oauth";
import { MCP_SCOPES, canDelegateScope, ROLE_LABELS, type Role } from "@/lib/admin/rbac";
import { approveConsentAction, denyConsentAction } from "./actions";

export const metadata: Metadata = { title: "Authorise MCP client", robots: { index: false, follow: false } };

const SCOPE_DETAIL: Record<string, string> = {
  "archive:read": "Read published records, timeline, sources, documents and statistics.",
  "draft:write": "Create and extend unpublished drafts; file corrections for review. Cannot publish.",
  "submissions:read": "Read the private submission review queue.",
  "submissions:review": "Record review decisions on submissions. Not exposed as an MCP tool yet.",
  "export:generate": "Generate case PDF exports.",
  "admin:read": "Read audit and operational summaries. No secrets.",
  "integrations:manage": "Manage MCP clients and credentials.",
};

export default async function AuthorizePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const value = (key: string) => {
    const raw = params[key];
    return Array.isArray(raw) ? raw[0] : raw ?? "";
  };

  const clientId = value("client_id");
  const redirectUri = value("redirect_uri");
  const responseType = value("response_type");
  const method = value("code_challenge_method") || "S256";
  const challenge = value("code_challenge");
  const state = value("state");
  const requested = parseScopes(value("scope"));

  const client = clientId ? await getOAuthClient(clientId) : null;

  const problems: string[] = [];
  if (!client || client.revokedAt) problems.push("This client is not registered, or has been revoked.");
  if (client && !redirectUriAllowed(client, redirectUri)) problems.push("The redirect URI does not exactly match one registered for this client.");
  if (responseType !== "code") problems.push("Only response_type=code is supported.");
  if (method !== "S256") problems.push("Only PKCE method S256 is supported.");
  if (!challenge || challenge.length < 43) problems.push("A PKCE code_challenge is required.");
  if (state.length > 200) problems.push("state is too long.");

  const grantable = requested.filter((scope) => canDelegateScope(session.role as Role, scope));

  return (
    <main className="wrap" style={{ maxWidth: "46rem", paddingBlock: "3rem" }}>
      <p className="eyebrow">Master MCP · Consent</p>
      <h1 style={{ fontSize: "var(--text-xl)" }}>Authorise an AI client</h1>

      {problems.length ? (
        <div className="notice" data-tone="error">
          <p style={{ margin: 0 }}>This authorisation request cannot proceed:</p>
          <ul style={{ margin: "0.5rem 0 0", paddingLeft: "1.2rem" }}>
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
          <p className="small" style={{ marginBottom: 0 }}>
            Close this window, or return to <Link href="/rstmc/mcp">Master MCP</Link>.
          </p>
        </div>
      ) : (
        <>
          <div className="admin-card">
            <dl className="kv">
              <dt>Client</dt>
              <dd style={{ fontFamily: "var(--font-body)" }}>{client?.clientName}</dd>
              <dt>Client ID</dt>
              <dd style={{ wordBreak: "break-all" }}>{clientId}</dd>
              <dt>Redirects to</dt>
              <dd style={{ wordBreak: "break-all", fontFamily: "var(--font-body)" }}>{redirectUri}</dd>
              <dt>Authorising as</dt>
              <dd style={{ fontFamily: "var(--font-body)" }}>
                {session.displayName} ({ROLE_LABELS[session.role as Role]})
              </dd>
            </dl>

            <h2 style={{ fontSize: "var(--text-lg)" }}>Permissions requested</h2>
            <ul style={{ paddingLeft: "1.1rem" }}>
              {requested.map((scope) => {
                const allowed = grantable.includes(scope);
                return (
                  <li key={scope} style={{ marginBottom: "0.4rem" }}>
                    <span className="mono">{scope}</span> — {SCOPE_DETAIL[scope] ?? "Unknown scope."}{" "}
                    {allowed ? (
                      <span className="badge badge-plain" data-kind="concluded">
                        will be granted
                      </span>
                    ) : (
                      <span className="badge badge-plain" data-kind="unresolved">
                        refused — your role cannot delegate this
                      </span>
                    )}
                  </li>
                );
              })}
              {!requested.length ? <li>No scopes requested; the client would receive archive:read only if you refuse.</li> : null}
            </ul>

            <div className="notice" data-tone="warning">
              Granting access lets this client read the material it is permitted to and send it to the AI provider you
              configured. That provider processes the data under its own policies. Do not approve a client you do not
              recognise, and never paste credentials into untrusted third-party interfaces.
            </div>

            <p className="small muted">
              Effects of approving: the client receives a short-lived access token and a rotating refresh token, both
              revocable from <Link href="/rstmc/mcp">Master MCP</Link>. The token acts with your current role and stops
              working if your role is reduced or your account is disabled.
            </p>

            <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
              <form action={approveConsentAction}>
                <input type="hidden" name="clientId" value={clientId} />
                <input type="hidden" name="redirectUri" value={redirectUri} />
                <input type="hidden" name="codeChallenge" value={challenge} />
                <input type="hidden" name="state" value={state} />
                <input type="hidden" name="scope" value={grantable.join(" ")} />
                <button className="btn" type="submit">Approve and continue</button>
              </form>
              <form action={denyConsentAction}>
                <input type="hidden" name="redirectUri" value={redirectUri} />
                <input type="hidden" name="state" value={state} />
                <button className="btn btn-secondary" type="submit">Deny</button>
              </form>
            </div>
          </div>
        </>
      )}
      <p className="small muted">
        Scopes available to this deployment: {Object.keys(MCP_SCOPES).join(", ")}.
      </p>
    </main>
  );
}
