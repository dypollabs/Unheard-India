import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb, schema } from '@/db';
import { hashIpForLogs, sanitizePlainText, validateSafeExternalUrl } from '@/lib/security';

const SubmissionSchema = z.object({
  submissionType: z.enum(['new_case', 'correction', 'document_link', 'timeline_evidence']),
  relatedCaseId: z.string().max(16).optional(),
  subject: z.string().min(5).max(160),
  summary: z.string().min(20).max(3000),
  externalLink: z.string().max(500).optional(),
  submitterContact: z.string().email().max(160).optional(),
  consentGiven: z.literal(true),
  rightsConfirmed: z.literal(true),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = SubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Please complete all required fields and consent confirmations.' },
      { status: 400 },
    );
  }

  const links: string[] = [];
  if (parsed.data.externalLink) {
    const check = validateSafeExternalUrl(parsed.data.externalLink);
    if (!check.ok) {
      return NextResponse.json({ ok: false, error: `External link rejected: ${check.reason}` }, { status: 400 });
    }
    links.push(check.url);
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Database is not configured yet (DATABASE_URL missing). Nothing was stored. Please configure Neon PostgreSQL to activate private submission intake.',
      },
      { status: 503 },
    );
  }

  const id = `sub_${randomUUID().slice(0, 8).toUpperCase()}`;
  const ipHash = hashIpForLogs(request.headers.get('x-forwarded-for'));

  await db.insert(schema.publicSubmissions).values({
    id,
    submissionType: parsed.data.submissionType,
    relatedCaseId: parsed.data.relatedCaseId ? parsed.data.relatedCaseId.replace(/^#/, '').toUpperCase() : null,
    subject: sanitizePlainText(parsed.data.subject, 160),
    summary: sanitizePlainText(parsed.data.summary, 3000),
    externalLinks: links,
    submitterContact: parsed.data.submitterContact ?? null,
    consentGiven: true,
    rightsConfirmed: true,
    moderationStatus: 'pending',
    ipHash,
  });

  await db.insert(schema.submissionModerationEvents).values({
    submissionId: id,
    actorId: 'public-submitter',
    action: 'received',
    note: 'Queued privately for editorial moderation.',
  });

  return NextResponse.json({ ok: true, id }, { status: 201 });
}
