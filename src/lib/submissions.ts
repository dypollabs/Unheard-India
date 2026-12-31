import { randomBytes } from "node:crypto";
import { z } from "zod";
import { getDatabase } from "@/db/client";
import { submissions } from "@/db/schema";
import { pseudonymise } from "./crypto";
import { checkRateLimit } from "./rate-limit";
import { logger, errorContext } from "./logger";

/**
 * Public submission intake.
 *
 * Everything here is untrusted input: validated by schema, rate limited,
 * stored with hashed network metadata only, and never published automatically.
 * A submission enters the private moderation queue; publication is a separate,
 * human-approved action in the admin panel.
 */
export const submissionSchema = z.object({
  kind: z.enum(["case_suggestion", "correction", "document", "media", "general", "media_enquiry"]),
  name: z.string().trim().max(120).optional().or(z.literal("")),
  email: z.string().trim().email().max(200).optional().or(z.literal("")),
  message: z.string().trim().min(20, "Please give at least 20 characters of context.").max(5000),
  caseReference: z
    .string()
    .trim()
    .max(40)
    .regex(/^(#?UI\d{2}[A-Z]{2}\d{2})?$/i, "Case reference must look like #UI42AB78 or be left empty.")
    .optional()
    .or(z.literal("")),
  supportingUrl: z.string().trim().url().max(500).optional().or(z.literal("")),
  consentRights: z.literal(true, { message: "You must confirm you have the right to share this material." }),
  consentPrivacy: z.literal(true, { message: "Please acknowledge the privacy notice." }),
});

export type SubmissionInput = z.infer<typeof submissionSchema>;

export interface SubmissionResult {
  ok: boolean;
  reference?: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
}

function reference(): string {
  return `UI-SUB-${randomBytes(4).toString("hex").toUpperCase()}`;
}

const ALLOWED_SCHEMES = new Set(["https:", "http:"]);

/** Block non-http(s) and obvious internal targets before storing a URL. */
export function isSafeExternalUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (!ALLOWED_SCHEMES.has(url.protocol)) return false;
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".local")) return false;
    if (/^(10\.|127\.|169\.254\.|192\.168\.|::1$|\[?::1\]?)/.test(host)) return false;
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

export async function createSubmission(
  input: unknown,
  context: { ip: string; userAgent: string },
): Promise<SubmissionResult> {
  const parsed = submissionSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
    }
    return { ok: false, message: "Please check the highlighted fields.", fieldErrors };
  }

  const value = parsed.data;
  if (value.supportingUrl && !isSafeExternalUrl(value.supportingUrl)) {
    return { ok: false, message: "That link is not an acceptable public URL.", fieldErrors: { supportingUrl: ["Use a public http(s) link."] } };
  }

  const limit = await checkRateLimit(`submission:${pseudonymise(context.ip) ?? "unknown"}`, {
    limit: 5,
    windowSeconds: 600,
  });
  if (!limit.allowed) {
    return { ok: false, message: "Too many submissions from this network. Please try again later." };
  }

  try {
    const db = await getDatabase();
    const ref = reference();
    await db.insert(submissions).values({
      reference: ref,
      kind: value.kind,
      name: value.name || null,
      email: value.email || null,
      message: value.message,
      caseReference: value.caseReference ? value.caseReference.toUpperCase() : null,
      supportingUrl: value.supportingUrl || null,
      consentRights: value.consentRights,
      consentPrivacy: value.consentPrivacy,
      status: "new",
      ipHash: pseudonymise(context.ip),
      userAgentHash: pseudonymise(context.userAgent),
    });
    logger.info("submission.received", { kind: value.kind, reference: ref });
    return {
      ok: true,
      reference: ref,
      message:
        "Thank you. Your submission is in the private moderation queue. A person will review it before anything is published; nothing is published automatically.",
    };
  } catch (error) {
    logger.error("submission.failed", errorContext(error));
    return { ok: false, message: "The submission could not be stored. Please try again later." };
  }
}
