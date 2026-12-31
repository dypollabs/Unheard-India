/**
 * Case authoring service.
 *
 * All writes go through here so that identity issuance, versioning, search index
 * refresh and audit logging happen in exactly one place — whether the caller is
 * the admin panel or the Master MCP server. Nothing in this module accepts an
 * already-issued Case ID from a caller: IDs are generated internally.
 */
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { getDatabase, getRunner } from "@/db/client";
import {
  caseChangeLog,
  caseIdentities,
  caseLocations,
  caseStatusHistory,
  cases,
  caseStatuses,
  citations,
  locations,
  sources,
  timelineEvents,
  mediaAssets,
  documents,
} from "@/db/schema";
import { buildIdentityPayload, caseUrlPath, generateCaseId } from "@/lib/ids";
import { hashPayload } from "@/lib/crypto";
import { config } from "@/lib/env";
import { refreshSearchIndex } from "@/lib/search";
import { writeAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";
import type { AdminPrincipal } from "./session";

export const caseDraftSchema = z.object({
  titleEn: z.string().trim().min(6).max(200),
  summaryEn: z.string().trim().min(20).max(600),
  bodyEn: z.string().trim().max(20000).optional().or(z.literal("")),
  categoryId: z.string().uuid().optional().or(z.literal("")),
  statusId: z.string().uuid().optional().or(z.literal("")),
  sensitivity: z.enum(["low", "medium", "high"]).default("low"),
  startedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  stateCode: z.string().regex(/^IN-[A-Z]{2}$/).optional().or(z.literal("")),
});

export const timelineEventSchema = z.object({
  titleEn: z.string().trim().min(4).max(200),
  descriptionEn: z.string().trim().min(10).max(4000),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  datePrecision: z.enum(["exact", "month", "year", "approximate", "unknown"]).default("exact"),
  dateLabel: z.string().trim().max(80).optional().or(z.literal("")),
  eventType: z.string().trim().min(2).max(40).default("development"),
  confidence: z.enum(["verified", "reported", "alleged", "disputed", "unverified"]).default("reported"),
});

export const sourceSchema = z.object({
  title: z.string().trim().min(4).max(300),
  sourceType: z.enum([
    "court_record",
    "government_report",
    "primary_source",
    "newspaper",
    "independent_reporting",
    "witness_statement",
    "other",
  ]),
  credibility: z.enum(["official", "primary_source", "independent_reporting", "unverified"]),
  publisher: z.string().trim().max(200).optional().or(z.literal("")),
  url: z.string().url().max(500).optional().or(z.literal("")),
  publishedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  accessedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
});

export class AuthoringError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

/**
 * Create a draft case and issue its permanent identity inside one transaction.
 * Collisions on the generated ID are retried; the unique index is the final
 * authority, so a race cannot produce a duplicate.
 */
export async function createDraftCase(
  input: unknown,
  actor: { principal?: AdminPrincipal; actorType: "admin" | "mcp"; actorLabel: string },
): Promise<{ id: string; permanentId: string }> {
  const parsed = caseDraftSchema.safeParse(input);
  if (!parsed.success) throw new AuthoringError("invalid_input", parsed.error.issues[0]?.message ?? "Invalid input");
  const value = parsed.data;

  const db = await getDatabase();
  const runner = await getRunner();

  const result = await db.transaction(async (tx) => {
    let permanentId = generateCaseId();
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const existing = await tx.select({ id: cases.id }).from(cases).where(eq(cases.permanentId, permanentId)).limit(1);
      if (!existing.length) break;
      permanentId = generateCaseId();
      if (attempt === 5) throw new AuthoringError("id_exhausted", "Could not allocate a unique Case ID");
    }

    const [created] = await tx
      .insert(cases)
      .values({
        permanentId,
        titleEn: value.titleEn,
        summaryEn: value.summaryEn,
        bodyEn: value.bodyEn || null,
        categoryId: value.categoryId || null,
        statusId: value.statusId || null,
        sensitivity: value.sensitivity,
        startedOn: value.startedOn || null,
        workflowState: "draft",
        isDemo: false,
        createdBy: actor.actorLabel,
      })
      .returning({ id: cases.id });

    const payload = buildIdentityPayload({
      permanentId,
      siteUrl: config.siteUrl,
      shortDescription: value.summaryEn,
      titleAtIssue: value.titleEn,
    });
    await tx.insert(caseIdentities).values({
      caseId: created.id,
      permanentId,
      canonicalUrlPath: caseUrlPath(permanentId),
      shortDescription: payload.description,
      payload,
      payloadHash: hashPayload(payload),
      issuedBy: actor.actorLabel,
    });

    return { id: created.id, permanentId };
  });

  await writeAudit({
    actorType: actor.actorType,
    actorId: actor.principal?.id ?? null,
    actorLabel: actor.actorLabel,
    action: "case.create_draft",
    targetType: "case",
    targetId: result.permanentId,
    outcome: "success",
  });
  logger.info("admin.case.created", { permanentId: result.permanentId });
  void runner;
  return result;
}

/** Optimistic-concurrency guarded metadata update. */
export async function updateCaseBasics(
  caseId: string,
  input: unknown,
  expectedVersion: number,
  actor: { principal?: AdminPrincipal; actorType: "admin" | "mcp"; actorLabel: string },
): Promise<void> {
  const parsed = caseDraftSchema.safeParse(input);
  if (!parsed.success) throw new AuthoringError("invalid_input", parsed.error.issues[0]?.message ?? "Invalid input");
  const value = parsed.data;
  const db = await getDatabase();

  const updated = await db
    .update(cases)
    .set({
      titleEn: value.titleEn,
      summaryEn: value.summaryEn,
      bodyEn: value.bodyEn || null,
      categoryId: value.categoryId || null,
      statusId: value.statusId || null,
      sensitivity: value.sensitivity,
      startedOn: value.startedOn || null,
      updatedAt: new Date(),
      version: sql`${cases.version} + 1`,
    })
    .where(and(eq(cases.id, caseId), eq(cases.version, expectedVersion)))
    .returning({ id: cases.id, permanentId: cases.permanentId });

  if (!updated.length) {
    throw new AuthoringError("version_conflict", "This record changed since you opened it. Reload before editing.");
  }

  await writeAudit({
    actorType: actor.actorType,
    actorId: actor.principal?.id ?? null,
    actorLabel: actor.actorLabel,
    action: "case.update",
    targetType: "case",
    targetId: updated[0].permanentId,
    metadata: { fromVersion: expectedVersion },
  });
}

export async function publishCase(
  caseId: string,
  actor: { principal: AdminPrincipal },
  options: { changeSummary: string; approvalRef?: string },
): Promise<void> {
  const db = await getDatabase();
  const [updated] = await db
    .update(cases)
    .set({
      workflowState: "published",
      publishedAt: new Date(),
      lastEditorialUpdate: new Date(),
      updatedAt: new Date(),
      version: sql`${cases.version} + 1`,
    })
    .where(eq(cases.id, caseId))
    .returning({ permanentId: cases.permanentId });

  if (!updated) throw new AuthoringError("not_found", "Case not found");

  await db.insert(caseChangeLog).values({
    caseId,
    kind: "initial_publication",
    summary: options.changeSummary.slice(0, 400),
    isPublic: true,
    actorId: actor.principal.id,
  });

  await refreshSearchIndex(await getRunner());
  await writeAudit({
    actorType: "admin",
    actorId: actor.principal.id,
    actorLabel: actor.principal.username,
    action: "case.publish",
    targetType: "case",
    targetId: updated.permanentId,
    approvalRef: options.approvalRef ?? null,
  });
}

export async function unpublishCase(caseId: string, actor: { principal: AdminPrincipal }, reason: string): Promise<void> {
  const db = await getDatabase();
  const [updated] = await db
    .update(cases)
    .set({ workflowState: "unpublished", updatedAt: new Date(), version: sql`${cases.version} + 1` })
    .where(eq(cases.id, caseId))
    .returning({ permanentId: cases.permanentId });
  if (!updated) throw new AuthoringError("not_found", "Case not found");
  await db.insert(caseChangeLog).values({
    caseId,
    kind: "correction",
    summary: `Record unpublished: ${reason.slice(0, 300)}`,
    isPublic: true,
    actorId: actor.principal.id,
  });
  await refreshSearchIndex(await getRunner());
  await writeAudit({
    actorType: "admin",
    actorId: actor.principal.id,
    actorLabel: actor.principal.username,
    action: "case.unpublish",
    targetType: "case",
    targetId: updated.permanentId,
    metadata: { reason: reason.slice(0, 200) },
  });
}

export async function addTimelineEvent(
  caseId: string,
  input: unknown,
  actor: { principal?: AdminPrincipal; actorType: "admin" | "mcp"; actorLabel: string },
): Promise<string> {
  const parsed = timelineEventSchema.safeParse(input);
  if (!parsed.success) throw new AuthoringError("invalid_input", parsed.error.issues[0]?.message ?? "Invalid input");
  const value = parsed.data;
  const db = await getDatabase();

  const [event] = await db
    .insert(timelineEvents)
    .values({
      caseId,
      titleEn: value.titleEn,
      descriptionEn: value.descriptionEn,
      eventDate: value.eventDate || null,
      datePrecision: value.datePrecision,
      dateLabel: value.dateLabel || null,
      eventType: value.eventType,
      confidence: value.confidence,
    })
    .returning({ id: timelineEvents.id });

  await db
    .update(cases)
    .set({
      lastEventOn: value.eventDate || undefined,
      version: sql`${cases.version} + 1`,
      updatedAt: new Date(),
      lastEditorialUpdate: new Date(),
    })
    .where(eq(cases.id, caseId));

  await writeAudit({
    actorType: actor.actorType,
    actorId: actor.principal?.id ?? null,
    actorLabel: actor.actorLabel,
    action: "case.timeline.add",
    targetType: "case_event",
    targetId: event.id,
    metadata: { caseId },
  });
  await refreshSearchIndex(await getRunner());
  return event.id;
}

export async function addSource(
  caseId: string,
  input: unknown,
  actor: { principal?: AdminPrincipal; actorType: "admin" | "mcp"; actorLabel: string },
): Promise<string> {
  const parsed = sourceSchema.safeParse(input);
  if (!parsed.success) throw new AuthoringError("invalid_input", parsed.error.issues[0]?.message ?? "Invalid input");
  const value = parsed.data;
  const db = await getDatabase();

  const [source] = await db
    .insert(sources)
    .values({
      caseId,
      title: value.title,
      sourceType: value.sourceType,
      credibility: value.credibility,
      publisher: value.publisher || null,
      url: value.url || null,
      publishedOn: value.publishedOn || null,
      accessedOn: value.accessedOn || null,
      note: value.note || null,
    })
    .returning({ id: sources.id });

  await writeAudit({
    actorType: actor.actorType,
    actorId: actor.principal?.id ?? null,
    actorLabel: actor.actorLabel,
    action: "case.source.add",
    targetType: "source",
    targetId: source.id,
    metadata: { caseId, credibility: value.credibility },
  });
  await refreshSearchIndex(await getRunner());
  return source.id;
}

export async function linkCitation(
  caseId: string,
  sourceId: string,
  eventId: string | null,
  actor: { principal?: AdminPrincipal; actorLabel: string; actorType: "admin" | "mcp" },
): Promise<void> {
  const db = await getDatabase();
  await db.insert(citations).values({ caseId, sourceId, eventId, locator: "Added in editorial workflow" });
  await writeAudit({
    actorType: actor.actorType,
    actorId: actor.principal?.id ?? null,
    actorLabel: actor.actorLabel,
    action: "case.citation.add",
    targetType: "case",
    targetId: caseId,
    metadata: { sourceId, eventId },
  });
}

export async function changeStatus(
  caseId: string,
  statusId: string,
  explanation: string,
  actor: { principal: AdminPrincipal },
): Promise<void> {
  const db = await getDatabase();
  const statusRows = await db.select({ nameEn: caseStatuses.nameEn }).from(caseStatuses).where(eq(caseStatuses.id, statusId)).limit(1);
  if (!statusRows[0]) throw new AuthoringError("not_found", "Unknown status");
  if (explanation.trim().length < 10) throw new AuthoringError("invalid_input", "Explain the status change (at least 10 characters).");

  await db.transaction(async (tx) => {
    await tx.update(cases).set({ statusId, updatedAt: new Date(), lastEditorialUpdate: new Date(), version: sql`${cases.version} + 1` }).where(eq(cases.id, caseId));
    await tx.insert(caseStatusHistory).values({ caseId, statusId, explanation: explanation.trim().slice(0, 1000) });
    await tx.insert(caseChangeLog).values({
      caseId,
      kind: "status_change",
      summary: `Status changed to ${statusRows[0].nameEn}.`,
      correctionNote: explanation.trim().slice(0, 1000),
      isPublic: true,
      actorId: actor.principal.id,
    });
  });

  const [row] = await db.select({ permanentId: cases.permanentId }).from(cases).where(eq(cases.id, caseId));
  await writeAudit({
    actorType: "admin",
    actorId: actor.principal.id,
    actorLabel: actor.principal.username,
    action: "case.status.change",
    targetType: "case",
    targetId: row?.permanentId ?? caseId,
    metadata: { status: statusRows[0].nameEn },
  });
  await refreshSearchIndex(await getRunner());
}

export async function addChangeLogEntry(
  caseId: string,
  input: { kind: "update" | "correction" | "status_change"; summary: string; correctionNote?: string },
  actor: { principal: AdminPrincipal },
): Promise<void> {
  if (input.summary.trim().length < 5) throw new AuthoringError("invalid_input", "A change summary is required.");
  const db = await getDatabase();
  await db.insert(caseChangeLog).values({
    caseId,
    kind: input.kind,
    summary: input.summary.trim().slice(0, 400),
    correctionNote: input.correctionNote?.trim().slice(0, 2000) || null,
    isPublic: true,
    actorId: actor.principal.id,
  });
  await db.update(cases).set({ lastEditorialUpdate: new Date() }).where(eq(cases.id, caseId));
  await writeAudit({
    actorType: "admin",
    actorId: actor.principal.id,
    actorLabel: actor.principal.username,
    action: "case.change_log.add",
    targetType: "case",
    targetId: caseId,
    metadata: { kind: input.kind },
  });
}

export async function addCaseLocation(caseId: string, locationId: string, roleEn: string, actor: { principal: AdminPrincipal }): Promise<void> {
  const db = await getDatabase();
  await db.insert(caseLocations).values({ caseId, locationId, roleEn }).onConflictDoNothing();
  await writeAudit({
    actorType: "admin",
    actorId: actor.principal.id,
    actorLabel: actor.principal.username,
    action: "case.location.add",
    targetType: "case",
    targetId: caseId,
  });
}

export async function addMediaAsset(
  caseId: string,
  input: { url: string; altEn: string; captionEn?: string; credit?: string; rightsNote?: string; isIllustrative: boolean },
  actor: { principal: AdminPrincipal },
): Promise<void> {
  if (!input.url.startsWith("/assets/") && !/^https:\/\//.test(input.url)) {
    throw new AuthoringError("invalid_input", "Media must be a site asset path or an https URL.");
  }
  const db = await getDatabase();
  await db.insert(mediaAssets).values({
    caseId,
    url: input.url,
    kind: "illustration",
    altEn: input.altEn.slice(0, 300),
    captionEn: input.captionEn?.slice(0, 500) || null,
    credit: input.credit?.slice(0, 200) || null,
    rightsNote: input.rightsNote?.slice(0, 500) || null,
    isIllustrative: input.isIllustrative,
  });
  await writeAudit({
    actorType: "admin",
    actorId: actor.principal.id,
    actorLabel: actor.principal.username,
    action: "case.media.add",
    targetType: "case",
    targetId: caseId,
  });
}

export async function setCaseCover(
  caseId: string,
  input: { url: string; alt: string; credit: string; isIllustrative: boolean },
  actor: { principal: AdminPrincipal },
): Promise<void> {
  const db = await getDatabase();
  await db
    .update(cases)
    .set({
      coverImageUrl: input.url,
      coverImageAlt: input.alt.slice(0, 300),
      coverImageCredit: input.credit.slice(0, 200),
      coverIsIllustrative: input.isIllustrative,
      updatedAt: new Date(),
      version: sql`${cases.version} + 1`,
    })
    .where(eq(cases.id, caseId));
  await writeAudit({
    actorType: "admin",
    actorId: actor.principal.id,
    actorLabel: actor.principal.username,
    action: "case.cover.update",
    targetType: "case",
    targetId: caseId,
  });
}

export async function addDocumentMetadata(
  input: {
    caseId?: string;
    title: string;
    docType: string;
    issuingAuthority?: string;
    publisher?: string;
    externalUrl: string;
    documentDate?: string;
  },
  actor: { principal: AdminPrincipal },
): Promise<void> {
  if (!/^https?:\/\//.test(input.externalUrl)) throw new AuthoringError("invalid_input", "Document links must be http(s).");
  const db = await getDatabase();
  await db.insert(documents).values({
    caseId: input.caseId || null,
    title: input.title.slice(0, 300),
    docType: input.docType.slice(0, 60),
    issuingAuthority: input.issuingAuthority?.slice(0, 200) || null,
    publisher: input.publisher?.slice(0, 200) || null,
    externalUrl: input.externalUrl,
    documentDate: input.documentDate || null,
    accessedOn: new Date().toISOString().slice(0, 10),
    linkStatus: "unchecked",
  });
  await writeAudit({
    actorType: "admin",
    actorId: actor.principal.id,
    actorLabel: actor.principal.username,
    action: "document.add",
    targetType: "document",
    targetId: input.externalUrl.slice(0, 200),
    metadata: { caseId: input.caseId ?? null },
  });
  await refreshSearchIndex(await getRunner());
}

export async function listLocations() {
  const db = await getDatabase();
  return db
    .select({ id: locations.id, nameEn: locations.nameEn, kind: locations.kind, stateCode: locations.stateCode })
    .from(locations)
    .orderBy(locations.nameEn);
}
