# Operations

## Environment variables

Copy `.env.example` to `.env.local` for development, and set the same names in
Vercel for deployments. Never commit real values.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | production | Neon pooled/session connection string. Unset ⇒ embedded PGlite. |
| `APP_SECRET` | yes (≥32 chars) | Keyed hashing of IP addresses and other pseudonymisation. |
| `APP_ENCRYPTION_KEY` | yes for admin | 32-byte base64 AES-256-GCM key encrypting TOTP seeds. Without it, MFA enrolment is disabled. |
| `ADMIN_BOOTSTRAP_TOKEN` | one-off | Enables the single owner bootstrap. Unset ⇒ bootstrap refused. |
| `NEXT_PUBLIC_SITE_URL` | yes | Canonical origin used for QR payloads, sitemaps, OAuth metadata. |
| `SEED_DEMO_DATA` | no | `true` loads the labelled fictional demo dataset when the database is empty. |
| `MCP_WRITE_DISABLED` | no | `true` disables all MCP write tools, keeping reads. |
| `RUN_MIGRATIONS_ON_BOOT` | no | `true` applies pending migrations at first database use. |
| `TRUST_PROXY` | no | `true` trusts `x-forwarded-for` (required behind Vercel). |

Generate keys with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## First deploy

1. Create the Neon project and database; copy the connection string into
   `DATABASE_URL` locally.
2. `npm ci && npm run db:migrate && npm run db:seed` (seed loads demo data only
   when `SEED_DEMO_DATA=true` and the tables are empty).
3. `npm run admin:bootstrap -- --username owner --name "Your Name" --password '…'`
   with `ADMIN_BOOTSTRAP_TOKEN` and `APP_ENCRYPTION_KEY` set. It refuses to run
   once any administrator exists.
4. Set the same environment variables in Vercel, deploy, then sign in at
   `/rstmc/login`, enrol an authenticator, and store the recovery codes offline.
5. Remove `ADMIN_BOOTSTRAP_TOKEN` from the deployment after enrolment.

## Migrations

`drizzle/*.sql` are the source of truth and are applied in filename order; applied
filenames are recorded in `schema_migrations`. Workflow:

```bash
# after editing src/db/schema.ts
npx drizzle-kit generate        # writes a new 000N_*.sql
npm run db:migrate              # applies it locally
npm test                        # the suite migrates from scratch on every run
```

CI applies migrations to a throwaway database before building, so a broken
migration fails the pipeline. Never edit an applied migration; add a new one.

## Backups and restore

Neon provides point-in-time restore. Before launch: note the retention window,
perform one restore into a branch, and record the elapsed time. Nothing in this
repository automates backups — that is a Neon/operator responsibility and is
listed as such in the status report.

## Key rotation

- `APP_SECRET`: rotating it invalidates pseudonymised IP hashes (historical rows
  keep the old hash) and any signed value. Sessions are unaffected.
- `APP_ENCRYPTION_KEY`: TOTP seeds are stored encrypted with it. Rotating it
  without re-encrypting seeds locks every account out of MFA. There is no
  in-app rotation tool; do it as a supervised migration (decrypt with the old key,
  re-encrypt with the new one) and keep both keys available during the window.
- MCP credentials: rotate by issuing a new key, deploying it to the client, then
  revoking the old one. OAuth tokens rotate automatically on refresh.

## Monitoring and alerts

- `GET /api/health` — liveness plus database reachability; safe to expose.
- `/rstmc/health` — migration state, record counts, configuration warnings.
- `/rstmc/audit` — append-only audit log (database triggers reject UPDATE/DELETE).
- `/rstmc/mcp` — per-call MCP activity including denials and write-disable events.

Suggested alerts: health endpoint non-200 for 5 minutes; a burst of
`outcome = 'denied'` in `mcp_activity`; any `admin.mfa.failed` spike; audit table
growth stopping entirely (a sign the app cannot write).

## Incident response

1. **Leaked MCP credential** — revoke that key or client in `/rstmc/mcp`; if the
   scope of the leak is unclear, use emergency revocation (`REVOKE ALL`).
2. **Suspected admin compromise** — deactivate the account (revokes sessions),
   review `/rstmc/audit` and `/rstmc/sessions`, rotate `APP_SECRET`, and re-enrol
   MFA after regaining control.
3. **Data integrity concern** — case identities cannot be modified in place;
   investigate `case_change_log` and `audit_log`. Restore from Neon PITR only as a
   last resort, understanding that it discards later writes.

## Known operational limits

- Rate limiting uses a database table with fail-open behaviour on database errors
  (availability over enforcement). It bounds abuse; it is not a WAF.
- There is no email delivery: contact intake and export links are always shown
  in-app. Submissions are not acknowledged by email.
- Exports are generated synchronously; a very large record would exceed the
  function time limit before it exceeded memory.
