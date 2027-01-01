# Security

## Implemented Controls
- **Passwords:** Argon2id (`@node-rs/argon2`, memoryCost 19456, timeCost 2).
- **MFA:** `otplib` TOTP with AES-256-GCM encrypted secret storage and SHA-256 hashed single-use recovery codes.
- **Sessions:** SHA-256 hashed opaque tokens in `HttpOnly`, `SameSite=Lax`, `Secure` (production) cookies; 12-hour TTL; server-side revocation on logout.
- **CSRF:** Origin-vs-Host check on cookie-authenticated mutations.
- **Brute-force:** Progressive account lockout after 5 failed attempts (15 min lock) with generic error messages.
- **RBAC:** Granular permission matrix across `owner`, `administrator`, `editor`, `researcher`, `reviewer`, `auditor`.
- **Headers:** Strict Content-Security-Policy, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `no-store` & `noindex` on `/rstmc/*` and `/api/admin/*`.
- **SSRF & Injection:** External URL validator blocking loopback/RFC1918/metadata hosts, parameterized Drizzle queries, formula-injection-safe CSV escaping, relative-only redirects.
- **Incident Response:** Rotate `APP_SECRET` and `OAUTH_SIGNING_SECRET`, revoke affected rows in `admin_sessions`, `oauth_access_tokens`, `mcp_api_keys`, and inspect immutable `audit_events`.
