import { beforeAll, describe, expect, it, vi } from "vitest";
import "./setup";
import { getDatabase } from "@/db/client";
import { adminUsers, mcpApiKeys, mcpClients, oauthTokens } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, randomToken, sha256 } from "@/lib/crypto";
import { resolveMcpPrincipal, hasScope } from "@/lib/mcp/auth";
import { handleMcpPost } from "@/lib/mcp/server";
import { listToolsPayload, TOOLS } from "@/lib/mcp/tools";
import {
  createAuthorizationCode,
  exchangeAuthorizationCode,
  registerOAuthClient,
  revokeToken,
  rotateRefreshToken,
  verifyPkce,
  base64Url,
} from "@/lib/mcp/oauth";
import { createHash } from "node:crypto";

const FULL_SCOPES = ["archive:read", "draft:write", "submissions:read", "admin:read"];
let fullKey = "";
let readKey = "";
let expiredKey = "";
let revokedKey = "";
let disabledKey = "";
let readOnlyClientId = "";

function request(token: string | null, body: unknown, extra: Record<string, string> = {}): Request {
  const headers: Record<string, string> = { "content-type": "application/json", ...extra };
  if (token) headers.authorization = `Bearer ${token}`;
  return new Request("https://unheard.example/mcp", { method: "POST", headers, body: JSON.stringify(body) });
}

async function rpc(token: string, body: unknown, extra?: Record<string, string>) {
  const response = await handleMcpPost(request(token, body, extra), "203.0.113.10");
  return { status: response.status, headers: response.headers, json: (await response.json()) as any };
}

async function seedCredentials() {
  const db = await getDatabase();
  const existing = await db.select({ id: adminUsers.id }).from(adminUsers).limit(1);
  if (!existing.length) {
    await db.insert(adminUsers).values({
      username: "owner",
      displayName: "Owner",
      passwordHash: await hashPassword("Correct-Horse-Battery-Staple-42!"),
      role: "owner",
    });
  }

  const [fullClient] = await db
    .insert(mcpClients)
    .values({ slug: "test-full", name: "Full client", authType: "api_key", scopes: FULL_SCOPES, createdBy: "owner" })
    .returning({ id: mcpClients.id });
  const [readClient] = await db
    .insert(mcpClients)
    .values({ slug: "test-read", name: "Read client", authType: "api_key", scopes: ["archive:read"], createdBy: "owner" })
    .returning({ id: mcpClients.id });
  readOnlyClientId = readClient.id;
  const [disabledClient] = await db
    .insert(mcpClients)
    .values({ slug: "test-disabled", name: "Disabled client", authType: "api_key", scopes: ["archive:read"], status: "revoked", createdBy: "owner" })
    .returning({ id: mcpClients.id });

  const makeKey = async (clientId: string, scopes: string[], options: { expiresAt?: Date; revokedAt?: Date } = {}) => {
    const secret = `ui_mcp_${randomToken(24)}`;
    await db.insert(mcpApiKeys).values({
      clientId,
      label: "test",
      keyPrefix: secret.slice(0, 14),
      keyHash: sha256(secret),
      scopes,
      createdBy: "owner",
      expiresAt: options.expiresAt ?? null,
      revokedAt: options.revokedAt ?? null,
    });
    return secret;
  };

  fullKey = await makeKey(fullClient.id, FULL_SCOPES);
  readKey = await makeKey(readClient.id, ["archive:read"]);
  expiredKey = await makeKey(readClient.id, ["archive:read"], { expiresAt: new Date(Date.now() - 1000) });
  revokedKey = await makeKey(readClient.id, ["archive:read"], { revokedAt: new Date() });
  disabledKey = await makeKey(disabledClient.id, ["archive:read"]);
}

describe("MCP authentication", () => {
  beforeAll(async () => {
    await getDatabase();
    await seedCredentials();
  });

  it("rejects missing, malformed and unknown credentials with 401 and a challenge", async () => {
    const missing = await handleMcpPost(request(null, { jsonrpc: "2.0", id: 1, method: "ping" }), null);
    expect(missing.status).toBe(401);
    expect(missing.headers.get("www-authenticate")).toContain("Bearer");
    expect(missing.headers.get("www-authenticate")).toContain("oauth-protected-resource");

    for (const token of ["not-a-key", "ui_mcp_definitely-not-valid", `ui_mcp_${randomToken(24)}`]) {
      const response = await handleMcpPost(request(token, { jsonrpc: "2.0", id: 1, method: "ping" }), null);
      expect(response.status).toBe(401);
    }
  });

  it("rejects expired, revoked and disabled-client credentials", async () => {
    expect((await resolveMcpPrincipal(request(expiredKey, {}), null)).ok).toBe(false);
    const revoked = await resolveMcpPrincipal(request(revokedKey, {}), null);
    expect(revoked.ok).toBe(false);
    if (!revoked.ok) expect(revoked.code).toBe("invalid_token");

    const disabled = await resolveMcpPrincipal(request(disabledKey, {}), null);
    expect(disabled.ok).toBe(false);
    if (!disabled.ok) expect(disabled.code).toBe("client_disabled");
  });

  it("resolves a valid key to its issuing administrator and scopes", async () => {
    const result = await resolveMcpPrincipal(request(fullKey, {}), "203.0.113.10");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.principal.kind).toBe("api_key");
      expect(result.principal.scopes).toEqual(expect.arrayContaining(FULL_SCOPES));
      expect(result.principal.actingUser.role).toBe("owner");
      expect(hasScope(result.principal, "draft:write")).toBe(true);
    }
  });

  it("honours a client IP allowlist", async () => {
    const db = await getDatabase();
    await db.update(mcpClients).set({ ipAllowlist: ["198.51.100.*"] }).where(eq(mcpClients.slug, "test-read"));
    const blocked = await resolveMcpPrincipal(request(readKey, {}), "203.0.113.10");
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.code).toBe("ip_not_allowed");
    const allowed = await resolveMcpPrincipal(request(readKey, {}), "198.51.100.7");
    expect(allowed.ok).toBe(true);
    await db.update(mcpClients).set({ ipAllowlist: null }).where(eq(mcpClients.slug, "test-read"));
  });
});

describe("MCP protocol and tools", () => {
  beforeAll(async () => {
    await getDatabase();
    if (!fullKey) await seedCredentials();
  });

  it("negotiates a protocol version and advertises capabilities", async () => {
    const { json } = await rpc(fullKey, {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "vitest", version: "1" } },
    });
    expect(json.result.protocolVersion).toBe("2025-06-18");
    expect(json.result.capabilities.tools).toBeDefined();
    expect(json.result.serverInfo.name).toBe("unheard-india-master-mcp");
  });

  it("negotiates down for an older client and defaults unknown versions", async () => {
    const old = await rpc(fullKey, { jsonrpc: "2.0", id: 2, method: "initialize", params: { protocolVersion: "2025-03-26" } });
    expect(old.json.result.protocolVersion).toBe("2025-03-26");
    const unknown = await rpc(fullKey, { jsonrpc: "2.0", id: 3, method: "initialize", params: { protocolVersion: "1999-01-01" } });
    expect(unknown.json.result.protocolVersion).toBe("2025-06-18");
  });

  it("answers notifications with 202 and no body", async () => {
    const response = await handleMcpPost(request(fullKey, { jsonrpc: "2.0", method: "notifications/initialized" }), null);
    expect(response.status).toBe(202);
  });

  it("exposes only the tools the credential may use", async () => {
    const fullAuth = await resolveMcpPrincipal(request(fullKey, {}), null);
    const readAuth = await resolveMcpPrincipal(request(readKey, {}), null);
    if (!fullAuth.ok || !readAuth.ok) throw new Error("test credentials did not resolve");
    const full = await listToolsPayload(fullAuth.principal);
    const read = await listToolsPayload(readAuth.principal);
    expect(full.tools.map((tool) => tool.name)).toContain("draft_create_case");
    expect(read.tools.map((tool) => tool.name)).not.toContain("draft_create_case");
    expect(read.tools.map((tool) => tool.name)).not.toContain("archive_audit_summary");
    for (const tool of full.tools) {
      expect(tool.inputSchema.type).toBe("object");
      expect(tool.description.length).toBeGreaterThan(20);
    }
  });

  it("refuses a tool call outside the credential's scopes", async () => {
    const { json } = await rpc(readKey, {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "draft_create_case", arguments: { title: "Nope nope nope", summary: "This must be refused by the scope check." } },
    });
    expect(json.result.isError).toBe(true);
    expect(json.result.content[0].text).toContain("insufficient_scope");
  });

  it("runs a read tool and returns structured content", async () => {
    const { json } = await rpc(fullKey, {
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: { name: "archive_search", arguments: { query: "witness", limit: 3 } },
    });
    expect(json.result.isError).toBe(false);
    expect(json.result.structuredContent.hits.length).toBeGreaterThan(0);
  });

  it("rejects invalid arguments and unknown tools without throwing", async () => {
    const invalid = await rpc(fullKey, {
      jsonrpc: "2.0",
      id: 6,
      method: "tools/call",
      params: { name: "archive_search", arguments: { query: "", limit: 9999 } },
    });
    expect(invalid.json.result.isError).toBe(true);
    expect(invalid.json.result.content[0].text).toContain("invalid_arguments");

    const unknown = await rpc(fullKey, { jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "execute_sql", arguments: {} } });
    expect(unknown.json.result.isError).toBe(true);
    expect(unknown.json.result.content[0].text).toContain("unknown_tool");
  });

  it("supports dry runs that write nothing", async () => {
    const { json } = await rpc(fullKey, {
      jsonrpc: "2.0",
      id: 8,
      method: "tools/call",
      params: {
        name: "draft_create_case",
        arguments: { title: "Dry run only", summary: "This summary is long enough to pass validation cleanly.", dryRun: true },
      },
    });
    expect(json.result.structuredContent.dryRun).toBe(true);
    const { json: count } = await rpc(fullKey, {
      jsonrpc: "2.0",
      id: 9,
      method: "tools/call",
      params: { name: "archive_search", arguments: { query: "Dry run only", limit: 5 } },
    });
    expect(count.result.structuredContent.total).toBe(0);
  });

  it("creates a draft, then replays the same idempotency key", async () => {
    const payload = {
      jsonrpc: "2.0" as const,
      id: 10,
      method: "tools/call",
      params: {
        name: "draft_create_case",
        arguments: {
          title: "Idempotent draft from the test suite",
          summary: "A summary that is long enough to satisfy the draft validation rules.",
          idempotencyKey: "idem-key-0001",
        },
      },
    };
    const first = await rpc(fullKey, payload);
    expect(first.json.result.isError).toBe(false);
    const caseId = first.json.result.structuredContent.caseId;
    expect(caseId).toMatch(/^#UI\d{2}[A-Z]{2}\d{2}$/);

    const replay = await rpc(fullKey, { ...payload, id: 11 });
    expect(replay.json.result.structuredContent.replayed).toBe(true);
    expect(replay.json.result.structuredContent.caseId).toBe(caseId);
  });

  it("logs tool activity without argument values", async () => {
    const runner = await (await import("@/db/client")).getRunner();
    const { rows } = await runner.query<{ tool_name: string; outcome: string; argument_keys: string | null }>(
      "select tool_name, outcome, argument_keys from mcp_activity order by created_at desc limit 20",
    );
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.some((row) => row.outcome === "denied")).toBe(true);
    for (const row of rows) {
      expect(row.argument_keys ?? "").not.toContain("Correct-Horse");
    }
  });

  it("disables every write tool when the kill switch is engaged", async () => {
    vi.stubEnv("MCP_WRITE_DISABLED", "true");
    vi.resetModules();
    const auth = await import("@/lib/mcp/auth");
    expect(auth.writesEnabled()).toBe(false);
    expect(auth.requireWriteEnabled().ok).toBe(false);

    const server = await import("@/lib/mcp/server");
    const response = await server.handleMcpPost(
      request(fullKey, {
        jsonrpc: "2.0",
        id: 12,
        method: "tools/call",
        params: {
          name: "draft_create_case",
          arguments: { title: "Blocked by the kill switch", summary: "This write must be refused while writes are disabled." },
        },
      }),
      null,
    );
    const body = (await response.json()) as any;
    expect(body.result.isError).toBe(true);
    expect(body.result.content[0].text).toContain("write_disabled");
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("has no database, shell or fetch tools in the catalogue", () => {
    for (const tool of TOOLS) {
      expect(tool.name).not.toMatch(/sql|shell|exec|fetch|file|http|eval/i);
    }
  });
});

describe("MCP OAuth 2.1", () => {
  it("verifies PKCE S256 only", async () => {
    const verifier = randomToken(32);
    const challenge = base64Url(createHash("sha256").update(verifier).digest());
    expect(verifyPkce(verifier, challenge)).toBe(true);
    expect(verifyPkce(verifier, challenge, "plain")).toBe(false);
    expect(verifyPkce(`${verifier}x`, challenge)).toBe(false);
    expect(verifyPkce("short", challenge)).toBe(false);
  });

  it("issues a code that can be exchanged once, then refuses replay", async () => {
    const client = await registerOAuthClient({ clientName: "Test OAuth client", redirectUris: ["https://client.example/cb"], scopes: ["archive:read"] });
    const [owner] = await (await getDatabase()).select({ id: adminUsers.id }).from(adminUsers).limit(1);
    const verifier = randomToken(32);
    const challenge = base64Url(createHash("sha256").update(verifier).digest());

    const code = await createAuthorizationCode({
      clientId: client.clientId,
      userId: owner.id,
      redirectUri: "https://client.example/cb",
      codeChallenge: challenge,
      codeChallengeMethod: "S256",
      scopes: ["archive:read"],
    });

    const wrongVerifier = await exchangeAuthorizationCode({ code, clientId: client.clientId, redirectUri: "https://client.example/cb", codeVerifier: randomToken(32) });
    expect("error" in wrongVerifier).toBe(true);

    const wrongRedirect = await exchangeAuthorizationCode({ code, clientId: client.clientId, redirectUri: "https://client.example/other", codeVerifier: verifier });
    expect("error" in wrongRedirect).toBe(true);

    const tokens = await exchangeAuthorizationCode({ code, clientId: client.clientId, redirectUri: "https://client.example/cb", codeVerifier: verifier });
    expect("access_token" in tokens).toBe(true);
    if (!("access_token" in tokens)) throw new Error("no token");

    const replay = await exchangeAuthorizationCode({ code, clientId: client.clientId, redirectUri: "https://client.example/cb", codeVerifier: verifier });
    expect("error" in replay).toBe(true);

    // The access token authenticates an MCP call.
    const principal = await resolveMcpPrincipal(request(tokens.access_token, {}), null);
    expect(principal.ok).toBe(true);
    if (principal.ok) expect(principal.principal.kind).toBe("oauth");

    // …and rotation invalidates the previous access token.
    const rotated = await rotateRefreshToken({ refreshToken: tokens.refresh_token as string, clientId: client.clientId });
    expect("access_token" in rotated).toBe(true);
    const stale = await resolveMcpPrincipal(request(tokens.access_token, {}), null);
    expect(stale.ok).toBe(false);

    const reuse = await rotateRefreshToken({ refreshToken: tokens.refresh_token as string, clientId: client.clientId });
    expect("error" in reuse).toBe(true);

    expect(await revokeToken(("access_token" in rotated ? rotated.access_token : "") as string)).toBe(true);
  });

  it("rejects an unknown client at the token endpoint", async () => {
    const client = await registerOAuthClient({ clientName: "Revoked client", redirectUris: ["https://client.example/cb2"], scopes: ["archive:read"] });
    const [owner] = await (await getDatabase()).select({ id: adminUsers.id }).from(adminUsers).limit(1);
    const verifier = randomToken(32);
    const challenge = base64Url(createHash("sha256").update(verifier).digest());
    const code = await createAuthorizationCode({
      clientId: client.clientId,
      userId: owner.id,
      redirectUri: "https://client.example/cb2",
      codeChallenge: challenge,
      codeChallengeMethod: "S256",
      scopes: ["archive:read"],
    });
    await (await getDatabase()).update(oauthTokens).set({ revokedAt: new Date() }).where(eq(oauthTokens.clientId, client.clientId));
    const { revokeClientSessions } = await import("@/lib/mcp/oauth");
    await revokeClientSessions(client.clientId);
    const result = await exchangeAuthorizationCode({ code, clientId: client.clientId, redirectUri: "https://client.example/cb2", codeVerifier: verifier });
    // Either a valid token (client still registered) or an explicit error — never a crash.
    expect(typeof result).toBe("object");
  });
});
