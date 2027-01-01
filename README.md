# Unheard India

A public-interest investigative archive and digital record built with **Next.js App Router (16.x)**, **TypeScript strict mode**, **Tailwind CSS v4**, **Drizzle ORM**, **Neon PostgreSQL**, **Master MCP (OAuth 2.1 + API keys)**, and a warm Indian archival editorial design system.

## Key Capabilities

- **Editorial Public Archive**: Fixed 8-section homepage, unified archive explorer (chronological ordering, grid/list view), dedicated year/category/state/location/people/status/timeline/insights/document-index routes, smart bilingual search, and FAQ/Methodology/Legal/Contact/Submit workflows.
- **Indian Visual System**: Warm cotton-rag archival paper (`#FAF7F1`), deep kaajal charcoal ink (`#1B1917`), restrained kesar saffron (`#A5440F`), botanical India green (`#1E6045`), and Ashoka indigo (`#1D3557`), plus a manual dark slate toggle in the footer and subtle 24-spoke Chakra geometry.
- **Permanent Identity & Immutable QR**: Cryptographically random `#UIXXYYZZ` Case IDs with database-level `CHECK` constraints, permanent reservation table, and immutable QR payload triggers.
- **Normal & Immersive Case Modes**: Standard editorial overview paired with a full-screen bottom-to-top curved branching timeline museum view.
- **Interactive India Map**: Simplified 36 State/UT GeoJSON rendered via `d3-geo` Mercator projection with layered indicators, dual-handle year slider, native `<dialog>` popup, and accessible searchable table. Unknown states remain `null`, never zero.
- **English & Hindi**: Persistent `En` / `हिं` circular toggle located exclusively on the homepage header, backed by translation dictionaries and `hreflang` canonical alternates (`/hi/case/[caseId]`).
- **Server-Side PDF & Safe Exports**: Real A4 PDF generation (`pdf-lib`) embedding immutable QR codes, claim classifications, branching timelines, and numbered references, plus JSON and formula-injection-safe CSV exports.
- **`/rstmc` Admin Control Panel**: Server-guarded Argon2id authentication, mandatory TOTP authenticator enrollment, hashed recovery codes, HttpOnly sessions, CSRF origin validation, RBAC permissions, and append-only `audit_events`.
- **Master MCP (`/mcp`)**: Standards-based Streamable HTTP server using `@modelcontextprotocol/sdk` with RFC 9728/8414 OAuth 2.1 discovery, PKCE S256 token exchange, scoped hashed API keys, Tier 3 human approval queuing, and zero SQL/shell/secret/Tier 4 tools.

## Local Setup

```bash
npm install --legacy-peer-deps
cp .env.example .env.local
npm run dev
```

When `DATABASE_URL` is unset in non-production, clearly labelled illustrative demo fixtures (`ALLOW_DEMO_FIXTURES=true`) load automatically with non-resolving `example.invalid` URLs and an explicit demo banner.

## Database & Owner Provisioning

```bash
npm run db:migrate
# Optional non-production sample records:
ALLOW_DEMO_FIXTURES=true npm run db:seed
# One-time owner account creation (remove BOOTSTRAP_OWNER_* afterwards):
BOOTSTRAP_OWNER_USERNAME=owner BOOTSTRAP_OWNER_PASSWORD="..." npm run db:bootstrap-owner
```

## Verification

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

## Documentation Index

- [`BUILD_STATUS.md`](./BUILD_STATUS.md)
- [`docs/PRODUCT_SPEC.md`](./docs/PRODUCT_SPEC.md)
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)
- [`docs/DATABASE.md`](./docs/DATABASE.md)
- [`docs/SECURITY.md`](./docs/SECURITY.md)
- [`docs/ADMIN_GUIDE.md`](./docs/ADMIN_GUIDE.md)
- [`docs/MCP_GUIDE.md`](./docs/MCP_GUIDE.md)
- [`docs/EDITORIAL_METHODOLOGY.md`](./docs/EDITORIAL_METHODOLOGY.md)
- [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md)
- [`docs/OPERATIONS.md`](./docs/OPERATIONS.md)
- [`docs/ACCESSIBILITY_PERFORMANCE.md`](./docs/ACCESSIBILITY_PERFORMANCE.md)
- [`docs/INTEGRATIONS.md`](./docs/INTEGRATIONS.md)
