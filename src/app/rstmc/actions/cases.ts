"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission, getSession, reauthenticate } from "@/lib/admin/session";
import {
  AuthoringError,
  addCaseLocation,
  addChangeLogEntry,
  addMediaAsset,
  addSource,
  addTimelineEvent,
  changeStatus,
  createDraftCase,
  publishCase,
  setCaseCover,
  unpublishCase,
  updateCaseBasics,
  addDocumentMetadata,
} from "@/lib/admin/cases";
import { logger, errorContext } from "@/lib/logger";

export interface CaseActionState {
  ok?: boolean;
  error?: string;
  message?: string;
  permanentId?: string;
}

function fail(error: unknown): CaseActionState {
  if (error instanceof AuthoringError) return { error: error.message };
  if (error instanceof Error && error.message === "FORBIDDEN") {
    return { error: "Your role does not permit this action." };
  }
  if (error instanceof Error && error.message === "MFA_REQUIRED") {
    return { error: "Verify with your authenticator before making changes." };
  }
  logger.error("admin.case_action.failed", errorContext(error));
  return { error: "The action failed. The error has been logged for review." };
}

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function createCaseAction(_prev: CaseActionState | null, formData: FormData): Promise<CaseActionState> {
  try {
    const principal = await requirePermission("content.create");
    const created = await createDraftCase(
      {
        titleEn: str(formData, "titleEn"),
        summaryEn: str(formData, "summaryEn"),
        bodyEn: str(formData, "bodyEn"),
        categoryId: str(formData, "categoryId"),
        statusId: str(formData, "statusId"),
        sensitivity: str(formData, "sensitivity") || "low",
        startedOn: str(formData, "startedOn"),
      },
      { principal, actorType: "admin", actorLabel: principal.username },
    );
    revalidatePath("/rstmc/cases");
    redirect(`/rstmc/cases/${created.id}`);
  } catch (error) {
    // redirect() throws; let it through untouched.
    if (error && typeof error === "object" && "digest" in error) throw error;
    return fail(error);
  }
}

export async function updateCaseAction(_prev: CaseActionState | null, formData: FormData): Promise<CaseActionState> {
  try {
    const principal = await requirePermission("content.edit");
    const caseId = str(formData, "caseId");
    const version = Number(str(formData, "version"));
    await updateCaseBasics(
      caseId,
      {
        titleEn: str(formData, "titleEn"),
        summaryEn: str(formData, "summaryEn"),
        bodyEn: str(formData, "bodyEn"),
        categoryId: str(formData, "categoryId"),
        statusId: str(formData, "statusId"),
        sensitivity: str(formData, "sensitivity"),
        startedOn: str(formData, "startedOn"),
      },
      version,
      { principal, actorType: "admin", actorLabel: principal.username },
    );
    revalidatePath(`/rstmc/cases/${caseId}`);
    revalidatePath("/rstmc/cases");
    return { ok: true, message: "Saved. Version incremented." };
  } catch (error) {
    return fail(error);
  }
}

export async function publishCaseAction(_prev: CaseActionState | null, formData: FormData): Promise<CaseActionState> {
  try {
    const principal = await requirePermission("content.publish");
    const caseId = str(formData, "caseId");
    const summary = str(formData, "changeSummary");
    if (summary.length < 8) return { error: "Add a public change-log summary before publishing." };
    await publishCase(caseId, { principal }, { changeSummary: summary });
    revalidatePath(`/rstmc/cases/${caseId}`);
    revalidatePath("/");
    return { ok: true, message: "Published. The record is live and the change log was updated." };
  } catch (error) {
    return fail(error);
  }
}

export async function unpublishCaseAction(_prev: CaseActionState | null, formData: FormData): Promise<CaseActionState> {
  try {
    const principal = await requirePermission("content.publish");
    const password = str(formData, "password");
    if (!(await reauthenticate(password))) {
      return { error: "Re-authentication failed. Enter your current password to confirm this high-impact action." };
    }
    const caseId = str(formData, "caseId");
    await unpublishCase(caseId, { principal }, str(formData, "reason") || "Editorial review");
    revalidatePath(`/rstmc/cases/${caseId}`);
    revalidatePath("/");
    return { ok: true, message: "Record unpublished and removed from public listings." };
  } catch (error) {
    return fail(error);
  }
}

export async function addEventAction(_prev: CaseActionState | null, formData: FormData): Promise<CaseActionState> {
  try {
    const principal = await requirePermission("timeline.edit");
    await addTimelineEvent(
      str(formData, "caseId"),
      {
        titleEn: str(formData, "titleEn"),
        descriptionEn: str(formData, "descriptionEn"),
        eventDate: str(formData, "eventDate"),
        datePrecision: str(formData, "datePrecision") || "exact",
        dateLabel: str(formData, "dateLabel"),
        eventType: str(formData, "eventType") || "development",
        confidence: str(formData, "confidence") || "reported",
      },
      { principal, actorType: "admin", actorLabel: principal.username },
    );
    revalidatePath(`/rstmc/cases/${str(formData, "caseId")}`);
    return { ok: true, message: "Timeline event added." };
  } catch (error) {
    return fail(error);
  }
}

export async function addSourceAction(_prev: CaseActionState | null, formData: FormData): Promise<CaseActionState> {
  try {
    const principal = await requirePermission("sources.edit");
    await addSource(
      str(formData, "caseId"),
      {
        title: str(formData, "title"),
        sourceType: str(formData, "sourceType"),
        credibility: str(formData, "credibility"),
        publisher: str(formData, "publisher"),
        url: str(formData, "url"),
        publishedOn: str(formData, "publishedOn"),
        accessedOn: str(formData, "accessedOn"),
        note: str(formData, "note"),
      },
      { principal, actorType: "admin", actorLabel: principal.username },
    );
    revalidatePath(`/rstmc/cases/${str(formData, "caseId")}`);
    return { ok: true, message: "Source added and indexed for search." };
  } catch (error) {
    return fail(error);
  }
}

export async function statusAction(_prev: CaseActionState | null, formData: FormData): Promise<CaseActionState> {
  try {
    const principal = await requirePermission("content.edit");
    await changeStatus(str(formData, "caseId"), str(formData, "statusId"), str(formData, "explanation"), { principal });
    revalidatePath(`/rstmc/cases/${str(formData, "caseId")}`);
    return { ok: true, message: "Status changed, with a public explanation and audit entry." };
  } catch (error) {
    return fail(error);
  }
}

export async function changeLogAction(_prev: CaseActionState | null, formData: FormData): Promise<CaseActionState> {
  try {
    const principal = await requirePermission("content.edit");
    await addChangeLogEntry(
      str(formData, "caseId"),
      {
        kind: (str(formData, "kind") as "update" | "correction" | "status_change") || "update",
        summary: str(formData, "summary"),
        correctionNote: str(formData, "correctionNote"),
      },
      { principal },
    );
    revalidatePath(`/rstmc/cases/${str(formData, "caseId")}`);
    return { ok: true, message: "Change-log entry added." };
  } catch (error) {
    return fail(error);
  }
}

export async function coverAction(_prev: CaseActionState | null, formData: FormData): Promise<CaseActionState> {
  try {
    const principal = await requirePermission("media.edit");
    const caseId = str(formData, "caseId");
    const url = str(formData, "url");
    const isIllustrative = formData.get("isIllustrative") === "on";
    await setCaseCover(
      caseId,
      { url, alt: str(formData, "alt"), credit: str(formData, "credit"), isIllustrative },
      { principal },
    );
    if (isIllustrative) {
      await addMediaAsset(
        caseId,
        {
          url,
          altEn: str(formData, "alt") || "Illustrative cover image",
          credit: str(formData, "credit"),
          isIllustrative: true,
        },
        { principal },
      );
    }
    revalidatePath(`/rstmc/cases/${caseId}`);
    return { ok: true, message: "Cover updated." };
  } catch (error) {
    return fail(error);
  }
}

export async function locationAction(_prev: CaseActionState | null, formData: FormData): Promise<CaseActionState> {
  try {
    const principal = await requirePermission("content.edit");
    await addCaseLocation(str(formData, "caseId"), str(formData, "locationId"), str(formData, "roleEn"), { principal });
    revalidatePath(`/rstmc/cases/${str(formData, "caseId")}`);
    return { ok: true, message: "Location linked." };
  } catch (error) {
    return fail(error);
  }
}

export async function documentAction(_prev: CaseActionState | null, formData: FormData): Promise<CaseActionState> {
  try {
    const principal = await requirePermission("documents.edit");
    await addDocumentMetadata(
      {
        caseId: str(formData, "caseId") || undefined,
        title: str(formData, "title"),
        docType: str(formData, "docType") || "other",
        issuingAuthority: str(formData, "issuingAuthority"),
        publisher: str(formData, "publisher"),
        externalUrl: str(formData, "externalUrl"),
        documentDate: str(formData, "documentDate"),
      },
      { principal },
    );
    revalidatePath("/rstmc/documents");
    return { ok: true, message: "Document metadata added. Files are never uploaded or hosted." };
  } catch (error) {
    return fail(error);
  }
}

export async function requireVerifiedSession() {
  const session = await getSession();
  return session;
}
