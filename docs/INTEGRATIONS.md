# Integrations

| Integration | Status | Required Env Vars |
| --- | --- | --- |
| Neon PostgreSQL | Implemented, awaiting credentials | `DATABASE_URL`, `DATABASE_URL_DIRECT` |
| Master MCP (`/mcp`) + OAuth 2.1 | Implemented, awaiting DB & HTTPS deploy | `OAUTH_ISSUER_URL`, `OAUTH_SIGNING_SECRET` |
| Private Object Storage (submission uploads) | Link-only safe mode active | `STORAGE_PROVIDER`, `STORAGE_BUCKET`, `STORAGE_ENDPOINT`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY` |
| Malware Scanning | Awaiting credentials | `MALWARE_SCAN_PROVIDER`, `MALWARE_SCAN_API_KEY` |
| Email / Notifications | Optional, not configured | `SMTP_URL`, `CONTACT_NOTIFICATION_EMAIL` |
| Redis Rate Limit Store | Optional, DB fallback | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` |
| Sentry Error Tracking | Optional, not configured | `SENTRY_DSN` |
| Final Unheard India Logo Mark | Neutral geometric/text placeholder active | Owner-supplied SVG/PNG asset |
