import { NextResponse } from 'next/server';
import { getPublishedCaseById } from '@/server/dal';
import { generateCasePdf } from '@/server/pdf';

export const runtime = 'nodejs';

export async function GET(
  _req: Request,
  context: { params: Promise<{ caseId: string }> },
) {
  const { caseId } = await context.params;
  const record = await getPublishedCaseById(caseId);
  if (!record) {
    return NextResponse.json({ ok: false, error: 'Published record not found.' }, { status: 404 });
  }

  const pdfBytes = await generateCasePdf(record);
  const filename = `unheard-india-${record.caseId}.pdf`;

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
    },
  });
}
