import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { PublicCaseRecord } from '@/lib/types';
import { CLAIM_LABELS, STATUS_LABELS, formatCaseIdDisplay } from '@/lib/format';
import { renderQrPngBuffer } from './case-id';

function wrapText(text: string, maxChars: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (`${current} ${word}`.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Strips non-WinAnsi characters so standard PDF fonts never throw encoding errors. */
function pdfSafe(text: string): string {
  return text.replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
}

export async function generateCasePdf(record: PublicCaseRecord): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${record.caseId} — ${record.title.en}`);
  pdf.setAuthor('Unheard India');
  pdf.setSubject(`Public-interest archive dossier ${formatCaseIdDisplay(record.caseId)}`);

  const serif = await pdf.embedFont(StandardFonts.TimesRoman);
  const serifBold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const mono = await pdf.embedFont(StandardFonts.Courier);
  const sans = await pdf.embedFont(StandardFonts.Helvetica);
  const sansBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const paper = rgb(0.98, 0.969, 0.945);
  const ink = rgb(0.106, 0.098, 0.09);
  const muted = rgb(0.388, 0.349, 0.31);
  const saffron = rgb(0.647, 0.267, 0.059);
  const green = rgb(0.118, 0.376, 0.271);
  const rule = rgb(0.843, 0.8, 0.722);

  const width = 595.28; // A4
  const height = 841.89;
  const margin = 48;

  // Cover page
  const cover = pdf.addPage([width, height]);
  cover.drawRectangle({ x: 0, y: 0, width, height, color: paper });
  // Subtle tricolour thread at top
  cover.drawRectangle({ x: 0, y: height - 5, width: width / 3, height: 5, color: saffron });
  cover.drawRectangle({ x: width / 3, y: height - 5, width: width / 3, height: 5, color: paper });
  cover.drawRectangle({ x: (2 * width) / 3, y: height - 5, width: width / 3, height: 5, color: green });

  cover.drawText('UNHEARD INDIA', { x: margin, y: height - 86, size: 12, font: sansBold, color: saffron });
  cover.drawText('Public-interest investigative archive', { x: margin, y: height - 104, size: 10, font: sans, color: muted });
  cover.drawLine({ start: { x: margin, y: height - 122 }, end: { x: width - margin, y: height - 122 }, thickness: 0.75, color: rule });

  if (record.isDemoFixture) {
    cover.drawRectangle({ x: margin, y: height - 168, width: width - margin * 2, height: 26, color: rgb(0.965, 0.902, 0.843) });
    cover.drawText('ILLUSTRATIVE DEMO FIXTURE: Synthetic record generated for verification.', {
      x: margin + 10,
      y: height - 159,
      size: 9,
      font: sansBold,
      color: saffron,
    });
  }

  let cy = record.isDemoFixture ? height - 220 : height - 180;
  cover.drawText(formatCaseIdDisplay(record.caseId), { x: margin, y: cy, size: 13, font: mono, color: ink });
  cy -= 34;
  for (const line of wrapText(pdfSafe(record.title.en), 42)) {
    cover.drawText(line, { x: margin, y: cy, size: 22, font: serifBold, color: ink });
    cy -= 28;
  }
  cy -= 12;
  for (const line of wrapText(pdfSafe(record.shortDescription.en), 74)) {
    cover.drawText(line, { x: margin, y: cy, size: 11.5, font: serif, color: muted });
    cy -= 17;
  }

  cy -= 20;
  cover.drawLine({ start: { x: margin, y: cy }, end: { x: width - margin, y: cy }, thickness: 0.75, color: rule });
  cy -= 24;
  const metaRows: Array<[string, string]> = [
    ['Status', STATUS_LABELS[record.status].en],
    ['Sensitivity level', record.sensitivity.toUpperCase()],
    ['Year started', String(record.yearStarted)],
    ['Locations', record.locations.map((l) => `${l.name}, ${l.stateName}`).join(' | ') || 'Not specified'],
    ['Last updated', record.lastUpdatedAt.slice(0, 10)],
  ];
  for (const [k, v] of metaRows) {
    cover.drawText(pdfSafe(k), { x: margin, y: cy, size: 9, font: sansBold, color: muted });
    cover.drawText(pdfSafe(v), { x: margin + 130, y: cy, size: 10, font: sans, color: ink });
    cy -= 19;
  }

  // Immutable QR code
  const qrBuffer = await renderQrPngBuffer(record.qrPayload);
  const qrImage = await pdf.embedPng(qrBuffer);
  cover.drawImage(qrImage, { x: margin, y: 110, width: 104, height: 104 });
  cover.drawText('Immutable QR identity', { x: margin + 120, y: 196, size: 9.5, font: sansBold, color: ink });
  cover.drawText(pdfSafe(`Encodes permanent ID ${formatCaseIdDisplay(record.caseId)} and canonical URL.`), {
    x: margin + 120,
    y: 180,
    size: 8.5,
    font: sans,
    color: muted,
  });
  cover.drawText(pdfSafe(`Issued: ${record.qrIssuedAt.slice(0, 10)}`), {
    x: margin + 120,
    y: 165,
    size: 8.5,
    font: mono,
    color: muted,
  });
  cover.drawText('This report distinguishes verified facts, allegations, and disputed claims.', {
    x: margin + 120,
    y: 140,
    size: 8.5,
    font: sans,
    color: muted,
  });
  cover.drawText('Unheard India does not replace courts, investigators, or official records.', {
    x: margin + 120,
    y: 126,
    size: 8.5,
    font: sans,
    color: muted,
  });

  // Content pages
  let page = pdf.addPage([width, height]);
  let y = height - 64;
  const ensureSpace = (needed: number) => {
    if (y - needed < 64) {
      page = pdf.addPage([width, height]);
      y = height - 64;
    }
  };
  const writeHeading = (text: string) => {
    ensureSpace(34);
    page.drawText(pdfSafe(text), { x: margin, y, size: 14, font: serifBold, color: ink });
    y -= 6;
    page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 0.6, color: rule });
    y -= 18;
  };
  const writeParagraph = (text: string, size = 10, color = ink, font = serif) => {
    for (const line of wrapText(pdfSafe(text), 84)) {
      ensureSpace(16);
      page.drawText(line, { x: margin, y, size, font, color });
      y -= size * 1.45;
    }
    y -= 6;
  };

  writeHeading('1. Case Overview & Scope');
  writeParagraph(record.overview.en);
  writeParagraph(`Limitations: ${record.limitationsNote.en}`, 9.5, muted, sans);

  writeHeading('2. Key Facts & Claim Classifications');
  for (const fact of record.keyFacts) {
    ensureSpace(32);
    const refTag = fact.sourceRef ? ` [${fact.sourceRef}]` : '';
    writeParagraph(`${fact.label.en}: ${fact.value.en} (${CLAIM_LABELS[fact.claimType].en})${refTag}`, 9.5, ink, sans);
  }

  writeHeading('3. Timeline & Parallel Branches');
  for (const ev of record.timeline) {
    ensureSpace(50);
    page.drawText(pdfSafe(`${ev.displayDate}  |  Branch: ${ev.branchKey}  |  ${CLAIM_LABELS[ev.claimType].en}`), {
      x: margin,
      y,
      size: 8.5,
      font: mono,
      color: saffron,
    });
    y -= 14;
    page.drawText(pdfSafe(ev.title.en), { x: margin, y, size: 10.5, font: sansBold, color: ink });
    y -= 14;
    writeParagraph(ev.summary.en, 9.5, muted, sans);
  }

  writeHeading('4. Numbered References');
  for (const src of record.sources) {
    ensureSpace(36);
    writeParagraph(
      `[${src.citationNumber}] ${src.title} — ${src.publisher} (${src.credibility.replaceAll('_', ' ')}) ${src.url ?? ''}`,
      9,
      ink,
      sans,
    );
  }

  writeHeading('5. Credits & Attribution');
  writeParagraph(
    record.credits.length > 0
      ? record.credits.map((c) => `${c.role}: ${c.label}`).join('; ')
      : 'Unheard India Editorial Desk',
    9.5,
    muted,
    sans,
  );

  // Page headers and footers across all pages
  const allPages = pdf.getPages();
  allPages.forEach((p, idx) => {
    if (idx > 0) {
      p.drawText(pdfSafe(`Unheard India  |  ${formatCaseIdDisplay(record.caseId)}`), {
        x: margin,
        y: height - 30,
        size: 8,
        font: mono,
        color: muted,
      });
    }
    p.drawLine({ start: { x: margin, y: 42 }, end: { x: width - margin, y: 42 }, thickness: 0.5, color: rule });
    p.drawText(pdfSafe(`Page ${idx + 1} of ${allPages.length}`), {
      x: width - margin - 62,
      y: 28,
      size: 8,
      font: sans,
      color: muted,
    });
    p.drawText(pdfSafe(`Generated ${new Date().toISOString().slice(0, 10)}`), {
      x: margin,
      y: 28,
      size: 8,
      font: mono,
      color: muted,
    });
  });

  return pdf.save();
}
