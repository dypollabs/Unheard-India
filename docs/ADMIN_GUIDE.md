# Admin Guide (`/rstmc`)

## Provisioning the Owner Account
1. Configure `DATABASE_URL`, `DATABASE_URL_DIRECT`, and `APP_SECRET`.
2. Run `npm run db:migrate`.
3. Set `BOOTSTRAP_OWNER_USERNAME`, `BOOTSTRAP_OWNER_DISPLAY_NAME`, and `BOOTSTRAP_OWNER_PASSWORD` (14+ chars) temporarily, then run `npm run db:bootstrap-owner`.
4. Immediately remove the `BOOTSTRAP_OWNER_*` variables.
5. Sign in at `/rstmc` and complete mandatory TOTP authenticator enrollment.

## Editorial Workflow
Valid state machine transitions enforced in `src/server/workflow.ts`:
`draft` → `research` → `editorial_review` → `approved` → `published` (plus `needs_correction`, `rejected`, `archived`, `withdrawn`).
Drafts and internal priority scores are never leaked through public DTOs.
