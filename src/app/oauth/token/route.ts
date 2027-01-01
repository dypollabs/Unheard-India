import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { generateOpaqueToken, sha256Hex } from '@/lib/security';
import { verifyPkceS256 } from '@/server/mcp/policy';

export async function POST(request: Request) {
  const db = getDb();
  if (!db) {
    return NextResponse.json({ error: 'temporarily_unavailable', error_description: 'Database is not configured.' }, { status: 503 });
  }

  const form = await request.formData();
  const grantType = String(form.get('grant_type') ?? '');

  if (grantType === 'authorization_code') {
    const code = String(form.get('code') ?? '');
    const clientId = String(form.get('client_id') ?? '');
    const redirectUri = String(form.get('redirect_uri') ?? '');
    const codeVerifier = String(form.get('code_verifier') ?? '');

    if (!code || !clientId || !redirectUri || !codeVerifier) {
      return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
    }

    const codeHash = sha256Hex(code);
    const rows = await db
      .select()
      .from(schema.oauthAuthCodes)
      .where(and(eq(schema.oauthAuthCodes.codeHash, codeHash), isNull(schema.oauthAuthCodes.usedAt), gt(schema.oauthAuthCodes.expiresAt, new Date())))
      .limit(1);

    const record = rows[0];
    if (!record || record.clientId !== clientId || record.redirectUri !== redirectUri) {
      return NextResponse.json({ error: 'invalid_grant' }, { status: 400 });
    }

    if (!verifyPkceS256(codeVerifier, record.codeChallenge)) {
      return NextResponse.json({ error: 'invalid_grant', error_description: 'PKCE verification failed.' }, { status: 400 });
    }

    await db.update(schema.oauthAuthCodes).set({ usedAt: new Date() }).where(eq(schema.oauthAuthCodes.codeHash, codeHash));

    const accessToken = `ui_at_${generateOpaqueToken(32)}`;
    const refreshToken = `ui_rt_${generateOpaqueToken(32)}`;
    const accessId = `oat_${randomUUID()}`;
    const refreshId = `ort_${randomUUID()}`;
    const scopes = record.scope.split(' ').filter(Boolean);

    await db.insert(schema.oauthAccessTokens).values({
      id: accessId,
      tokenHash: sha256Hex(accessToken),
      clientId: record.clientId,
      userId: record.userId,
      scopes,
      resource: record.resource,
      expiresAt: new Date(Date.now() + 3600 * 1000),
    });

    await db.insert(schema.oauthRefreshTokens).values({
      id: refreshId,
      tokenHash: sha256Hex(refreshToken),
      accessTokenId: accessId,
      clientId: record.clientId,
      userId: record.userId,
      scopes,
      resource: record.resource,
      expiresAt: new Date(Date.now() + 30 * 24 * 3600 * 1000),
    });

    return NextResponse.json({
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: 3600,
      refresh_token: refreshToken,
      scope: scopes.join(' '),
    });
  }

  return NextResponse.json({ error: 'unsupported_grant_type' }, { status: 400 });
}
