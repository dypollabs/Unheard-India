import fs from "node:fs/promises";
import path from "node:path";
import QRCode from "qrcode";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import type { CaseDetail } from "./queries";
import { config } from "./env";
import { formatDate, paragraphs } from "./format";

/**
 * Case PDF export.
 *
 * Generated from the same published record the website renders — never a static
 * mock-up. The cover carries the case photograph, title, permanent Case ID and
 * the QR code for the issued identity payload. Internal data (priority score,
 * moderation notes, draft content) is not present in the input shape at all.
 *
 * Typography is restricted to the PDF standard fonts (WinAnsi), so Devanagari
 * cannot be embedded here. Hindi strings are replaced with a printed notice
 * rather than rendered as broken glyphs.
 */
const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 54;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

const INK = rgb(0.1, 0.1, 0.08);
const MUTED = rgb(0.42, 0.4, 0.35);
const RULE = rgb(0.85, 0.82, 0.75);
const ACCENT = rgb(0.72, 0.36, 0.07);
const PAPER = rgb(0.99, 0.98, 0.96);

/** WinAnsi-safe text. Non-encodable characters are dropped, never mangled. */
function safe(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2026]/g, "...")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "");
}

interface Ctx {
  doc: PDFDocument;
  body: PDFFont;
  bold: PDFFont;
  serif: PDFFont;
  serifBold: PDFFont;
  page: PDFPage;
  y: number;
  pageNumber: number;
  footerLeft: string;
  footerRight: string;
  generatedAt: string;
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const words = safe(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= width) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

function addPage(ctx: Ctx, options: { cover?: boolean } = {}) {
  const page = ctx.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  ctx.page = page;
  ctx.pageNumber += 1;
  ctx.y = PAGE_HEIGHT - MARGIN;

  if (options.cover) {
    page.drawRectangle({ x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT, color: PAPER });
    page.drawRectangle({ x: 0, y: PAGE_HEIGHT - 6, width: PAGE_WIDTH, height: 6, color: ACCENT });
  } else {
    page.drawLine({
      start: { x: MARGIN, y: PAGE_HEIGHT - MARGIN + 18 },
      end: { x: PAGE_WIDTH - MARGIN, y: PAGE_HEIGHT - MARGIN + 18 },
      thickness: 0.5,
      color: RULE,
    });
    page.drawText(safe(ctx.footerLeft), {
      x: MARGIN,
      y: PAGE_HEIGHT - MARGIN + 26,
      size: 7.5,
      font: ctx.bold,
      color: MUTED,
    });
    page.drawText("Unheard India", {
      x: PAGE_WIDTH - MARGIN - ctx.body.widthOfTextAtSize("Unheard India", 7.5),
      y: PAGE_HEIGHT - MARGIN + 26,
      size: 7.5,
      font: ctx.body,
      color: MUTED,
    });
  }
  return page;
}

function ensureSpace(ctx: Ctx, needed: number) {
  if (ctx.y - needed < MARGIN + 40) addPage(ctx);
}

function drawParagraphs(ctx: Ctx, text: string, size = 10, lineGap = 4.5) {
  for (const paragraph of paragraphs(safe(text))) {
    const lines = wrap(paragraph, ctx.body, size, CONTENT_WIDTH);
    for (const line of lines) {
      ensureSpace(ctx, size + lineGap);
      ctx.page.drawText(line, { x: MARGIN, y: ctx.y, size, font: ctx.body, color: INK });
      ctx.y -= size + lineGap;
    }
    ctx.y -= 5;
  }
}

function drawHeading(ctx: Ctx, text: string, size = 16) {
  ensureSpace(ctx, size + 26);
  ctx.y -= 6;
  ctx.page.drawText(safe(text), { x: MARGIN, y: ctx.y, size, font: ctx.serifBold, color: INK });
  ctx.y -= 6;
  ctx.page.drawLine({
    start: { x: MARGIN, y: ctx.y },
    end: { x: PAGE_WIDTH - MARGIN, y: ctx.y },
    thickness: 0.6,
    color: RULE,
  });
  ctx.y -= 16;
}

function drawKV(ctx: Ctx, label: string, value: string) {
  ensureSpace(ctx, 18);
  ctx.page.drawText(safe(label), { x: MARGIN, y: ctx.y, size: 8, font: ctx.bold, color: MUTED });
  const valueLines = wrap(value, ctx.body, 9.5, CONTENT_WIDTH - 132);
  ctx.page.drawText(valueLines[0] ?? "", { x: MARGIN + 132, y: ctx.y, size: 9.5, font: ctx.body, color: INK });
  ctx.y -= 13;
  for (const extra of valueLines.slice(1)) {
    ctx.page.drawText(extra, { x: MARGIN + 132, y: ctx.y, size: 9.5, font: ctx.body, color: INK });
    ctx.y -= 13;
  }
  ctx.y -= 2;
}

function confidenceLabel(state: string): string {
  return (
    {
      verified: "Verified / documented",
      reported: "Reported",
      alleged: "Alleged",
      disputed: "Disputed",
      unverified: "Unverified",
    }[state] ?? state
  );
}

async function embedCover(doc: PDFDocument, url: string | null): Promise<PDFImage | null> {
  if (!url) return null;
  try {
    const relative = url.startsWith("/") ? url.slice(1) : url;
    // Cover images ship with the build; tracing is scoped in next.config.ts.
    const filePath = path.join(/* turbopackIgnore: true */ process.cwd(), "public", relative);
    const bytes = await fs.readFile(filePath);
    return await doc.embedJpg(bytes);
  } catch {
    return null;
  }
}

export interface PdfResult {
  bytes: Uint8Array;
  generatedAt: string;
  version: number;
  byteSize: number;
}

export async function renderCasePdf(detail: CaseDetail): Promise<PdfResult> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${detail.titleEn} — ${detail.permanentId}`);
  doc.setAuthor("Unheard India");
  doc.setSubject(detail.summaryEn.slice(0, 200));
  doc.setKeywords(["Unheard India", detail.permanentId, detail.category?.nameEn ?? "archive"]);
  doc.setProducer("Unheard India export service");
  doc.setCreator("Unheard India");

  const generatedAt = new Date().toISOString();
  const canonicalUrl = `${config.siteUrl}${detail.identity?.canonicalUrlPath ?? `/case/${detail.permanentId.replace(/^#/, "")}`}`;

  const ctx: Ctx = {
    doc,
    body: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    serif: await doc.embedFont(StandardFonts.TimesRoman),
    serifBold: await doc.embedFont(StandardFonts.TimesRomanBold),
    page: null as unknown as PDFPage,
    y: 0,
    pageNumber: 0,
    footerLeft: `${detail.permanentId} · ${detail.titleEn}`.slice(0, 90),
    footerRight: canonicalUrl,
    generatedAt,
  };

  /* ---------------------------------------------------------------- cover */
  addPage(ctx, { cover: true });
  const coverPage = ctx.page;

  coverPage.drawText("UNHEARD INDIA", { x: MARGIN, y: PAGE_HEIGHT - 74, size: 11, font: ctx.bold, color: ACCENT });
  coverPage.drawText("CASE RECORD", { x: MARGIN, y: PAGE_HEIGHT - 92, size: 8, font: ctx.body, color: MUTED });

  const cover = await embedCover(doc, detail.coverImageUrl);
  const imageTop = PAGE_HEIGHT - 120;
  if (cover) {
    const maxWidth = CONTENT_WIDTH;
    const maxHeight = 250;
    const scale = Math.min(maxWidth / cover.width, maxHeight / cover.height);
    const width = cover.width * scale;
    const height = cover.height * scale;
    coverPage.drawImage(cover, { x: MARGIN, y: imageTop - height, width, height });
    coverPage.drawText(safe("Illustrative image supplied with the record; not documentary evidence."), {
      x: MARGIN,
      y: imageTop - height - 10,
      size: 6.8,
      font: ctx.body,
      color: MUTED,
    });
    ctx.y = imageTop - height - 28;
  } else {
    ctx.y = imageTop - 20;
  }

  const titleLines = wrap(detail.titleEn, ctx.serifBold, 24, CONTENT_WIDTH - 150);
  for (const line of titleLines) {
    coverPage.drawText(line, { x: MARGIN, y: ctx.y, size: 24, font: ctx.serifBold, color: INK });
    ctx.y -= 28;
  }

  coverPage.drawText(detail.permanentId, { x: MARGIN, y: ctx.y, size: 14, font: ctx.bold, color: ACCENT });
  ctx.y -= 24;

  const summaryLines = wrap(detail.summaryEn, ctx.body, 11, CONTENT_WIDTH - 150);
  for (const line of summaryLines.slice(0, 8)) {
    coverPage.drawText(line, { x: MARGIN, y: ctx.y, size: 11, font: ctx.body, color: INK });
    ctx.y -= 15;
  }
  ctx.y -= 8;

  // QR identity block (permament URL only — the issued payload).
  const identityPayload = detail.identity?.payload as { url?: string } | undefined;
  const qrTarget = identityPayload?.url ?? canonicalUrl;
  const qrDataUrl = await QRCode.toDataURL(qrTarget, { margin: 1, width: 240, errorCorrectionLevel: "M" });
  const qrBytes = Buffer.from(qrDataUrl.split(",")[1] ?? "", "base64");
  const qrImage = await doc.embedPng(qrBytes);
  const qrSize = 92;
  coverPage.drawImage(qrImage, { x: PAGE_WIDTH - MARGIN - qrSize, y: MARGIN + 108, width: qrSize, height: qrSize });
  coverPage.drawText("Permanent identity", {
    x: PAGE_WIDTH - MARGIN - qrSize,
    y: MARGIN + 200,
    size: 7.5,
    font: ctx.bold,
    color: MUTED,
  });
  coverPage.drawText(canonicalUrl.replace(/^https?:\/\//, ""), {
    x: PAGE_WIDTH - MARGIN - qrSize,
    y: MARGIN + 96,
    size: 6.2,
    font: ctx.body,
    color: MUTED,
  });

  const facts: [string, string][] = [
    ["Status", detail.status?.nameEn ?? "Not set"],
    ["Category", detail.category?.nameEn ?? "Uncategorised"],
    ["First documented", formatDate(detail.startedOn)],
    ["Latest documented", formatDate(detail.lastEventOn)],
    ["Published", formatDate(detail.publishedAt)],
    ["Last updated", formatDate(detail.lastEditorialUpdate)],
    ["Record version", `v${detail.version}`],
    ["Sensitivity", detail.sensitivity],
    ["Generated", generatedAt.slice(0, 19).replace("T", " ") + " UTC"],
  ];
  ctx.y = Math.max(ctx.y, MARGIN + 240);
  coverPage.drawLine({
    start: { x: MARGIN, y: ctx.y + 6 },
    end: { x: PAGE_WIDTH - MARGIN - 130, y: ctx.y + 6 },
    thickness: 0.5,
    color: RULE,
  });
  ctx.y -= 8;
  for (const [label, value] of facts) {
    coverPage.drawText(safe(label), { x: MARGIN, y: ctx.y, size: 7.5, font: ctx.bold, color: MUTED });
    coverPage.drawText(safe(value), { x: MARGIN + 100, y: ctx.y, size: 8.5, font: ctx.body, color: INK });
    ctx.y -= 12.5;
  }

  if (detail.isDemo) {
    coverPage.drawText("DEMONSTRATION RECORD - FICTIONAL CONTENT, NOT A REAL CASE", {
      x: MARGIN,
      y: MARGIN + 62,
      size: 8,
      font: ctx.bold,
      color: ACCENT,
    });
  }
  coverPage.drawText("Published by Unheard India. Generated from the published record; source rights remain with publishers.", {
    x: MARGIN,
    y: MARGIN + 44,
    size: 6.8,
    font: ctx.body,
    color: MUTED,
  });
  coverPage.drawText(`Case ID ${detail.permanentId} · ${canonicalUrl}`, {
    x: MARGIN,
    y: MARGIN + 32,
    size: 6.8,
    font: ctx.body,
    color: MUTED,
  });

  /* -------------------------------------------------------------- overview */
  addPage(ctx);
  drawHeading(ctx, "Overview", 18);
  drawParagraphs(ctx, detail.bodyEn ?? detail.summaryEn);
  if (detail.translationStatus === "verified" && detail.titleHi) {
    drawParagraphs(
      ctx,
      "A verified Hindi editorial version of this record exists on the website. This PDF uses the English text because the export uses standard PDF fonts, which cannot render Devanagari correctly.",
      8.5,
    );
  }

  drawHeading(ctx, "Key facts", 14);
  drawKV(ctx, "Permanent Case ID", detail.permanentId);
  drawKV(ctx, "Status", detail.status?.nameEn ?? "Not set");
  drawKV(ctx, "Sensitivity level", detail.sensitivity);
  drawKV(ctx, "Documented events", String(detail.events.length));
  drawKV(
    ctx,
    "Locations",
    detail.locations
      .map((location) => location.name)
      .slice(0, 8)
      .join(", ") || "Not recorded",
  );
  drawKV(ctx, "Sources cited", String(detail.sources.length));
  drawKV(ctx, "People named", detail.people.map((person) => `${person.name} (${person.claimStatus})`).join(", ") || "None recorded");

  /* -------------------------------------------------------------- timeline */
  drawHeading(ctx, "Documented timeline", 16);
  for (const event of detail.events) {
    const dateText = safe(event.dateLabel ?? formatDate(event.eventDate));
    ensureSpace(ctx, 54);
    ctx.page.drawText(`${dateText}`, { x: MARGIN, y: ctx.y, size: 8.5, font: ctx.bold, color: ACCENT });
    ctx.page.drawText(safe(confidenceLabel(event.confidence)), {
      x: MARGIN + 120,
      y: ctx.y,
      size: 7.5,
      font: ctx.body,
      color: MUTED,
    });
    ctx.y -= 12;
    const titleLines = wrap(event.title, ctx.bold, 11, CONTENT_WIDTH);
    for (const line of titleLines) {
      ensureSpace(ctx, 16);
      ctx.page.drawText(line, { x: MARGIN, y: ctx.y, size: 11, font: ctx.bold, color: INK });
      ctx.y -= 14;
    }
    for (const line of wrap(event.description, ctx.body, 9.5, CONTENT_WIDTH)) {
      ensureSpace(ctx, 14);
      ctx.page.drawText(line, { x: MARGIN, y: ctx.y, size: 9.5, font: ctx.body, color: INK });
      ctx.y -= 12.5;
    }
    if (event.citations.length) {
      ctx.page.drawText(
        safe(`Sources: ${event.citations.map((citation) => `[${citation.number}]`).join(" ")}`),
        { x: MARGIN, y: ctx.y, size: 8, font: ctx.body, color: MUTED },
      );
      ctx.y -= 12;
    }
    ctx.y -= 10;
  }

  /* ------------------------------------------------------------ references */
  drawHeading(ctx, "References", 16);
  for (const source of detail.sources) {
    ensureSpace(ctx, 40);
    const head = `[${source.number}] ${source.title}`;
    for (const line of wrap(head, ctx.bold, 9.5, CONTENT_WIDTH)) {
      ensureSpace(ctx, 14);
      ctx.page.drawText(line, { x: MARGIN, y: ctx.y, size: 9.5, font: ctx.bold, color: INK });
      ctx.y -= 12.5;
    }
    const meta = [
      source.sourceType.replace(/_/g, " "),
      source.credibility.replace(/_/g, " "),
      source.publisher,
      source.publishedOn ? `published ${formatDate(source.publishedOn)}` : null,
      source.accessedOn ? `accessed ${formatDate(source.accessedOn)}` : null,
    ]
      .filter(Boolean)
      .join(" · ");
    for (const line of wrap(meta, ctx.body, 8.5, CONTENT_WIDTH)) {
      ensureSpace(ctx, 12);
      ctx.page.drawText(line, { x: MARGIN, y: ctx.y, size: 8.5, font: ctx.body, color: MUTED });
      ctx.y -= 11;
    }
    if (source.url) {
      for (const line of wrap(safe(source.url), ctx.body, 8, CONTENT_WIDTH)) {
        ensureSpace(ctx, 11);
        ctx.page.drawText(line, { x: MARGIN, y: ctx.y, size: 8, font: ctx.body, color: ACCENT });
        ctx.y -= 10;
      }
    }
    ctx.y -= 6;
  }

  /* ------------------------------------------------------------- documents */
  if (detail.documents.length) {
    drawHeading(ctx, "Document index (metadata only)", 14);
    drawParagraphs(
      ctx,
      "The archive does not host or mirror documents. Each entry links to the original publisher.",
      8.5,
    );
    for (const document of detail.documents) {
      ensureSpace(ctx, 34);
      for (const line of wrap(document.title, ctx.bold, 9, CONTENT_WIDTH)) {
        ensureSpace(ctx, 12);
        ctx.page.drawText(line, { x: MARGIN, y: ctx.y, size: 9, font: ctx.bold, color: INK });
        ctx.y -= 11;
      }
      const meta = [document.docType.replace(/_/g, " "), document.issuingAuthority, formatDate(document.documentDate)].filter(Boolean).join(" · ");
      ctx.page.drawText(safe(meta), { x: MARGIN, y: ctx.y, size: 8, font: ctx.body, color: MUTED });
      ctx.y -= 10;
      ctx.page.drawText(safe(document.externalUrl), { x: MARGIN, y: ctx.y, size: 7.5, font: ctx.body, color: ACCENT });
      ctx.y -= 14;
    }
  }

  /* --------------------------------------------------- governance sections */
  if (detail.statusHistory.length) {
    drawHeading(ctx, "Status history", 14);
    for (const entry of detail.statusHistory) {
      ensureSpace(ctx, 26);
      ctx.page.drawText(safe(`${formatDate(entry.changedAt)} — ${entry.statusName}`), {
        x: MARGIN,
        y: ctx.y,
        size: 9,
        font: ctx.bold,
        color: INK,
      });
      ctx.y -= 11;
      for (const line of wrap(entry.explanation, ctx.body, 8.5, CONTENT_WIDTH)) {
        ensureSpace(ctx, 12);
        ctx.page.drawText(line, { x: MARGIN, y: ctx.y, size: 8.5, font: ctx.body, color: INK });
        ctx.y -= 10.5;
      }
      ctx.y -= 6;
    }
  }

  if (detail.changeLog.length) {
    drawHeading(ctx, "Public change log and corrections", 14);
    for (const entry of detail.changeLog) {
      ensureSpace(ctx, 26);
      ctx.page.drawText(safe(`${formatDate(entry.changedAt)} — ${entry.kind.replace(/_/g, " ")}`), {
        x: MARGIN,
        y: ctx.y,
        size: 9,
        font: ctx.bold,
        color: INK,
      });
      ctx.y -= 11;
      for (const line of wrap(entry.summary, ctx.body, 8.5, CONTENT_WIDTH)) {
        ensureSpace(ctx, 12);
        ctx.page.drawText(line, { x: MARGIN, y: ctx.y, size: 8.5, font: ctx.body, color: INK });
        ctx.y -= 10.5;
      }
      if (entry.correctionNote) {
        for (const line of wrap(`Correction note: ${entry.correctionNote}`, ctx.body, 8, CONTENT_WIDTH)) {
          ensureSpace(ctx, 11);
          ctx.page.drawText(line, { x: MARGIN, y: ctx.y, size: 8, font: ctx.body, color: MUTED });
          ctx.y -= 10;
        }
      }
      ctx.y -= 6;
    }
  }

  drawHeading(ctx, "Credits and attribution", 14);
  for (const credit of detail.credits) {
    drawKV(ctx, credit.role, credit.displayName);
  }
  drawKV(ctx, "Publishing authority", "Unheard India");
  drawKV(ctx, "Canonical record", canonicalUrl);
  drawKV(ctx, "Identity payload hash", detail.identity?.payloadHash ?? "not recorded");
  drawParagraphs(
    ctx,
    "This PDF was generated from the published record at the timestamp shown on the cover. If the website record has since been corrected or updated, the website version prevails. Source documents remain the property of their publishers and are not included in this file.",
    8.5,
  );

  // Page numbers, footers.
  const pages = doc.getPages();
  pages.forEach((page, index) => {
    if (index === 0) return;
    const label = `Page ${index + 1} of ${pages.length}`;
    page.drawText(label, {
      x: PAGE_WIDTH - MARGIN - ctx.body.widthOfTextAtSize(label, 7.5),
      y: 30,
      size: 7.5,
      font: ctx.body,
      color: MUTED,
    });
    page.drawText(`${detail.permanentId} · generated ${generatedAt.slice(0, 10)}`, {
      x: MARGIN,
      y: 30,
      size: 7.5,
      font: ctx.body,
      color: MUTED,
    });
  });

  const bytes = await doc.save();
  return {
    bytes,
    generatedAt,
    version: detail.version,
    byteSize: bytes.byteLength,
  };
}
