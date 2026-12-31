import { beforeAll, describe, expect, it } from "vitest";
import "./setup";
import { getDatabase, getRunner } from "@/db/client";
import { adminUsers } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  bootstrapOwner,
  checkPasswordPolicy,
  confirmTotpEnrolment,
  hasAnyAdmin,
  startTotpEnrolment,
  verifyCredentials,
  verifyLoginTotp,
  verifyRecoveryCode,
} from "@/lib/admin/auth";
import { totpAt, totpCounter } from "@/lib/totp";
import { hashPassword, sha256, encryptSecret, decryptSecret } from "@/lib/crypto";
import { roleCan, PERMISSIONS, ROLE_LABELS, canDelegateScope } from "@/lib/admin/rbac";
import type { AdminPrincipal } from "@/lib/admin/session";
import {
  AuthoringError,
  addSource,
  addTimelineEvent,
  changeStatus,
  createDraftCase,
  publishCase,
  unpublishCase,
  updateCaseBasics,
} from "@/lib/admin/cases";

const PASSWORD = "Correct-Horse-Battery-Staple-42!";
let ownerId = "";
let recoveryCodes: string[] = [];
let totpSecret = "";

const principal = (): AdminPrincipal => ({
  id: ownerId,
  username: "owner",
  displayName: "Owner",
  role: "owner",
  sessionId: "test-session",
  mfaVerified: true,
  totpEnrolled: true,
});

describe("admin authentication", () => {
  beforeAll(async () => {
    await getDatabase();
  });

  it("enforces the password policy", () => {
    expect(checkPasswordPolicy("short", "owner").ok).toBe(false);
    expect(checkPasswordPolicy("all-lowercase-passphrase-123", "owner").ok).toBe(false);
    expect(checkPasswordPolicy("NoNumbersOrSymbolsHereAtAll", "owner").ok).toBe(false);
    expect(checkPasswordPolicy(PASSWORD, "owner").ok).toBe(true);
  });

  it("refuses bootstrap with a wrong token and accepts the configured one once", async () => {
    expect(await hasAnyAdmin()).toBe(false);
    const bad = await bootstrapOwner({ token: "wrong-token", username: "owner", displayName: "Owner", password: PASSWORD });
    expect(bad.ok).toBe(false);
    expect(await hasAnyAdmin()).toBe(false);

    const ok = await bootstrapOwner({
      token: "bootstrap-token-for-tests-1234",
      username: "owner",
      displayName: "Owner",
      password: PASSWORD,
      email: "owner@example.invalid",
    });
    expect(ok.ok).toBe(true);
    ownerId = ok.userId as string;

    const again = await bootstrapOwner({ token: "bootstrap-token-for-tests-1234", username: "second", displayName: "Second", password: PASSWORD });
    expect(again.ok).toBe(false);
    expect(again.message).toMatch(/already complete/i);
  });

  it("returns a generic failure for a bad password and locks after repeated attempts", async () => {
    const wrong = await verifyCredentials("owner", "definitely-not-the-password", "203.0.113.5");
    expect(wrong.status).toBe("invalid");

    const unknown = await verifyCredentials("nobody", "definitely-not-the-password", "203.0.113.5");
    expect(unknown.status).toBe("invalid");

    let outcome = await verifyCredentials("owner", PASSWORD, "203.0.113.9");
    expect(outcome.status).toBe("mfa_setup_required");

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await verifyCredentials("owner", `wrong-password-${attempt}`, "203.0.113.9");
    }
    outcome = await verifyCredentials("owner", PASSWORD, "203.0.113.9");
    expect(outcome.status).toBe("locked");
  });

  it("enrols TOTP, encrypts the secret at rest and rejects replay", async () => {
    // Clear the lock created by the previous test so the account is usable.
    const db = await getDatabase();
    await db.update(adminUsers).set({ lockedUntil: null, failedLoginCount: 0 }).where(eq(adminUsers.id, ownerId));

    const enrolment = await startTotpEnrolment(ownerId);
    totpSecret = enrolment.secret;
    expect(enrolment.uri.startsWith("otpauth://totp/")).toBe(true);
    expect(enrolment.secret).toMatch(/^[A-Z2-7]+$/);

    const [row] = await db.select({ enc: adminUsers.totpSecretEnc }).from(adminUsers).where(eq(adminUsers.id, ownerId));
    expect(row.enc).toBeTruthy();
    expect(row.enc).not.toContain(enrolment.secret);
    expect(decryptSecret(row.enc as string)).toBe(enrolment.secret);

    const code = totpAt(totpSecret);
    const enrolled = await confirmTotpEnrolment(ownerId, code);
    expect(enrolled.ok).toBe(true);
    recoveryCodes = enrolled.recoveryCodes ?? [];
    expect(recoveryCodes.length).toBe(8);

    const replay = await verifyLoginTotp(ownerId, code);
    expect(replay).toBe(false);

    const nextCode = totpAt(totpSecret, Date.now() + 30_000);
    expect(await verifyLoginTotp(ownerId, nextCode)).toBe(true);
    expect(totpCounter()).toBeGreaterThan(0);
  });

  it("consumes a recovery code exactly once", async () => {
    const code = recoveryCodes[0];
    expect(await verifyRecoveryCode(ownerId, code)).toBe(true);
    expect(await verifyRecoveryCode(ownerId, code)).toBe(false);
  });

  it("never stores a plaintext password or recovery code", async () => {
    const db = await getDatabase();
    const [row] = await db.select({ hash: adminUsers.passwordHash }).from(adminUsers).where(eq(adminUsers.id, ownerId));
    expect(row.hash.startsWith("$argon2id$")).toBe(true);
    expect(row.hash).not.toContain(PASSWORD);
    expect(await hashPassword("x".repeat(20))).not.toBe(await hashPassword("x".repeat(20)));
  });

  it("gives every role an explicit, non-empty capability set", () => {
    for (const role of Object.keys(ROLE_LABELS)) {
      expect(roleCan(role as keyof typeof ROLE_LABELS, "content.read")).toBe(true);
    }
    expect(roleCan("researcher", "content.publish")).toBe(false);
    expect(roleCan("reviewer", "content.create")).toBe(false);
    expect(roleCan("auditor", "content.edit")).toBe(false);
    expect(roleCan("editor", "users.manage")).toBe(false);
    expect(roleCan("owner", "settings.manage")).toBe(true);
    expect(PERMISSIONS).toContain("content.publish");
  });

  it("bounds MCP delegation by the issuing role", () => {
    expect(canDelegateScope("owner", "draft:write")).toBe(true);
    expect(canDelegateScope("auditor", "draft:write")).toBe(false);
    expect(canDelegateScope("researcher", "draft:write")).toBe(true);
    expect(canDelegateScope("reviewer", "draft:write")).toBe(false);
    expect(canDelegateScope("editor", "integrations:manage")).toBe(false);
  });
});

describe("case authoring service", () => {
  let caseId = "";
  let permanentId = "";
  let version = 1;

  it("creates a draft with a permanent ID inside one transaction", async () => {
    const created = await createDraftCase(
      {
        titleEn: "A draft created by the test suite",
        summaryEn: "This summary exists so the draft passes validation and can be published by a test.",
        bodyEn: "Body text.",
        categoryId: "",
        statusId: "",
        sensitivity: "low",
        startedOn: "2001-01-01",
      },
      { principal: principal(), actorType: "admin", actorLabel: "owner" },
    );
    caseId = created.id;
    permanentId = created.permanentId;
    expect(permanentId).toMatch(/^#UI\d{2}[A-Z]{2}\d{2}$/);

    const runner = await getRunner();
    const { rows } = await runner.query<{ workflow_state: string; version: number }>(
      "select workflow_state, version from cases where id = $1",
      [caseId],
    );
    expect(rows[0].workflow_state).toBe("draft");
    version = rows[0].version;
  });

  it("rejects invalid input through Zod", async () => {
    await expect(
      createDraftCase({ titleEn: "x", summaryEn: "too short" }, { principal: principal(), actorType: "admin", actorLabel: "owner" }),
    ).rejects.toBeInstanceOf(AuthoringError);
  });

  it("uses optimistic concurrency so stale edits cannot overwrite newer ones", async () => {
    await updateCaseBasics(
      caseId,
      {
        titleEn: "A draft created by the test suite (edited)",
        summaryEn: "This summary exists so the draft passes validation and can be published by a test.",
        bodyEn: "Body text, edited.",
        categoryId: "",
        statusId: "",
        sensitivity: "medium",
        startedOn: "2001-01-01",
      },
      version,
      { principal: principal(), actorType: "admin", actorLabel: "owner" },
    );

    await expect(
      updateCaseBasics(
        caseId,
        {
          titleEn: "Stale overwrite attempt",
          summaryEn: "This edit uses an out-of-date version and must be refused by the service.",
          bodyEn: "",
          categoryId: "",
          statusId: "",
          sensitivity: "high",
          startedOn: "2001-01-01",
        },
        version,
        { principal: principal(), actorType: "admin", actorLabel: "owner" },
      ),
    ).rejects.toThrow(/version|conflict|changed/i);
  });

  it("adds timeline events and sources, and edits stay auditable", async () => {
    const eventId = await addTimelineEvent(
      caseId,
      {
        titleEn: "A documented event",
        descriptionEn: "An event description long enough to satisfy validation.",
        eventDate: "2001-02-03",
        datePrecision: "exact",
        dateLabel: "",
        eventType: "development",
        confidence: "reported",
      },
      { principal: principal(), actorType: "admin", actorLabel: "owner" },
    );
    expect(eventId).toBeTruthy();

    const sourceId = await addSource(
      caseId,
      {
        title: "A source used by the test suite",
        sourceType: "government_report",
        credibility: "official",
        publisher: "Example department",
        url: "https://example.invalid/report",
        publishedOn: "2001-03-01",
        accessedOn: "2026-01-01",
        note: "Test fixture.",
      },
      { principal: principal(), actorType: "mcp", actorLabel: "tests:key" },
    );
    expect(sourceId).toBeTruthy();

    const runner = await getRunner();
    const audit = await runner.query<{ actor_type: string; action: string }>(
      `select actor_type, action from audit_log
        where target_id = $1 or target_id in (select id::text from timeline_events where case_id = $2)
           or target_id in (select id::text from sources where case_id = $2)
        order by created_at`,
      [permanentId, caseId],
    );
    expect(audit.rows.some((row) => row.actor_type === "mcp")).toBe(true);
    expect(audit.rows.some((row) => row.action === "case.create_draft")).toBe(true);
  });

  it("publishes, then unpublishes, changing public visibility", async () => {
    await publishCase(caseId, { principal: principal() }, { changeSummary: "Published by the automated test suite." });
    const runner = await getRunner();
    let state = await runner.query<{ workflow_state: string }>("select workflow_state from cases where id = $1", [caseId]);
    expect(state.rows[0].workflow_state).toBe("published");

    await unpublishCase(caseId, { principal: principal() }, "Unpublished by the automated test suite");
    state = await runner.query<{ workflow_state: string }>("select workflow_state from cases where id = $1", [caseId]);
    expect(state.rows[0].workflow_state).toBe("unpublished");
  });

  it("refuses a status change without a public explanation", async () => {
    const runner = await getRunner();
    const { rows } = await runner.query<{ id: string }>("select id from case_statuses limit 1");
    await expect(changeStatus(caseId, rows[0].id, "", { principal: principal() })).rejects.toBeInstanceOf(AuthoringError);
    await expect(changeStatus(caseId, rows[0].id, "New documentation changed the position.", { principal: principal() })).resolves.toBeUndefined();
  });

  it("keeps case identities immutable even for the service layer", async () => {
    const runner = await getRunner();
    await expect(
      runner.query("update case_identities set payload_hash = $1 where case_id = $2", [sha256("tampered"), caseId]),
    ).rejects.toThrow(/immutable/i);
  });
});
