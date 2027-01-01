import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, schema } from '@/db';
import {
  createAdminSession,
  decryptSecret,
  recordAuditEvent,
  verifyCsrfOrigin,
  verifyPassword,
  verifyTotpCode,
} from '@/server/auth';
import { hashIpForLogs } from '@/lib/security';

const LoginSchema = z.object({
  username: z.string().min(2).max(80),
  password: z.string().min(1).max(200),
  totpCode: z.string().max(12).optional(),
});

const GENERIC_ERROR = 'Invalid credentials or authenticator code.';

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ ok: false, error: 'Cross-origin request rejected.' }, { status: 403 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json(
      { ok: false, error: 'Database is not configured (DATABASE_URL missing). Run bootstrap-owner after configuring Neon PostgreSQL.' },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: GENERIC_ERROR }, { status: 401 });
  }

  const username = parsed.data.username.trim().toLowerCase();
  const ipHash = hashIpForLogs(request.headers.get('x-forwarded-for'));
  const userAgent = request.headers.get('user-agent');

  const users = await db.select().from(schema.adminUsers).where(eq(schema.adminUsers.username, username)).limit(1);
  const user = users[0];

  if (!user || !user.isActive) {
    await recordAuditEvent({
      actorId: 'unknown',
      actorType: 'human_admin',
      action: 'auth.login',
      targetEntity: 'admin_user',
      outcome: 'denied',
      summary: { reason: 'not_found_or_inactive' },
      ipHash,
      userAgent,
    });
    return NextResponse.json({ ok: false, error: GENERIC_ERROR }, { status: 401 });
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return NextResponse.json({ ok: false, error: 'Account temporarily locked after repeated failures. Try again later.' }, { status: 429 });
  }

  const validPw = await verifyPassword(user.passwordHash, parsed.data.password);
  if (!validPw) {
    const attempts = user.failedLoginAttempts + 1;
    const lockedUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
    await db
      .update(schema.adminUsers)
      .set({ failedLoginAttempts: attempts, lockedUntil })
      .where(eq(schema.adminUsers.id, user.id));
    await recordAuditEvent({
      actorId: user.id,
      actorType: 'human_admin',
      action: 'auth.login',
      targetEntity: 'admin_user',
      targetId: user.id,
      outcome: 'denied',
      summary: { attempts },
      ipHash,
      userAgent,
    });
    return NextResponse.json({ ok: false, error: GENERIC_ERROR }, { status: 401 });
  }

  // First login without enrolled MFA issues a limited pre-MFA session strictly for enrollment.
  if (!user.mfaEnabled || !user.mfaSecretEncrypted) {
    await createAdminSession(user.id, false, ipHash, userAgent);
    await db.update(schema.adminUsers).set({ failedLoginAttempts: 0, lockedUntil: null }).where(eq(schema.adminUsers.id, user.id));
    return NextResponse.json({ ok: true, mfaEnrollmentRequired: true });
  }

  const secret = decryptSecret(user.mfaSecretEncrypted);
  if (!parsed.data.totpCode || !verifyTotpCode(secret, parsed.data.totpCode)) {
    await recordAuditEvent({
      actorId: user.id,
      actorType: 'human_admin',
      action: 'auth.mfa_verify',
      targetEntity: 'admin_user',
      targetId: user.id,
      outcome: 'denied',
      ipHash,
      userAgent,
    });
    return NextResponse.json({ ok: false, error: GENERIC_ERROR }, { status: 401 });
  }

  await db.update(schema.adminUsers).set({ failedLoginAttempts: 0, lockedUntil: null }).where(eq(schema.adminUsers.id, user.id));
  await createAdminSession(user.id, true, ipHash, userAgent);
  await recordAuditEvent({
    actorId: user.id,
    actorType: 'human_admin',
    action: 'auth.login',
    targetEntity: 'admin_user',
    targetId: user.id,
    outcome: 'success',
    ipHash,
    userAgent,
  });

  return NextResponse.json({ ok: true, mfaEnrollmentRequired: false });
}
