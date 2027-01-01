# Deployment & Operations Runbook

## Vercel + Neon + GitHub Flow
1. Maintain separate **Local**, **Preview**, and **Production** Neon branches/databases. Never attach Preview deployments to the Production database.
2. Configure environment variables listed in `.env.example` in Vercel Project Settings (`ALLOW_DEMO_FIXTURES=false` in Production).
3. Run `npm run db:migrate` against the target Neon branch using `DATABASE_URL_DIRECT` before promoting Production.
4. Rollback: promote previous healthy Vercel deployment and apply forward-fix SQL migrations (avoid destructive down-migrations).

## Backups & Monitoring
- Enable Neon point-in-time recovery (PITR) on the Production branch.
- Monitor `/api/health` for configuration and runtime readiness.
- Audit events persist immutably in `audit_events`.
