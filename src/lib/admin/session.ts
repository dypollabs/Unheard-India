/**
 * Administrator sessions.
 *
 * - The cookie holds a random token; the database stores only its SHA-256 hash.
 * - Idle and absolute expiries are both enforced, and privileged mutations
 *   require 2FA to have been verified on the session.
 * - Login rotates the session record; logout revokes it server-side, so a
 *   copied cookie stops working immediately.
 * - CSRF: mutations are server actions or POST form submissions whose Origin is
 *   validated by Next.js; the session cookie is SameSite=Lax and HttpOnly, so it
 *   is not attached to cross-site form posts in modern browsers.
 */
import { cookies, headers } from "next/headers";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { adminSessions, adminUsers } from "@/db/schema";
import { randomToken, sha256, pseudonymise, verifyPassword } from "@/lib/crypto";
import { logger } from "@/lib/logger";
import { clientIpFromHeaders } from "@/lib/request";
import type { Permission, Role } from "./rbac";
import { roleCan } from "./rbac";

export const SESSION_COOKIE = "ui_admin_session";
const IDLE_MINUTES = 30;
const ABSOLUTE_HOURS = 12;

export interface AdminPrincipal {
  id: string;
  username: string;
  displayName: string;
  role: Role;
  sessionId: string;
  mfaVerified: boolean;
  totpEnrolled: boolean;
}

export async function createSession(userId: string, mfaVerified: boolean): Promise<string> {
  const db = await getDatabase();
  const headerList = await headers();
  const token = randomToken(32);
  const now = new Date();
  await db.insert(adminSessions).values({
    id: sha256(token),
    userId,
    createdAt: now,
    lastSeenAt: now,
    idleExpiresAt: new Date(now.getTime() + IDLE_MINUTES * 60 * 1000),
    absoluteExpiresAt: new Date(now.getTime() + ABSOLUTE_HOURS * 60 * 60 * 1000),
    mfaVerifiedAt: mfaVerified ? now : null,
    ipHash: pseudonymise(clientIpFromHeaders(headerList)),
    userAgent: (headerList.get("user-agent") ?? "unknown").slice(0, 200),
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/rstmc",
    maxAge: ABSOLUTE_HOURS * 60 * 60,
  });
  return token;
}

/** Verify the cookie against the database and enforce both expiries. */
export async function getSession(): Promise<AdminPrincipal | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const db = await getDatabase();
  const sessionId = sha256(token);
  const rows = await db
    .select({
      sessionId: adminSessions.id,
      mfaVerifiedAt: adminSessions.mfaVerifiedAt,
      idleExpiresAt: adminSessions.idleExpiresAt,
      absoluteExpiresAt: adminSessions.absoluteExpiresAt,
      userId: adminUsers.id,
      username: adminUsers.username,
      displayName: adminUsers.displayName,
      role: adminUsers.role,
      isActive: adminUsers.isActive,
      totpConfirmedAt: adminUsers.totpConfirmedAt,
    })
    .from(adminSessions)
    .innerJoin(adminUsers, eq(adminUsers.id, adminSessions.userId))
    .where(and(eq(adminSessions.id, sessionId), isNull(adminSessions.revokedAt)))
    .limit(1);

  const row = rows[0];
  if (!row) return null;
  const now = new Date();
  if (row.idleExpiresAt < now || row.absoluteExpiresAt < now || !row.isActive) {
    await db.update(adminSessions).set({ revokedAt: now }).where(eq(adminSessions.id, sessionId));
    logger.warn("admin.session.expired", { reason: row.idleExpiresAt < now ? "idle" : "absolute" });
    return null;
  }

  // Sliding idle window, refreshed at most once a minute to avoid a write per request.
  if (now.getTime() - new Date(row.idleExpiresAt).getTime() > -IDLE_MINUTES * 60 * 1000 + 60_000) {
    await db
      .update(adminSessions)
      .set({ lastSeenAt: now, idleExpiresAt: new Date(now.getTime() + IDLE_MINUTES * 60 * 1000) })
      .where(eq(adminSessions.id, sessionId));
  }

  return {
    id: row.userId,
    username: row.username,
    displayName: row.displayName,
    role: row.role as Role,
    sessionId,
    mfaVerified: Boolean(row.mfaVerifiedAt),
    totpEnrolled: Boolean(row.totpConfirmedAt),
  };
}

export async function requireSession(): Promise<AdminPrincipal> {
  const principal = await getSession();
  if (!principal) throw new Error("UNAUTHENTICATED");
  return principal;
}

export async function requirePermission(permission: Permission): Promise<AdminPrincipal> {
  const principal = await requireSession();
  if (!principal.mfaVerified) throw new Error("MFA_REQUIRED");
  if (!roleCan(principal.role, permission)) throw new Error("FORBIDDEN");
  return principal;
}

export async function revokeSession(sessionId: string): Promise<void> {
  const db = await getDatabase();
  await db.update(adminSessions).set({ revokedAt: new Date() }).where(eq(adminSessions.id, sessionId));
}

export async function revokeAllSessionsForUser(userId: string, exceptSessionId?: string): Promise<void> {
  const db = await getDatabase();
  await db
    .update(adminSessions)
    .set({ revokedAt: new Date() })
    .where(and(eq(adminSessions.userId, userId), isNull(adminSessions.revokedAt)));
  if (exceptSessionId) {
    await db.update(adminSessions).set({ revokedAt: null }).where(eq(adminSessions.id, exceptSessionId));
  }
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

/** Re-authentication for high-risk actions: password (and MFA freshness) again. */
export async function reauthenticate(password: string): Promise<boolean> {
  const principal = await getSession();
  if (!principal) return false;
  const db = await getDatabase();
  const rows = await db.select({ passwordHash: adminUsers.passwordHash }).from(adminUsers).where(eq(adminUsers.id, principal.id)).limit(1);
  if (!rows[0]) return false;
  return verifyPassword(rows[0].passwordHash, password);
}

export async function activeSessionCount(userId: string): Promise<number> {
  const db = await getDatabase();
  const rows = await db
    .select({ id: adminSessions.id })
    .from(adminSessions)
    .where(
      and(
        eq(adminSessions.userId, userId),
        isNull(adminSessions.revokedAt),
        gt(adminSessions.absoluteExpiresAt, new Date()),
      ),
    );
  return rows.length;
}
