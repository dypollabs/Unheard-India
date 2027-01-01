# Operations

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for Vercel/Neon release steps and [`SECURITY.md`](./SECURITY.md) for incident response.

## Routine Checks
- Verify `/api/health` returns `database: "configured"` in Production.
- Verify `ALLOW_DEMO_FIXTURES=false` in Production.
- Monitor Case ID namespace utilization warning emitted by `allocateUniqueCaseId` (triggers at 70% of 6,760,000 IDs).
- Review pending rows in `/rstmc/submissions` and `/rstmc/mcp` (`mcp_approvals`).
