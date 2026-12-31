# Architecture

```
Next.js App Router (React 19, TypeScript)
├── Public site        src/app/(public routes)         server components, ISR-friendly reads
├── Case experience    src/components/case-experience   normal + immersive timeline (client islands)
├── Exports            src/app/exports/case/[id]        pdf-lib + QR, streamed, private/no-store
├── Admin panel        src/app/rstmc                    custom auth, RBAC, audit
├── Master MCP         src/app/mcp + src/lib/mcp        JSON-RPC, API keys, OAuth 2.1
└── Data layer         src/db + src/lib/queries|lib/*   Drizzle ORM, dual driver, SQL migrations
```

## Data access

`src/db/client.ts` exposes one interface (`getDatabase` for Drizzle,
`getRunner().query()` for parameterised SQL) over two drivers:

- **Neon / any PostgreSQL** when `DATABASE_URL` is set (production, and the only
  mode that should ever hold real archive data).
- **PGlite** (PostgreSQL compiled to WASM) with an on-disk directory otherwise —
  the documented local and preview path.

Both speak real PostgreSQL, so `tsvector` search, `pg_trgm` fuzzy matching,
triggers and partial indexes behave identically. Migrations are plain SQL files in
`drizzle/`, tracked in Git, applied by `npm run db:migrate` and by the boot hook.

## Read path

Public pages use `src/lib/queries.ts` — one place where "public" means
`workflow_state = 'published'` and where aggregates are computed. Search lives in
`src/lib/search.ts` over the `search_documents` projection table, refreshed on
publish and on source/document changes.

The search SQL was written defensively: every value is a bound parameter, the
tsquery is built from tokenised input only, and operator precedence is made
explicit with parentheses (a missing pair of parentheses previously turned
`title ~~ '%' || $2 || '%'` into a boolean-OR-text expression that PostgreSQL
rejects — masked on the public page by a catch block, so it is now covered by
`tests/search.test.ts`).

## Write path

All authoring goes through `src/lib/admin/cases.ts`: Zod-validated, transactional,
optimistic concurrency on `cases.version`, with an audit entry per mutation. The
admin server actions and the MCP tools both call this service; neither writes SQL
directly.

## Identity of a record

On creation, a permanent ID (`#UIXXYYZZ`) and an identity payload (canonical URL,
ID, title, summary, issuance description, publisher) are inserted in the same
transaction, with a SHA-256 payload hash. Database triggers reject UPDATE and
DELETE on `case_identities`, so neither the application nor an AI agent can reissue
or silently rewrite an identity. The QR code printed in a PDF encodes the payload,
and the hash is printed beside it so a reader can verify it.

## Admin authentication

Custom implementation (no NextAuth): Argon2id password hashes, TOTP with an
encrypted seed and single-use recovery codes, plus a database-backed session
cookie whose token is stored only as a SHA-256 hash. Login creates a pre-MFA
session; the session is rotated when MFA succeeds. 30-minute idle and 12-hour
absolute limits. `src/middleware.ts` performs a fast cookie check for redirects
and marks the area `noindex`/`no-store`, but every page and action re-derives the
session server-side.

## Master MCP

`src/lib/mcp` is transport-independent: `server.ts` dispatches JSON-RPC,
`auth.ts` resolves credentials to an acting administrator, `tools.ts` defines the
catalogue, `oauth.ts` implements code + PKCE, rotation and revocation. Both
credential families are rows in the database, so revocation is immediate and
auditable.

## Why not more dependencies

The stack deliberately avoids an ORM-plus-migration-tool split that cannot run in
CI, an auth library that hides the MFA state machine, and a component library that
would add third-party CSS/JS to a public-interest site with a strict CSP. The
trade-off is hand-written CSS and hand-written session logic, both covered by
tests and documented here.
