# Testing

```bash
npm test          # vitest, embedded PostgreSQL, no network
npm run typecheck # tsc --noEmit
npm run build     # production build
```

The suite runs against a real PostgreSQL-compatible engine (PGlite) built from the
same SQL migrations that production uses. Each test file gets a clean in-memory
database, applies all migrations, then seeds the fictional demo dataset.

## What is covered

| File | Coverage |
| --- | --- |
| `tests/db.test.ts` | Migration completeness, demo seed shape, permanent IDs, identity immutability triggers, append-only audit, search index refresh |
| `tests/search.test.ts` | Keyword and typo search, Case-ID resolution to a single record, no row duplication/merging, empty results, injection-shaped input, suggestions, and a regression test for SQL operator precedence |
| `tests/admin.test.ts` | Password policy, one-shot bootstrap, generic auth failures, lockout, encrypted TOTP enrolment, replay rejection, single-use recovery codes, hash-only storage, RBAC matrix, MCP delegation bounds, draft→edit→publish→unpublish workflow, optimistic concurrency, missing status explanation, audit attribution (admin vs mcp), identity immutability from the service layer |
| `tests/mcp.test.ts` | Missing/malformed/unknown/expired/revoked credentials, disabled client, IP allowlist, scope filtering, scope denial, invalid arguments, unknown tool, dry runs writing nothing, idempotency replay, activity log without argument values, write kill switch, no SQL/shell/fetch tools, PKCE S256, single-use codes, redirect mismatch, refresh rotation invalidating old tokens, revocation |

These are automated tests only. They do not prove behaviour against a real Neon
database, Vercel's runtime, a live OAuth client, or any AI product.

## Manual verification performed

Performed against the **production build** (`npm run build` then `npm start`) on
the embedded database:

- 22 public/endpoint paths return 200: `/`, `/archive`, `/states`, `/status`,
  `/insights`, `/timeline`, `/year`, `/documents`, `/people`, `/faq`, `/legal`,
  `/methodology`, `/contact`, `/sitemap`, `/network`, `/search`, `/docs/mcp`,
  `/sitemap.xml`, `/robots.txt`, `/api/health`, and both `/.well-known` OAuth
  documents.
- `/case/<id>` renders a published record (107 KB of HTML).
- `/exports/case/<id>` returns `200 application/pdf` (208,956 bytes, starts
  `%PDF-`) with `X-Export-Sha256` and `Cache-Control: private, no-store`.
- Every panel route returns 200 for a verified owner session (overview, cases,
  cases/new, case detail, submissions, documents, mcp, audit, health, sessions,
  users, oauth/authorize); anonymous `/rstmc/mcp` is a 307 to `/rstmc/login`; the
  panel sends `X-Robots-Tag: noindex, nofollow, noarchive` and
  `Cache-Control: private, no-store`.
- `POST /mcp` without a credential returns 401 with `WWW-Authenticate` carrying
  the resource-metadata URL; `initialize` negotiates 2025-06-18; `tools/list`
  filters by scope; `tools/call` runs read tools; a read-only key is refused a
  write tool (`insufficient_scope`); invalid arguments and unknown tools return
  structured tool errors; a notification-only POST returns 202; `GET /mcp` returns
  405.
- OAuth 2.1 end to end over HTTP: dynamic registration returns a client id; an
  invalid redirect URI is refused (400); the consent page (with a real owner
  session) names the client, shows the scope as "will be granted" and refuses a
  redirect URI that does not match exactly; approving the no-JS form returns 303
  to the client with `code` and `state`; the code exchanges for a 15-minute access
  token that authenticates an MCP call; replaying the code fails; the refresh
  token rotates and the previous access token then returns 401; revoking the new
  token also returns 401.
- With `MCP_WRITE_DISABLED=true` the read tools still work, `draft_create_case`
  returns `write_disabled`, and both `/rstmc/health` and `/rstmc/mcp` show the
  switch is engaged.
- Write path: `draft_create_case` issued a permanent ID (`#UI96TR55`), the draft
  appeared in the panel, and replaying the same idempotency key returned the
  stored result with `"replayed": true`.
- The production build completes with **zero warnings** and all routes expected in
  the manifest.

## Not verified here

- Deployment to Vercel, Neon connectivity, and point-in-time restore.
- OAuth flows completed inside Claude, ChatGPT, Grok or any third-party client.
  (The server side was exercised end to end over HTTP, but no AI product has been
  connected.)
- Lighthouse or axe runs on a production build served over the public internet;
  accessibility was checked by construction (semantics, focus styles, contrast
  tokens, non-colour-only signals) rather than by an automated audit.
- TOTP enrolment scanned by a real authenticator app (codes were generated
  programmatically from the seeded secret, which exercises the same verification
  path).
- Real email delivery, real payment/notification integrations, real analytics.
- Lighthouse scores on a production build over the network.

Anything in that list should be treated as untested until someone performs it and
records the result.
