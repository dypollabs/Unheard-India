# Master MCP — endpoint, authentication and tools

Unheard India exposes a standards-based **Model Context Protocol** server so an
authorised operator can let an AI client read and draft archive content. Nothing
an AI client writes is public: publication requires a human with publishing
permission.

- Endpoint: `POST https://<your-domain>/mcp`
- Transport: Streamable HTTP, JSON-RPC 2.0 request/response. No server-initiated
  SSE stream, so `GET /mcp` answers `405` with `Allow: POST, OPTIONS`.
- Protocol versions accepted at `initialize`: `2025-06-18` (default),
  `2025-03-26`, `2024-11-05`. Unknown versions negotiate down to `2025-06-18`.
- Discovery: `/.well-known/oauth-protected-resource` (RFC 9728) and
  `/.well-known/oauth-authorization-server` (RFC 8414).

## Authentication

Two independent credential families. Both are per-client, individually
revocable, and bounded by the role of the administrator who issued them.

### A. API key

1. Panel → **Master MCP** → register a client (ChatGPT, Claude, Grok or generic).
2. Issue a key for that client. The full secret is shown **once**; the database
   stores only its SHA-256 hash and the first 14 characters as a label.
3. Send `Authorization: Bearer ui_mcp_…`.

Keys can expire (0–365 days), be revoked individually, and be restricted to
explicit scopes. A key can never hold a scope its issuing administrator could not
exercise: the check is re-evaluated on **every** call, so demoting or deactivating
the administrator takes effect immediately.

### B. OAuth 2.1 (authorization code + PKCE)

1. A client either registers itself (`POST /api/oauth/register`, RFC 7591) or is
   pre-registered in the panel with fixed redirect URIs.
2. The client redirects the operator to
   `/rstmc/oauth/authorize?response_type=code&client_id=…&redirect_uri=…&code_challenge=…&code_challenge_method=S256&scope=…&state=…`.
3. The operator must already be signed in to `/rstmc` **with MFA**. The consent
   screen names the client, the exact redirect URI, the requested scopes and the
   administrator's role, and refuses scopes that role cannot delegate.
4. `POST /api/oauth/token` with `grant_type=authorization_code`, `code`,
   `redirect_uri`, `code_verifier`, `client_id` returns a 15-minute access token
   and a 30-day rotating refresh token.
5. `POST /api/oauth/revoke` revokes either token type.

Security properties: S256 only (`plain` is refused), codes are single-use and
valid for 5 minutes, `redirect_uri` must match exactly (https, or http on a
loopback address), refresh rotation invalidates the previous token family, and
only hashes of codes and tokens are stored.

## Scopes

| Scope | Application permissions | Typical use |
| --- | --- | --- |
| `archive:read` | `content.read` | Search and read published records |
| `draft:write` | `content.create/edit`, `timeline.edit`, `sources.edit`, `media.edit`, `documents.edit` | Drafts, timeline events, sources, correction proposals |
| `submissions:read` | `submissions.read` | Read the private review queue |
| `submissions:review` | `submissions.review` | Reserved; no tool exposed yet |
| `export:generate` | `exports.generate` | Reserved for exports |
| `admin:read` | `security.read`, `audit.read` | Audit summaries |
| `integrations:manage` | `integrations.manage` | Credential management |

`tools/list` returns only the tools the presenting credential may call. Calling
anything else returns an `insufficient_scope` tool error.

## Tools

| Tool | Scope | Write | Notes |
| --- | --- | --- | --- |
| `archive_search` | `archive:read` | no | FTS + trigram fuzzy search; IDs resolve to one record |
| `archive_get_case` | `archive:read` | no | Published record; drafts need `draft:write` |
| `archive_list_cases` | `archive:read` | no | Filters: category, state code (`IN-BR`), year |
| `archive_statistics` | `archive:read` | no | Totals plus metric definitions |
| `archive_list_documents` | `archive:read` | no | Metadata and external links only |
| `archive_audit_summary` | `admin:read` | no | Actor, action, outcome; no secrets |
| `draft_create_case` | `draft:write` | yes | Issues a permanent Case ID; draft only |
| `draft_add_timeline_event` | `draft:write` | yes | Confidence and date-precision required |
| `draft_add_source` | `draft:write` | yes | `http(s)` URLs only; no uploads |
| `draft_propose_correction` | `draft:write` | yes | Files into the human review queue |
| `submissions_list` | `submissions:read` | no | Text flagged as untrusted data |

Every tool accepts a JSON-Schema input derived from its Zod schema
(`z.toJSONSchema`), so the published catalogue cannot drift from validation.

**Error semantics.** Tool failures return `isError: true` with a JSON body
containing `code` (`invalid_arguments`, `not_found`, `insufficient_scope`,
`unknown_tool`, `write_disabled`, `rejected`, `internal_error`) and a human
readable `message`. Protocol-level failures use JSON-RPC error codes
(`-32600`, `-32601`, `-32602`, `-32700`), and authentication failures use HTTP
`401`/`403` with `WWW-Authenticate`.

**Write safety.**

- `MCP_WRITE_DISABLED=true` disables every write tool and leaves reads working.
- Write tools accept `dryRun: true` to validate without touching the database.
- Write tools accept `idempotencyKey`; replaying the same key for the same client
  returns the stored result (`"replayed": true`) instead of repeating the write.
- Drafts use the same authoring service as the panel, so validation, optimistic
  concurrency and audit logging are identical.
- Rate limit: 120 requests/minute per credential (`429` with `Retry-After`).

## Activity and audit

Each call appends a row to `mcp_activity` (client, credential, tool, scope,
outcome, error code, duration, **argument names only**) and each write appends an
`audit_log` entry with actor type `mcp`. Argument values are never logged, so
record content and secrets do not leak into activity tables.

## Client setup notes

Support for remote MCP servers and for each authentication mode differs between
products and changes without notice. Verify in your own account; nothing here is
a compatibility guarantee.

- **Claude** — add the endpoint as a custom connector. Claude discovers the
  OAuth metadata and completes the consent screen; the operator must be signed
  in to the panel with MFA.
- **ChatGPT** — connector/developer-mode support requires a public HTTPS endpoint
  and depends on plan and rollout. Use OAuth where offered; otherwise supply a
  dedicated API key if the product allows custom headers.
- **Grok / xAI** — remote MCP support varies by product. If only headers are
  supported, use a key restricted to `archive:read`.
- **Generic clients** — either static `Authorization: Bearer ui_mcp_…`, or the
  standard OAuth flow above. Example configuration (no real secrets):

```json
{
  "mcpServers": {
    "unheard-india": {
      "type": "http",
      "url": "https://your-domain/mcp",
      "headers": { "Authorization": "Bearer ${UNHEARD_MCP_KEY}" }
    }
  }
}
```

Never paste a credential into an interface you do not trust. Anything a client
reads is sent to that AI provider and processed under that provider's policies.

## Revocation and incident response

1. Single credential: panel → Master MCP → **Revoke** on the key, or revoke the
   OAuth client (invalidates its tokens immediately).
2. One client: **Disable client** — API keys stay revoked and OAuth sessions are
   dropped.
3. Everything: **Emergency revocation** (type `REVOKE ALL`). All clients, keys
   and tokens stop working; re-register clients afterwards.
4. Review `mcp_activity` and `audit_log`, then rotate `APP_SECRET` and
   `APP_ENCRYPTION_KEY` only after reading `docs/OPERATIONS.md` — rotating the
   encryption key without re-encrypting TOTP secrets locks every account out.

## Automated coverage

`tests/mcp.test.ts` covers: missing/malformed/unknown/expired/revoked credentials,
disabled clients, IP allowlists, scope filtering, scope denial, invalid arguments,
unknown tools, dry runs, idempotency replay, the write kill switch, audit
completeness, PKCE verification (including refusing `plain`), single-use codes,
redirect mismatch, refresh rotation, token revocation and the absence of
SQL/shell/fetch tools. These are automated tests against the embedded database,
**not** live testing against Claude, ChatGPT or Grok.
