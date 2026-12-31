# Security notes

Scope: the public site, the admin panel (`/rstmc`), the export route and the
Master MCP service. This document describes what is enforced in code, what is
delegated to the platform, and what is known to be weak.

## Authentication and session management

- Passwords: Argon2id (`@node-rs/argon2`, default parameters). Policy: ≥14
  characters, at least one letter case mix and a digit or symbol, and a small
  common-password denylist. `checkPasswordPolicy` is enforced for bootstrap,
  account creation and password changes.
- MFA: TOTP (SHA-1, 6 digits, 30-second step, ±1 step window), seed encrypted with
  AES-256-GCM under `APP_ENCRYPTION_KEY`. Replay of an already-used time step is
  rejected via `totp_last_counter`. Eight single-use recovery codes, stored as
  Argon2id hashes, shown once.
- Sessions: random 256-bit token in an HttpOnly, SameSite=Lax cookie scoped to
  `/rstmc` (Secure in production). The database stores only `sha256(token)`, so a
  database dump yields no usable session. 30-minute idle expiry and a 12-hour
  absolute cap, both checked server-side on every request. Login creates a
  pre-MFA session which is revoked and replaced on successful MFA; logout revokes
  the row.
- Brute force: five failed passwords lock the account for 15 minutes, plus a
  per-address attempt limit. All credential failures return one generic message so
  usernames cannot be enumerated.
- High-impact actions (unpublishing a record, deactivating an account) require the
  current password again (`reauthenticate`).

## Authorisation

- A single explicit matrix (`src/lib/admin/rbac.ts`): 21 permissions × 6 roles. No
  implicit inheritance; every permission is listed per role.
- Every server action and page re-derives the session and checks permission
  server-side. Middleware only performs a cheap cookie check to avoid rendering
  the panel shell for anonymous visitors — it is **not** the security boundary,
  and is documented as such in the source.
- MCP credentials resolve to the issuing administrator on every call and intersect
  the credential's scopes with that administrator's *current* role, so a demotion
  or deactivation takes effect on the next request.

## Input validation

- Zod at every boundary: server actions, form intake, MCP tool arguments, export
  parameters. Validation failures return field errors, never stack traces.
- SQL is parameterised everywhere. Where SQL is assembled, only fixed fragments
  and `$n` placeholders are interpolated.
- External URLs (sources, documents, submission links) must be `http(s)`; no
  `javascript:`, `data:` or protocol-relative values.
- Uploads: none. The application never accepts files, so there is no parser attack
  surface and no storage bucket to secure.

## Data protection

- Public contact intake stores a keyed hash of IP and user agent (never the raw
  values), plus the message the sender chose to send.
- The audit log records actor, action, target, scope, outcome and non-sensitive
  metadata. Secrets, tokens, password hashes, authenticator seeds, recovery codes
  and submission bodies are never written to it. MCP activity stores argument
  *names* only.
- Case identities are immutable at the database level (triggers reject UPDATE and
  DELETE), and the audit table is append-only under the same mechanism.

## Browser-side controls

- Strict CSP with no third-party origins (`script-src 'self'`), `frame-ancestors
  'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`.
- HSTS in production, `X-Content-Type-Options: nosniff`, `Referrer-Policy:
  strict-origin-when-cross-origin`, restrictive `Permissions-Policy`.
- `/rstmc` is `noindex, nofollow`, `private, no-store`. `robots.txt` disallows
  `/rstmc`, `/mcp`, `/api` and `/exports`; that is hygiene, not access control.
- CSRF: mutations are server actions or same-origin form posts; the session cookie
  is SameSite=Lax and not readable from JavaScript.

## Rate limiting

Fixed-window counters in `rate_limits`: search 240/min, contact intake 5 per 10
minutes per pseudonymised address, exports 12/hour, MCP 120/min per credential,
OAuth token endpoint 60/5 min per client, dynamic registration 10/hour per
network. The limiter **fails open** when the database errors, because availability
matters more than enforcement for a public archive; this is a documented
trade-off, not an oversight.

## Known limitations

- Rate limiting and lockout are database-backed and therefore best-effort across
  many concurrent serverless instances.
- `APP_SECRET` and `APP_ENCRYPTION_KEY` correctness is verified only by use; a
  wrong encryption key makes decryption fail closed (enrolment disabled) rather
  than silently weakening MFA.
- No independent third-party security review, penetration test or dependency
  audit has been performed. `npm audit` reports no critical vulnerabilities at the
  time of writing, which is not a substitute for review.
- Email is not sent at all, so there is no email-based phishing surface — but also
  no password-reset-by-email flow. Recovery uses offline recovery codes.
