import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb, schema } from '@/db';
import { hashIpForLogs, sanitizePlainText } from '@/lib/security';

const ContactSchema = z.object({
  channel: z.enum(['corrections', 'submissions', 'media', 'general']),
  senderName: z.string().max(120).optional(),
  senderEmail: z.string().email().max(160).optional(),
  relatedCaseId: z.string().max(16).optional(),
  message: z.string().min(10).max(3000),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = ContactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Please provide a valid channel and message.' }, { status: 400 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Database is not configured yet (DATABASE_URL missing). Your message was not stored.',
      },
      { status: 503 },
    );
  }

  const id = `enq_${randomUUID().slice(0, 8).toUpperCase()}`;
  await db.insert(schema.contactEnquiries).values({
    id,
    channel: parsed.data.channel,
    senderName: parsed.data.senderName ? sanitizePlainText(parsed.data.senderName, 120) : null,
    senderEmail: parsed.data.senderEmail ?? null,
    relatedCaseId: parsed.data.relatedCaseId ? parsed.data.relatedCaseId.replace(/^#/, '').toUpperCase() : null,
    message: sanitizePlainText(parsed.data.message, 3000),
    ipHash: hashIpForLogs(request.headers.get('x-forwarded-for')),
  });

  return NextResponse.json({ ok: true, id }, { status: 201 });
}
