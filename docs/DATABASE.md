# Database

Authoritative datastore: **Neon PostgreSQL** via **Drizzle ORM** (`src/db/schema.ts`) and checked-in SQL migration (`drizzle/0000_initial.sql`).

## Integrity Enforcement
- `cases_id_format_chk`: PostgreSQL CHECK enforcing `^UI[0-9]{2}[A-Z]{2}[0-9]{2}$`.
- `trg_cases_identity_immutable`: Blocks any `UPDATE` attempting to alter `case_id`, `qr_payload`, or `qr_issued_at`.
- `trg_cases_reserve_id`: Automatically inserts every issued `case_id` into `reserved_case_ids` so retired IDs cannot be reused.
- `trg_audit_no_update`: Blocks `UPDATE` and `DELETE` on `audit_events`.
- Extensions: `pg_trgm` and `unaccent` plus GIN full-text search indexes.

## Migrations
Run migrations against the non-pooled direct connection (`DATABASE_URL_DIRECT`):
```bash
npm run db:migrate
```
Never run destructive schema drops against Production without a Neon branch backup and rollback plan.
