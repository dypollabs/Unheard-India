import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { verify as argon2Verify, hash as argon2Hash } from '@node-rs/argon2';
import { generateSecret, generateURI, verifySync } from 'otplib';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { generateOpaqueToken, sha256Hex } from '@/lib/security';
import type { AdminRoleName, PermissionKey } from '@/lib/types';

export const SESSION_COOKIE_NAME = 'ui_admin_session';
export const CSRF_COOKIE_NAME = 'ui_admin_csrf';
const SESSION_TTL_HOURS = 12;

export const ROLE_PERMISSION_MATRIX: Record<AdminRoleName, PermissionKey[]> = {
  owner: [
    'cases:read', 'cases:write', 'cases:review', 'cases:publish',
    'entities:write', 'sources:write', 'submissions:read', 'submissions:moderate',
    'exports:manage', 'settings:manage', 'mcp:manage', 'users:manage',
    'security:manage', 'audit:read',
  ],
  administrator: [
    'cases:read', 'cases:write', 'cases:review', 'cases:publish',
    'entities:write', 'sources:write', 'submissions:read', 'submissions:moderate',
    'exports:manage', 'settings:manage', 'mcp:manage', 'audit:read',
  ],
  editor: [
    'cases:read', 'cases:write', 'cases:review', 'cases:publish',
    'entities:write', 'sources:write', 'submissions:read', 'submissions:moderate',
    'exports:manage',
  ],
  researcher: ['cases:read', 'cases:write', 'entities:write', 'sources:write'],
  reviewer: ['cases:read', 'cases:review', 'submissions:read'],
  auditor: ['cases:read', 'audit:read'],
};

function getEncryptionKey(): Buffer {
  const secret = process.env.APP_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('APP_SECRET (16+ chars) is required for MFA secret encryption.');
  }
  return createHash('sha256').update(secret).digest();
}

export function encryptSecret(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptSecret(encoded: string): string {
  const parts = encoded.split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    throw new Error('Invalid encrypted secret format.');
  }
  const key = getEncryptionKey();
  const iv = Buffer.from(parts[0], 'base64url');
  const tag = Buffer.from(parts[1], 'base64url');
  const ciphertext = Buffer.from(parts[2], 'base64url');
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

export async function hashPassword(password: string): Promise<string> {
  return argon2Hash(password, { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 });
}

export async function verifyPassword(hashValue: string, candidate: string): Promise<boolean> {
  try {
    return await argon2Verify(hashValue, candidate);
  } catch {
    return false;
  }
}

export function createTotpProvisioning(username: string): { secret: string; otpauthUri: string } {
  const secret = generateSecret();
  const otpauthUri = generateURI({
    label: username,
    issuer: 'Unheard India',
    secret,
  });
  return { secret, otpauthUri };
}

export function verifyTotpCode(secret: string, token: string): boolean {
  const clean = token.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(clean)) return false;
  try {
    const res = verifySync({ token: clean, secret });
    return res.valid;
  } catch {
    return false;
  }
}

export function generateRecoveryCodes(count = 8): { plaintext: string[]; hashes: string[] } {
  const plaintext: string[] = [];
  const hashes: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const partA = randomBytes(3).toString('hex').toUpperCase();
    const partB = randomBytes(3).toString('hex').toUpperCase();
    const code = `${partA}-${partB}`;
    plaintext.push(code);
    hashes.push(sha256Hex(code));
  }
  return { plaintext, hashes };
}

export interface AuthenticatedAdmin {
  userId: string;
  username: string;
  displayName: string;
  isOwner: boolean;
  mfaEnabled: boolean;
  mfaVerified: boolean;
  sessionId: string;
  roles: AdminRoleName[];
  permissions: PermissionKey[];
}

export async function createAdminSession(userId: string, mfaVerified: boolean, ipHash: string | null, userAgent: string | null) {
  const db = getDb();
  if (!db) throw new Error('Database is not configured.');
  const token = generateOpaqueToken(32);
  const csrfToken = generateOpaqueToken(24);
  const sessionId = `ses_${randomUUID()}`;
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 3600 * 1000);

  await db.insert(schema.adminSessions).values({
    id: sessionId,
    userId,
    tokenHash: sha256Hex(token),
    mfaVerified,
    reauthenticatedAt: mfaVerified ? new Date() : null,
    csrfTokenHash: sha256Hex(csrfToken),
    ipHash,
    userAgent: userAgent?.slice(0, 250) ?? null,
    expiresAt,
  });

  const cookieStore = await cookies();
  const secure = process.env.NODE_ENV === 'production';
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });
  cookieStore.set(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure,
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });

  return { sessionId, csrfToken, expiresAt };
}

export async function getCurrentAdmin(): Promise<AuthenticatedAdmin | null> {
  const db = getDb();
  if (!db) return null;

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = sha256Hex(rawToken);
  const sessions = await db
    .select()
    .from(schema.adminSessions)
    .where(
      and(
        eq(schema.adminSessions.tokenHash, tokenHash),
        isNull(schema.adminSessions.revokedAt),
        gt(schema.adminSessions.expiresAt, new Date()),
      ),
    )
    .limit(1);

  const session = sessions[0];
  if (!session) return null;

  const users = await db
    .select()
    .from(schema.adminUsers)
    .where(and(eq(schema.adminUsers.id, session.userId), eq(schema.adminUsers.isActive, true)))
    .limit(1);
  const user = users[0];
  if (!user) return null;

  const userRolesRows = await db
    .select({ roleId: schema.adminUserRoles.roleId })
    .from(schema.adminUserRoles)
    .where(eq(schema.adminUserRoles.userId, user.id));
  const roleRows = await db.select().from(schema.roles);
  const roleNameById = new Map(roleRows.map((r) => [r.id, r.name as AdminRoleName]));

  const assignedRoles: AdminRoleName[] = user.isOwner
    ? ['owner']
    : userRolesRows
        .map((ur) => roleNameById.get(ur.roleId))
        .filter((r): r is AdminRoleName => Boolean(r));

  const permSet = new Set<PermissionKey>();
  for (const role of assignedRoles) {
    for (const perm of ROLE_PERMISSION_MATRIX[role] ?? []) {
      permSet.add(perm);
    }
  }

  return {
    userId: user.id,
    username: user.username,
    displayName: user.displayName,
    isOwner: user.isOwner,
    mfaEnabled: user.mfaEnabled,
    mfaVerified: session.mfaVerified,
    sessionId: session.id,
    roles: assignedRoles,
    permissions: Array.from(permSet),
  };
}

export async function requireAdmin(requiredPermission?: PermissionKey): Promise<AuthenticatedAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    throw new Error('UNAUTHORIZED');
  }
  if (!admin.mfaEnabled || !admin.mfaVerified) {
    throw new Error('MFA_REQUIRED');
  }
  if (requiredPermission && !admin.permissions.includes(requiredPermission)) {
    throw new Error('FORBIDDEN');
  }
  return admin;
}

export function verifyCsrfOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (!origin || !host) return false;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === host;
  } catch {
    return false;
  }
}

export async function recordAuditEvent(entry: {
  actorId: string;
  actorType: 'human_admin' | 'oauth_client' | 'api_key_client' | 'system_job';
  clientId?: string | null;
  action: string;
  targetEntity: string;
  targetId?: string | null;
  outcome: 'success' | 'denied' | 'queued_approval' | 'failed';
  approvalId?: string | null;
  summary?: Record<string, unknown>;
  ipHash?: string | null;
  userAgent?: string | null;
}): Promise<void> {
  const db = getDb();
  if (!db) return;
  await db.insert(schema.auditEvents).values({
    correlationId: randomUUID(),
    actorId: entry.actorId,
    actorType: entry.actorType,
    clientId: entry.clientId ?? null,
    action: entry.action,
    targetEntity: entry.targetEntity,
    targetId: entry.targetId ?? null,
    outcome: entry.outcome,
    approvalId: entry.approvalId ?? null,
    summaryJson: entry.summary ?? {},
    ipHash: entry.ipHash ?? null,
    userAgent: entry.userAgent?.slice(0, 200) ?? null,
  });
}
