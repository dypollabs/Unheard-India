# Product Specification

Unheard India is a public-interest investigative archive connecting incidents, court proceedings, documents, people, locations, and branching chronologies across India.

## Public Routes
`/`, `/archive`, `/archive/year/[year]`, `/categories`, `/category/[slug]`, `/states`, `/state/[stateSlug]`, `/location/[locationSlug]`, `/people`, `/person/[personIdOrSlug]`, `/timeline`, `/insights`, `/status`, `/documents`, `/methodology`, `/contact`, `/legal`, `/faq`, `/search`, `/submit`, `/sitemap-page`, `/sitemap.xml`, `/robots.txt`, `/case/[caseId]`, `/hi/case/[caseId]`.

## Admin & MCP Routes
`/rstmc`, `/rstmc/dashboard`, `/rstmc/mcp`, `/rstmc/[section]` (`cases`, `timeline`, `people`, `locations`, `documents`, `sources`, `submissions`, `media`, `insights`, `exports`, `users`, `security`, `audit`, `settings`), `/mcp`, `/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server`, `/oauth/token`, `/oauth/revoke`.

## Deliberate Exclusions
- No public user accounts, registration, or newsletters.
- No separate About page (concise About lives in the footer).
- No separate case-comparison tool or public priority-score sorting.
- No separate printable Case ID identity card (ID & QR live inline on case pages and PDF covers).
