# Unheard India

A public-interest archive of documented, unresolved public records in India.
Next.js App Router + TypeScript on Vercel, PostgreSQL (Neon) with SQL migrations in
Git, a custom-secured editorial panel at `/rstmc`, and a standards-based
**Master MCP** server at `/mcp` so an authorised operator can connect an AI client
to read and draft — never publish.

> **Demonstration content.** The seeded records, names, places, dates and
> organisations in `src/db/seed-data.ts` are **fictional and clearly labelled**.
> They exist so the interface and integrity rules can be exercised. Nothing here
> has been researched, verified or fact-checked, and no real person, case,
> organisation, contact address or social account is represented. Replace the
> dataset before launch.

## Quick start

```bash
cp .env.example .env.local          # fill in the values you need
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"   # APP_ENCRYPTION_KEY
npm ci
npm run db:migrate                  # SQL migrations from drizzle/
npm run db:seed                     # demo dataset when SEED_DEMO_DATA=true
npm run admin:bootstrap -- --username owner --name "Your Name" --password 'a long passphrase 42!'
npm run dev                         # http://localhost:3000  (panel: /rstmc)
```

Without `DATABASE_URL` the app runs on **PGlite**, i.e. real PostgreSQL compiled
to WASM, on disk in `.data/pglite`. Production uses Neon; nothing else changes.

Required environment variables are documented in `.env.example` and
`docs/OPERATIONS.md`.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest suite against an embedded PostgreSQL (46 tests) |
| `npm run db:generate` | Generate a migration after editing `src/db/schema.ts` |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:seed` | Migrate and load the demo dataset |
| `npm run admin:bootstrap` | Create the single owner account (token-gated) |
| `npm run db:reset` | Drop the embedded database and rebuild it |

## Documentation

- `docs/ARCHITECTURE.md` — layers, data access, identity model, admin auth, MCP.
- `docs/OPERATIONS.md` — environment, first deploy, migrations, backups, rotation,
  incident response, known operational limits.
- `docs/SECURITY.md` — what is enforced, what the platform enforces, what is weak.
- `docs/MCP.md` — endpoint, both authentication flows, scope and tool catalogue,
  error semantics, client setup, revocation.
- `docs/TESTING.md` — what the automated suite covers and what was verified
  manually, plus what was *not* verified.
- `/docs/mcp` — the same MCP documentation rendered in the app.

## Assets that must be supplied

| Path | Status |
| --- | --- |
| `public/assets/logo.svg` | **Placeholder mark**, not a real logo. Replace with approved artwork (square viewBox, no text, WCAG AA contrast on light and dark). |
| `public/assets/covers/*.jpg` | Generated illustrative covers. Labelled "illustrative" in the UI and in PDF exports; never presented as documentary evidence. Replace with licensed photographs where a case warrants it. |
| Contact details, social accounts, legal text | **Not included on purpose.** The contact page shows a form only; the legal page states that no legal text has been supplied. Both must be completed by the organisation. |

## Status report

Verified on 2026-12-31 against the embedded database in this repository.
Honest categories — nothing here is claimed beyond what was actually run.

### Implemented and tested

- **Public site** — homepage (hero, featured, categories+states, recently updated,
  timeline showcase, archive preview, national timeline, footer), `/archive` with
  filters and chronological sorting, `/case/[id]` with a normal and an immersive
  bottom-to-top branching timeline, `/people`, `/people/[slug]`, `/states`,
  `/states/[state]`, `/status`, `/insights`, `/timeline`, `/year`, `/year/[year]`,
  `/documents` (external links only), `/network` with an accessible table
  alternative, `/faq` with search, `/methodology`, `/contact`, `/legal`,
  `/sitemap`, `/search`. All 16 verified returning HTTP 200 in development.
- **Search** — PostgreSQL full-text plus trigram fuzzy matching, typo tolerance,
  Case-ID resolution to exactly one record, no silent merging. Covered by
  `tests/search.test.ts`; the suite caught and fixed a real SQL operator-precedence
  bug that the public page had been swallowing.
- **Permanent identity** — `#UIXXYYZZ` IDs issued in the creating transaction,
  immutable identity payload with SHA-256 hash, database triggers rejecting
  UPDATE/DELETE, QR code in exports encoding the payload. Covered by
  `tests/db.test.ts` and `tests/admin.test.ts`.
- **PDF export** — `/exports/case/[id]` returns a real PDF (verified: 209 KB,
  starts `%PDF-`), with version and SHA-256 headers, `private, no-store`, export
  audit row.
- **Admin panel** — `/rstmc` login, TOTP enrolment with QR, recovery codes,
  overview dashboard, case list and editor (metadata, optimistic concurrency,
  timeline, sources, cover, locations, status changes with required public
  explanation, change log), publication and password-confirmed unpublication,
  submission queue with decisions, document index, audit viewer, session
  revocation, user and role management, health and configuration view, Master MCP
  console. Every route verified rendering 200 for an owner session and redirecting
  anonymous visitors to `/rstmc/login`.
- **Auth and RBAC** — Argon2id, TOTP with encrypted seeds, replay rejection,
  single-use recovery codes, database-backed sessions with idle/absolute expiry,
  generic credential failures, lockout, 21-permission × 6-role matrix enforced
  server-side. Covered by `tests/admin.test.ts`.
- **Master MCP** — Streamable HTTP endpoint with JSON-RPC dispatch, 11 tools,
  API-key authentication and OAuth 2.1 + PKCE (authorization code, S256, rotation,
  revocation, consent screen), scope filtering and denial, dry runs, idempotency
  keys, write kill switch, per-credential rate limiting, activity log without
  argument values. The complete OAuth flow was exercised over HTTP against the
  production build (dynamic registration → consent screen → code → token → MCP
  call → replay refused → rotation invalidating the old token → revocation), as
  were `initialize`, `tools/list`, `tools/call`, scope denial, idempotent replay,
  401 + `WWW-Authenticate`, and the write kill switch. Covered by
  `tests/mcp.test.ts`.
- **Accessibility and SEO** — semantic landmarks, skip link, visible focus styles,
  heatmap never colour-only with a labelled schematic cartogram, sitemap and
  robots, canonical URLs, structured metadata, `noindex` on private surfaces.
- **Tests, CI, docs** — 46 Vitest tests against real PostgreSQL semantics, a
  production build that completes with zero warnings, and
  GitHub Actions workflow for typecheck, migrations, tests, build and a second job
  applying migrations to real PostgreSQL 16; documentation set listed above.

### Implemented but not externally configured

- **Neon** — schema, migrations and the dual driver are in place and tested
  against PGlite and in CI against PostgreSQL 16; no Neon project is provisioned
  and no production connection string exists.
- **Vercel** — build target and headers are configured; nothing has been deployed.
- **OAuth clients** — the server implements the flows and the tests exercise them,
  but no real third-party client (Claude, ChatGPT, Grok) has completed a flow.
- **TOTP** — verification is tested programmatically; no physical authenticator
  app has been enrolled against this deployment.
- **Email** — no provider is configured, and no code attempts to send mail.
  Submissions are stored in the panel only.
- **Backups/monitoring** — documented as operator responsibilities; no alerting is
  wired up.

### Not implemented

- Hindi content: the locale toggle, cookie persistence and the "available in
  English" fallback exist, but only the handful of interface strings in
  `src/lib/i18n.ts` and the seed's label fields are translated. Full localisation
  of every public page is **not** complete.
- A password-reset-by-email flow (recovery is via offline recovery codes).
- Data export/import beyond per-case PDFs.
- Bulk operations, scheduled publishing, review comments threaded per field.
- Analytics, newsletter, payments, or any third-party embed.
- Full-text search over Hindi/Devanagari text at production quality (the index is
  `simple`-config English-oriented).
- MCP tools for submissions review decisions, exports and integration management
  (scopes exist; tools are deliberately not exposed yet).

### Blocked

- **Real content and legal copy** — requires the organisation: researched case
  records, verified sources, contact details, social accounts, and reviewed legal
  text. Not something to be invented.
- **Brand assets** — the approved logo and licensed photography must be supplied.
- **Deployment and live OAuth verification** — needs the owner's Neon and Vercel
  accounts and third-party AI client access; the sandbox cannot perform these.

## Licence and caution

Archive content is displayed with attribution to its sources; source documents
remain with their publishers and are never mirrored here. Before publishing real
material, establish editorial and legal review: the code protects identities and
audits edits, but it cannot judge whether a record is safe or lawful to publish.
