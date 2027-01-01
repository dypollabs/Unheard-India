import { NextResponse } from 'next/server';
import { getPublishedCaseById } from '@/server/dal';
import { escapeCsvCell } from '@/lib/security';

export async function GET(
  request: Request,
  context: { params: Promise<{ caseId: string }> },
) {
  const { caseId } = await context.params;
  const record = await getPublishedCaseById(caseId);
  if (!record) {
    return NextResponse.json({ ok: false, error: 'Published record not found.' }, { status: 404 });
  }

  const url = new URL(request.url);
  const format = url.searchParams.get('format') === 'csv' ? 'csv' : 'json';

  if (format === 'csv') {
    const headers = ['caseId', 'eventId', 'displayDate', 'branchKey', 'claimType', 'title', 'summary', 'location'];
    const rows = record.timeline.map((ev) => [
      record.caseId,
      ev.id,
      ev.displayDate,
      ev.branchKey,
      ev.claimType,
      ev.title.en,
      ev.summary.en,
      ev.locationLabel ?? '',
    ]);
    const csv = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\n');

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="unheard-india-${record.caseId}-timeline.csv"`,
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  // Only public redacted DTO fields are exported
  return new NextResponse(
    JSON.stringify(
      {
        schemaVersion: '1.0',
        exportedAt: new Date().toISOString(),
        isDemoFixture: record.isDemoFixture,
        redactionNote: 'Public record export. Excludes private submissions, admin identities, secrets, and internal priority scores.',
        case: record,
      },
      null,
      2,
    ),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="unheard-india-${record.caseId}.json"`,
        'X-Content-Type-Options': 'nosniff',
      },
    },
  );
}
