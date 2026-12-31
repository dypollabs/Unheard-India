import { and, eq, isNull, sql } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { adminRecoveryCodes, adminUsers, auditLog } from "@/db/schema";
import {
  decryptSecret,
  encryptSecret,
  hashPassword,
  isEncryptionConfigured,
  constantTimeEqual,
  verifyPassword,
} from "@/lib/crypto";
import { generateRecoveryCodes } from "@/lib/totp";
import { generateTotpSecret, otpauthUri, verifyTotp, totpCounter } from "@/lib/totp";
import { checkRateLimit } from "@/lib/rate-limit";
import { config } from "@/lib/env";
import { logger } from "@/lib/logger";
import { writeAudit } from "@/lib/audit";
import type { Role } from "./rbac";

/**
 * Administrator authentication.
 *
 * Password (Argon2id) → separately enrolled TOTP second factor → session with
 * an MFA-verified timestamp. Password reset cannot bypass MFA: there is no
 * self-service reset at all, and recovery codes are single-use, hashed, and
 * required alongside the account password.
 */

const COMMON_PASSWORDS = new Set([
  "password",
  "password123",
  "123456789012",
  "qwertyuiop12",
  "administrator",
  "unheardindia",
  "letmein12345",
  "changeme1234",
]);

export interface PasswordCheck {
  ok: boolean;
  problems: string[];
}

export function checkPasswordPolicy(password: string, username = ""): PasswordCheck {
  const problems: string[] = [];
  if (password.length < 14) problems.push("Use at least 14 characters.");
  if (!/[a-z]/.test(password)) problems.push("Include a lowercase letter.");
  if (!/[A-Z]/.test(password)) problems.push("Include an uppercase letter.");
  if (!/\d/.test(password)) problems.push("Include a number.");
  if (!/[^A-Za-z0-9]/.test(password)) problems.push("Include a symbol.");
  if (COMMON_PASSWORDS.has(password.toLowerCase())) problems.push("This password is too common.");
  if (username && password.toLowerCase().includes(username.toLowerCase())) {
    problems.push("Do not include the username.");
  }
  return { ok: problems.length === 0, problems };
}

export async function hasAnyAdmin(): Promise<boolean> {
  const db = await getDatabase();
  const rows = await db.select({ id: adminUsers.id }).from(adminUsers).limit(1);
  return rows.length > 0;
}

export interface BootstrapResult {
  ok: boolean;
  message: string;
  userId?: string;
}

/**
 * One-time owner bootstrap. Requires the out-of-band ADMIN_BOOTSTRAP_TOKEN and
 * is refused once any administrator exists, so the route cannot be re-used to
 * create a second owner.
 */
export async function bootstrapOwner(input: {
  token: string;
  username: string;
  displayName: string;
  email?: string;
  password: string;
}): Promise<BootstrapResult> {
  if (!config.bootstrapToken) {
    return { ok: false, message: "Bootstrap is disabled: ADMIN_BOOTSTRAP_TOKEN is not configured." };
  }
  if (!constantTimeEqual(input.token, config.bootstrapToken)) {
    logger.warn("admin.bootstrap.bad_token");
    return { ok: false, message: "Invalid bootstrap token." };
  }
  if (await hasAnyAdmin()) {
    return { ok: false, message: "Bootstrap is already complete. Sign in instead." };
  }
  const username = input.username.trim().toLowerCase();
  if (!/^[a-z0-9._-]{4,40}$/.test(username)) {
    return { ok: false, message: "Username must be 4–40 characters: letters, numbers, dot, dash or underscore." };
  }
  const policy = checkPasswordPolicy(input.password, username);
  if (!policy.ok) return { ok: false, message: policy.problems.join(" ") };
  if (!input.displayName.trim()) return { ok: false, message: "A display name is required." };

  const db = await getDatabase();
  const [created] = await db
    .insert(adminUsers)
    .values({
      username,
      displayName: input.displayName.trim().slice(0, 120),
      email: input.email?.trim() || null,
      passwordHash: await hashPassword(input.password),
      role: "owner",
      isActive: true,
    })
    .returning({ id: adminUsers.id });

  await writeAudit({
    actorType: "system",
    actorLabel: "bootstrap",
    action: "admin.bootstrap_owner",
    targetType: "admin_user",
    targetId: created.id,
    outcome: "success",
  });
  logger.info("admin.bootstrap.complete", { username });
  return { ok: true, message: "Owner account created. Enrol an authenticator to continue.", userId: created.id };
}

export type LoginOutcome =
  | { status: "invalid" }
  | { status: "locked"; retryAfterMinutes: number }
  | { status: "rate_limited"; retryAfterSeconds: number }
  | { status: "mfa_required"; userId: string }
  | { status: "mfa_setup_required"; userId: string };

/** Generic failure is returned for every bad-credential case (no enumeration). */
export async function verifyCredentials(
  username: string,
  password: string,
  ip: string,
): Promise<LoginOutcome> {
  const limit = await checkRateLimit(`admin-login:${ip}`, { limit: 10, windowSeconds: 600 });
  if (!limit.allowed) return { status: "rate_limited", retryAfterSeconds: limit.retryAfter };

  const db = await getDatabase();
  const normalised = username.trim().toLowerCase();
  const rows = await db.select().from(adminUsers).where(eq(adminUsers.username, normalised)).limit(1);
  const user = rows[0];

  if (!user || !user.isActive) {
    // Spend comparable time to reduce timing-based enumeration.
    await verifyPassword("$argon2id$v=19$m=19456,t=2,p=1$c2FsdHNhbHRzYWx0c2E$0000000000000000000000000000000000000000000", password);
    logger.warn("admin.login.failed", { reason: "unknown_or_inactive" });
    return { status: "invalid" };
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return { status: "locked", retryAfterMinutes: Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000) };
  }

  const passwordOk = await verifyPassword(user.passwordHash, password);
  if (!passwordOk) {
    const failures = user.failedLoginCount + 1;
    await db
      .update(adminUsers)
      .set({
        failedLoginCount: failures,
        lockedUntil: failures >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null,
      })
      .where(eq(adminUsers.id, user.id));
    logger.warn("admin.login.failed", { reason: "bad_password", failures });
    return { status: "invalid" };
  }

  await db.update(adminUsers).set({ failedLoginCount: 0, lockedUntil: null }).where(eq(adminUsers.id, user.id));
  return user.totpConfirmedAt ? { status: "mfa_required", userId: user.id } : { status: "mfa_setup_required", userId: user.id };
}

export interface EnrolmentStart {
  secret: string;
  uri: string;
}

/** Begin TOTP enrolment. The secret is encrypted at rest before it is stored. */
export async function startTotpEnrolment(userId: string): Promise<EnrolmentStart> {
  if (!isEncryptionConfigured()) {
    throw new Error("APP_ENCRYPTION_KEY is not configured; MFA enrolment is disabled.");
  }
  const db = await getDatabase();
  const rows = await db.select({ username: adminUsers.username, totpConfirmedAt: adminUsers.totpConfirmedAt }).from(adminUsers).where(eq(adminUsers.id, userId)).limit(1);
  const user = rows[0];
  if (!user) throw new Error("Unknown user");
  if (user.totpConfirmedAt) throw new Error("An authenticator is already enrolled for this account.");

  const secret = generateTotpSecret();
  await db.update(adminUsers).set({ totpSecretEnc: encryptSecret(secret), totpConfirmedAt: null }).where(eq(adminUsers.id, userId));
  return { secret, uri: otpauthUri({ secret, account: user.username, issuer: "Unheard India" }) };
}

/** Pending (unconfirmed) enrolment, so a page reload does not invalidate the scanned QR. */
export async function getPendingEnrolment(userId: string): Promise<EnrolmentStart | null> {
  const db = await getDatabase();
  const rows = await db
    .select({ secretEnc: adminUsers.totpSecretEnc, confirmedAt: adminUsers.totpConfirmedAt, username: adminUsers.username })
    .from(adminUsers)
    .where(eq(adminUsers.id, userId))
    .limit(1);
  const row = rows[0];
  if (!row?.secretEnc || row.confirmedAt) return null;
  try {
    const secret = decryptSecret(row.secretEnc);
    return { secret, uri: otpauthUri({ secret, account: row.username, issuer: "Unheard India" }) };
  } catch {
    return null;
  }
}

export async function confirmTotpEnrolment(
  userId: string,
  code: string,
): Promise<{ ok: boolean; message: string; recoveryCodes?: string[] }> {
  const db = await getDatabase();
  const rows = await db.select({ totpSecretEnc: adminUsers.totpSecretEnc }).from(adminUsers).where(eq(adminUsers.id, userId)).limit(1);
  const encrypted = rows[0]?.totpSecretEnc;
  if (!encrypted) return { ok: false, message: "No enrolment in progress. Start again." };

  let secret: string;
  try {
    secret = decryptSecret(encrypted);
  } catch {
    return { ok: false, message: "The enrolment secret could not be decrypted. Contact the security owner." };
  }

  const verification = verifyTotp(secret, code, { window: 1 });
  if (!verification.valid) return { ok: false, message: "That code is not valid. Codes rotate every 30 seconds." };

  const codes = generateRecoveryCodes(8);
  await db.update(adminUsers).set({ totpConfirmedAt: new Date(), totpLastCounter: verification.counter ?? null }).where(eq(adminUsers.id, userId));
  await db.delete(adminRecoveryCodes).where(eq(adminRecoveryCodes.userId, userId));
  for (const code of codes) {
    await db.insert(adminRecoveryCodes).values({ userId, codeHash: await hashPassword(code) });
  }
  await writeAudit({
    actorType: "admin",
    actorId: userId,
    action: "admin.mfa.enrolled",
    targetType: "admin_user",
    targetId: userId,
  });
  return { ok: true, message: "Authenticator enrolled.", recoveryCodes: codes };
}

/** Verify a TOTP code for sign-in, rejecting reuse of a time step. */
export async function verifyLoginTotp(userId: string, code: string): Promise<boolean> {
  const db = await getDatabase();
  const rows = await db.select({ totpSecretEnc: adminUsers.totpSecretEnc, lastCounter: adminUsers.totpLastCounter }).from(adminUsers).where(eq(adminUsers.id, userId)).limit(1);
  const row = rows[0];
  if (!row?.totpSecretEnc) return false;

  let secret: string;
  try {
    secret = decryptSecret(row.totpSecretEnc);
  } catch {
    return false;
  }

  const verification = verifyTotp(secret, code, { window: 1, lastCounter: row.lastCounter });
  if (!verification.valid || !verification.counter) {
    logger.warn("admin.mfa.failed", { reason: verification.reason });
    return false;
  }
  await db.update(adminUsers).set({ totpLastCounter: verification.counter }).where(eq(adminUsers.id, userId));
  return true;
}

/** Single-use recovery code path. Requires the account password as well. */
export async function verifyRecoveryCode(userId: string, code: string): Promise<boolean> {
  const db = await getDatabase();
  const rows = await db
    .select({ id: adminRecoveryCodes.id, codeHash: adminRecoveryCodes.codeHash })
    .from(adminRecoveryCodes)
    .where(and(eq(adminRecoveryCodes.userId, userId), isNull(adminRecoveryCodes.usedAt)));
  for (const row of rows) {
    if (await verifyPassword(row.codeHash, code.trim().toLowerCase())) {
      await db.update(adminRecoveryCodes).set({ usedAt: new Date() }).where(eq(adminRecoveryCodes.id, row.id));
      await writeAudit({
        actorType: "admin",
        actorId: userId,
        action: "admin.mfa.recovery_used",
        targetType: "admin_user",
        targetId: userId,
        outcome: "success",
      });
      return true;
    }
  }
  return false;
}

export async function auditLoginEvent(
  userId: string | null,
  outcome: "success" | "failure",
  reason: string,
  ipHash: string | null,
): Promise<void> {
  await writeAudit({
    actorType: "admin",
    actorId: userId,
    action: "admin.login",
    outcome,
    metadata: { reason },
    ipHash,
  });
}

export async function ensureRecoveryCodesCount(userId: string): Promise<number> {
  const db = await getDatabase();
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(adminRecoveryCodes)
    .where(and(eq(adminRecoveryCodes.userId, userId), isNull(adminRecoveryCodes.usedAt)));
  return rows[0]?.count ?? 0;
}

export type { Role };
export { auditLog, totpCounter };
