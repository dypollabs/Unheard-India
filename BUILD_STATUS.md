# Unheard India - Build Status

Last updated: 2027-01-01 (production build PR)

## Summary of Status Labels
- **Complete and tested** - real implementation verified via automated tests, production build, HTTP checks, and/or rendered browser inspection.
- **Implemented, awaiting configuration** - real code exists, waiting for an owner-supplied credential, database, asset, external service, or legal sign-off.
- **Blocked** - requires an external owner decision or account setup.

## Core Modules

| Area | Status | Notes |
| --- | --- | --- |
| Next.js 16 App Router + TypeScript strict | Complete and tested | `feat/unheard-india-production` branch; `tsc --noEmit`, `eslint .`, `next build` (44 routes + `src/proxy.ts`) pass with 0 errors |
| Design system (light default + dark footer toggle) | Complete and tested | Warm archival Indian paper (`#FAF7F1`), kaajal charcoal (`#1B1917`), kesar saffron (`#A5440F`), botanical green (`#1E6045`), Ashoka indigo (`#1D3557`); WCAG AA contrast verified; light default & dark slate footer toggle tested in browser; mobile 390x844 has zero horizontal overflow |
| Neon PostgreSQL Drizzle schema + SQL migration | Complete and tested | `src/db/schema.ts` + `drizzle/0000_initial.sql` with `pg_trgm`, `unaccent`, GIN FTS, and immutability triggers verified in PGlite integration test (`1/1` passed) |
| Illustrative demo fixture dataset | Complete and tested | 6 clearly labelled `DEMO` records using RFC 2606 `example.invalid` URLs; guarded by `ALLOW_DEMO_FIXTURES=true`; never presented as real evidence |
| Public routes (`/`, `/archive`, `/categories`, `/states`, `/people`, `/timeline`, `/insights`, `/status`, `/documents`, `/methodology`, `/contact`, `/legal`, `/faq`, `/search`, `/submit`, `/case/[caseId]`, `/hi/case/[caseId]`, `/sitemap.xml`, `/robots.txt`) | Complete and tested | Full English/Hindi dictionary + homepage-only `En`/`हिं` toggle verified; `/icon.svg` returns 200; deduplicated state labels on `CaseCard` and `/search`; zero console/404 errors |
| Interactive India Map (36 States/UTs GeoJSON) | Complete and tested | Rewound `public/data/india-states.json` (69 KB, 36 States/UTs including Ladakh, J&K, Arunachal Pradesh, islands); `d3-geo` Mercator choropleth, 4 layers, dual-handle year slider, native `<dialog>` detail modal verified on `/states` |
| Case Normal & Immersive Branching Timeline | Complete and tested | Winding bottom-to-top SVG branch graph, event-linked panels, full-viewport `h-dvh` overlay verified with zero bottom peek on `/case/UI10DM01`, reduced-motion support |
| Server-side PDF export (`pdf-lib`) & QR (`qrcode`) | Complete and tested | Immutable QR identity payload, valid PDF 1.7 A4 report (`/api/cases/UI10DM01/pdf` -> 200), CSV formula-injection escaping (`/api/cases/UI10DM01/export?format=csv` -> 200) |
| `/rstmc` auth gate, Argon2id, TOTP MFA & security headers | Complete and tested | `src/proxy.ts` enforces HTTP `307` redirect from `/rstmc/dashboard` to `/rstmc`; `no-store`/`noindex` + CSP headers; RBAC, CSRF origin checks, and append-only audit logger verified by unit/security tests |
| `/rstmc/[section]` editorial CRUD editors | Implemented, awaiting configuration | All 14 protected module routes render authenticated schema/permission/workflow overviews; full interactive DB mutation forms require live Neon `DATABASE_URL` |
| Master MCP (`/mcp`) + OAuth 2.1 + API keys | Implemented, awaiting configuration | Streamable HTTP SDK factory, `/.well-known/oauth-protected-resource` & `/.well-known/oauth-authorization-server` -> 200, `/oauth/authorize` -> 200, `/mcp` returns honest 503 until DB & OAuth signing secrets are configured |
| Live Neon DB, object storage, malware scanning, email, rate limit store, Sentry | Implemented, awaiting configuration | Requires `DATABASE_URL`, `DATABASE_URL_DIRECT`, `APP_SECRET`, `OAUTH_SIGNING_SECRET`, optional `STORAGE_*`, `MALWARE_SCAN_*`, `SMTP_URL`, `UPSTASH_REDIS_REST_*`, and `SENTRY_DSN` |
| Final supplied brand logo mark | Implemented, awaiting configuration | Neutral text loader and temporary SVG icon in use until official brand mark asset is supplied |
| Legal documents sign-off | Implemented, awaiting configuration | Draft Legal & Transparency Centre includes explicit legal-review placeholder pending counsel review |
| Dependency audit (`npm audit`) & Lighthouse CWV | Implemented, not yet verified | `npm audit` reported 8 vulnerabilities (5 moderate, 1 high, 2 critical) during initial install; Lighthouse trace against a live Vercel deployment has not been run |

## Verification Snapshot
- `npm run verify`: passed (0 TS errors, 0 ESLint errors, 2 intentional `<img>` warnings, Vitest `3/3` files and `18/18` tests passed, Next.js 16.5.3 production build succeeded).
- Browser QA (Rounds 1 & 2, 1440x900 desktop & 390x844 mobile): homepage, Hindi toggle, dark slate theme toggle, India 36-State/UT choropleth & Rajasthan dialog, `#UI10DM01` case view & `h-dvh` Immersive Timeline, search, `/rstmc` redirect/gate, and zero console/favicon errors passed.
- HTTP smoke checks: `/api/health` -> 200, `/icon.svg` -> 200, `/oauth/authorize` -> 200, `/rstmc/dashboard` -> 307 to `/rstmc`.

