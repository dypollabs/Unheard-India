import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { sha256Hex } from '@/lib/security';

export async function POST(request: Request) {
  const db = getDb();
  if (!db) {
    return NextResponse.json({ error: 'temporarily_unavailable' }, { status: 503 });
  }
  const form = await request.formData();
  const token = String(form.get('token') ?? '');
  if (!token) {
    return NextResponse.json({ ok: true });
  }
  const tokenHash = sha256Hex(token);
  await db.update(schema.oauthAccessTokens).set({ revokedAt: new Date() }).where(eq(schema.oauthAccessTokens.tokenHash, tokenHash));
  await db.update(schema.oauthRefreshTokens).set({ revokedAt: new Date() }).where(eq(schema.oauthRefreshTokens.tokenHash, tokenHash));
  return NextResponse.json({ ok: true });
}
