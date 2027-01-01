# Architecture

- **Framework:** Next.js 16 App Router, React 19, TypeScript strict (`noUncheckedIndexedAccess: true`).
- **Styling:** Tailwind CSS v4 with semantic CSS custom properties in `src/app/globals.css`. Default light archival paper (`#FAF7F1`), manual dark slate toggle (`#151311`).
- **Layers:**
  - `src/app/` — App Router pages, route handlers, metadata, sitemap, robots, and `/mcp`.
  - `src/components/` — Interactive client islands (`HeroShowcase`, `IndiaHeatmap`, `CaseViewClient`, `ArchiveExplorer`, `SiteHeader`, `SiteFooter`, forms).
  - `src/server/` — Domain logic (`dal.ts`, `auth.ts`, `case-id.ts`, `workflow.ts`, `heatmap.ts`, `search.ts`, `pdf.ts`, `states.ts`, `mcp/`).
  - `src/db/` — Drizzle PostgreSQL schema, Neon serverless client adapter, direct migration runner, seed script, owner bootstrap CLI, and labelled demo fixtures.
  - `src/lib/` — Shared types, formatters, English/Hindi dictionaries, and security utilities.
  - `public/data/india-states.json` — Simplified 36-State/UT GeoJSON (69 KB) from MIT-licensed `datta07/INDIAN-SHAPEFILES`.
