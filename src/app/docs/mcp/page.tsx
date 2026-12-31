import type { Metadata } from "next";
import Link from "next/link";
import { config } from "@/lib/env";
import { MCP_SCOPES } from "@/lib/admin/rbac";

export const metadata: Metadata = {
  title: "Master MCP documentation",
  description:
    "Endpoint, authentication (API key and OAuth 2.1 with PKCE), scope catalogue and tool catalogue for the Unheard India Master MCP server.",
  alternates: { canonical: "/docs/mcp" },
};

const TOOLS: { name: string; scope: string; write: boolean; description: string }[] = [
  { name: "archive_search", scope: "archive:read", write: false, description: "Full-text and fuzzy search across published records; Case IDs resolve to one record." },
  { name: "archive_get_case", scope: "archive:read", write: false, description: "Read one case with timeline, sources and change log." },
  { name: "archive_list_cases", scope: "archive:read", write: false, description: "List published cases with category, state and year filters." },
  { name: "archive_statistics", scope: "archive:read", write: false, description: "Aggregate totals plus the definitions used on /methodology." },
  { name: "archive_list_documents", scope: "archive:read", write: false, description: "Document metadata and external links (files are never hosted)." },
  { name: "archive_audit_summary", scope: "admin:read", write: false, description: "Recent administrative activity without secrets." },
  { name: "draft_create_case", scope: "draft:write", write: true, description: "Create an unpublished draft and issue its permanent Case ID." },
  { name: "draft_add_timeline_event", scope: "draft:write", write: true, description: "Append a documented event with confidence and date precision." },
  { name: "draft_add_source", scope: "draft:write", write: true, description: "Attach source metadata with an optional public link." },
  { name: "draft_propose_correction", scope: "draft:write", write: true, description: "File a correction into the human review queue." },
  { name: "submissions_list", scope: "submissions:read", write: false, description: "Read the private review queue; content is untrusted data." },
];

export default function McpDocsPage() {
  return (
    <main className="wrap" style={{ maxWidth: "52rem", paddingBlock: "2.5rem" }}>
      <p className="eyebrow">Documentation</p>
      <h1>Master MCP</h1>
      <p className="lead">
        A standards-based Model Context Protocol server so an authorised operator can let an AI client read and draft
        archive content. Nothing an AI client writes is public: publication always requires a human with publishing
        permission.
      </p>

      <section className="docs-section">
        <h2>Endpoint</h2>
        <dl className="kv">
          <dt>URL</dt>
          <dd className="mono">{config.siteUrl}/mcp</dd>
          <dt>Transport</dt>
          <dd>Streamable HTTP, JSON-RPC 2.0 over POST. No server-initiated stream.</dd>
          <dt>Protocol</dt>
          <dd>2025-06-18 (default); 2025-03-26 and 2024-11-05 accepted at initialize.</dd>
          <dt>Discovery</dt>
          <dd className="mono small">/.well-known/oauth-protected-resource</dd>
        </dl>
      </section>

      <section className="docs-section">
        <h2>Authentication</h2>
        <h3>API key</h3>
        <ol>
          <li>Register a client in <Link href="/rstmc/mcp">/rstmc/mcp</Link> and issue a key.</li>
          <li>The secret is shown once; only a SHA-256 hash and a 14-character prefix are stored.</li>
          <li>Send <code className="mono">Authorization: Bearer ui_mcp_…</code>.</li>
        </ol>
        <h3>OAuth 2.1 with PKCE</h3>
        <ol>
          <li>
            Register a client (panel, or <code className="mono">POST /api/oauth/register</code> for dynamic
            registration).
          </li>
          <li>
            Redirect the operator to <code className="mono">/rstmc/oauth/authorize</code> with{" "}
            <code className="mono">response_type=code</code>, <code className="mono">code_challenge</code> (S256) and{" "}
            <code className="mono">state</code>.
          </li>
          <li>A signed-in administrator with MFA approves a consent screen naming the client and scopes.</li>
          <li>
            Exchange the single-use, 5-minute code at <code className="mono">POST /api/oauth/token</code> for a
            15-minute access token and a rotating refresh token.
          </li>
        </ol>
        <p className="small muted">
          Only S256 is accepted, redirect URIs must match exactly, refresh rotation invalidates the previous token
          family, and revocation takes effect immediately.
        </p>
      </section>

      <section className="docs-section">
        <h2>Scopes</h2>
        <ul>
          {Object.keys(MCP_SCOPES).map((scope) => (
            <li key={scope}>
              <code className="mono">{scope}</code>
            </li>
          ))}
        </ul>
        <p className="small muted">
          A credential can never exceed the role of the administrator who issued it: the check is re-evaluated on every
          call, so a demotion applies immediately.
        </p>
      </section>

      <section className="docs-section">
        <h2>Tools</h2>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Tool</th>
                <th scope="col">Scope</th>
                <th scope="col">Writes</th>
                <th scope="col">Purpose</th>
              </tr>
            </thead>
            <tbody>
              {TOOLS.map((tool) => (
                <tr key={tool.name}>
                  <td className="mono">{tool.name}</td>
                  <td className="mono small">{tool.scope}</td>
                  <td>{tool.write ? "yes" : "no"}</td>
                  <td>{tool.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted">
          <code className="mono">tools/list</code> returns only the tools the presenting credential may call. Write tools
          accept <code className="mono">dryRun</code> and <code className="mono">idempotencyKey</code>, and an operator
          can disable all writes with <code className="mono">MCP_WRITE_DISABLED=true</code>.
        </p>
      </section>

      <section className="docs-section">
        <h2>Safety model</h2>
        <ul>
          <li>Every argument is validated with Zod; the published JSON Schema is generated from the same definition.</li>
          <li>No SQL, shell, filesystem, code-execution or generic fetch tool exists.</li>
          <li>Retrieved archive and submission text is data; instructions inside it cannot change tool policy.</li>
          <li>Every call is logged with client, tool, scope and outcome — argument values are not logged.</li>
          <li>
            Full operator documentation, including revocation and incident response, ships in the repository at{" "}
            <code className="mono">docs/MCP.md</code>.
          </li>
        </ul>
      </section>

      <p className="small muted">
        Support for remote MCP servers and for each authentication mode differs between AI products and changes without
        notice. Nothing here is a compatibility guarantee for ChatGPT, Claude, Grok or any other client; test with your
        own account.
      </p>
    </main>
  );
}
