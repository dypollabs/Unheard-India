import { randomUUID } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getDb, schema } from '@/db';
import { sha256Hex } from '@/lib/security';
import {
  getActiveHeatmapFormula,
  getPublishedCaseById,
  getPublicStatistics,
  listCategories,
  listDocuments,
  listPublishedCases,
  searchPublishedArchive,
} from '../dal';
import { recordAuditEvent } from '../auth';
import { evaluateToolAccess } from './policy';

export interface McpCallerContext {
  actorId: string;
  actorType: 'oauth_client' | 'api_key_client';
  clientId: string;
  scopes: string[];
  readOnly: boolean;
  allowedCaseIds: string[] | null;
  ipHash: string | null;
}

function makeDenied(toolName: string, reason: string) {
  return {
    isError: true,
    content: [{ type: 'text' as const, text: JSON.stringify({ ok: false, tool: toolName, error: reason }) }],
  };
}

export function buildMcpServer(caller: McpCallerContext): McpServer {
  const server = new McpServer({
    name: 'unheard-india-master-mcp',
    version: '1.0.0',
  });

  async function guardAndAudit(toolName: string, targetEntity: string, targetId?: string) {
    const decision = evaluateToolAccess({
      toolName,
      grantedScopes: caller.scopes,
      readOnly: caller.readOnly,
      allowedCaseIds: caller.allowedCaseIds,
      targetCaseId: targetId,
    });
    if (!decision.allowed) {
      await recordAuditEvent({
        actorId: caller.actorId,
        actorType: caller.actorType,
        clientId: caller.clientId,
        action: `mcp.tool.${toolName}`,
        targetEntity,
        targetId: targetId ?? null,
        outcome: 'denied',
        summary: { code: decision.code, reason: decision.reason },
        ipHash: caller.ipHash,
      });
      return decision;
    }
    return decision;
  }

  server.tool(
    'search_archive',
    'Search published Unheard India cases by query, permanent Case ID, state, category, status, or year.',
    {
      query: z.string().max(200).optional(),
      category: z.string().max(80).optional(),
      state: z.string().max(80).optional(),
      status: z.enum(['ongoing', 'unresolved', 'concluded', 'under_review', 'paused']).optional(),
      yearFrom: z.number().int().min(1900).max(2100).optional(),
      yearTo: z.number().int().min(1900).max(2100).optional(),
    },
    async (args) => {
      const check = await guardAndAudit('search_archive', 'case');
      if (!check.allowed) return makeDenied('search_archive', check.reason);
      const hits = await searchPublishedArchive(args);
      const data = hits.slice(0, 25).map((h) => ({
        caseId: h.caseRecord.caseId,
        title: h.caseRecord.title.en,
        status: h.caseRecord.status,
        yearStarted: h.caseRecord.yearStarted,
        isDemoFixture: h.caseRecord.isDemoFixture,
        matchedFields: h.matchedFields,
        matchType: h.matchType,
      }));
      await recordAuditEvent({
        actorId: caller.actorId,
        actorType: caller.actorType,
        clientId: caller.clientId,
        action: 'mcp.tool.search_archive',
        targetEntity: 'archive',
        outcome: 'success',
        summary: { resultCount: data.length },
        ipHash: caller.ipHash,
      });
      return { content: [{ type: 'text', text: JSON.stringify({ ok: true, count: data.length, results: data }) }] };
    },
  );

  server.tool(
    'get_case',
    'Retrieve a published case record by permanent #UIXXYYZZ Case ID.',
    { caseId: z.string().min(6).max(12) },
    async ({ caseId }) => {
      const cleanId = caseId.trim().replace(/^#/, '').toUpperCase();
      const check = await guardAndAudit('get_case', 'case', cleanId);
      if (!check.allowed) return makeDenied('get_case', check.reason);
      const record = await getPublishedCaseById(cleanId);
      if (!record) {
        return makeDenied('get_case', `Published case '${cleanId}' not found.`);
      }
      await recordAuditEvent({
        actorId: caller.actorId,
        actorType: caller.actorType,
        clientId: caller.clientId,
        action: 'mcp.tool.get_case',
        targetEntity: 'case',
        targetId: cleanId,
        outcome: 'success',
        ipHash: caller.ipHash,
      });
      return { content: [{ type: 'text', text: JSON.stringify({ ok: true, case: record }) }] };
    },
  );

  server.tool(
    'list_cases',
    'List paginated published cases.',
    { limit: z.number().int().min(1).max(50).default(20) },
    async ({ limit }) => {
      const check = await guardAndAudit('list_cases', 'case');
      if (!check.allowed) return makeDenied('list_cases', check.reason);
      const rows = (await listPublishedCases()).slice(0, limit).map((c) => ({
        caseId: c.caseId,
        title: c.title.en,
        status: c.status,
        yearStarted: c.yearStarted,
        states: c.locations.map((l) => l.stateSlug),
        isDemoFixture: c.isDemoFixture,
      }));
      return { content: [{ type: 'text', text: JSON.stringify({ ok: true, count: rows.length, items: rows }) }] };
    },
  );

  server.tool(
    'get_case_timeline',
    'Retrieve branching timeline events for a published case.',
    { caseId: z.string().min(6).max(12) },
    async ({ caseId }) => {
      const cleanId = caseId.trim().replace(/^#/, '').toUpperCase();
      const check = await guardAndAudit('get_case_timeline', 'timeline', cleanId);
      if (!check.allowed) return makeDenied('get_case_timeline', check.reason);
      const record = await getPublishedCaseById(cleanId);
      if (!record) return makeDenied('get_case_timeline', `Published case '${cleanId}' not found.`);
      return {
        content: [{
          type: 'text',
          text: JSON.stringify({ ok: true, caseId: cleanId, branches: record.branches, events: record.timeline }),
        }],
      };
    },
  );

  server.tool('list_categories', 'List archive taxonomy categories.', {}, async () => {
    const check = await guardAndAudit('list_categories', 'category');
    if (!check.allowed) return makeDenied('list_categories', check.reason);
    const categories = await listCategories();
    return { content: [{ type: 'text', text: JSON.stringify({ ok: true, categories }) }] };
  });

  server.tool('get_public_statistics', 'Get published archive counts and data-freshness metadata.', {}, async () => {
    const check = await guardAndAudit('get_public_statistics', 'statistics');
    if (!check.allowed) return makeDenied('get_public_statistics', check.reason);
    const stats = await getPublicStatistics();
    return { content: [{ type: 'text', text: JSON.stringify({ ok: true, statistics: stats }) }] };
  });

  server.tool('get_methodology', 'Get active heatmap formula version and editorial methodology summary.', {}, async () => {
    const check = await guardAndAudit('get_methodology', 'methodology');
    if (!check.allowed) return makeDenied('get_methodology', check.reason);
    const formula = await getActiveHeatmapFormula();
    return { content: [{ type: 'text', text: JSON.stringify({ ok: true, heatmapFormula: formula }) }] };
  });

  server.tool('search_documents', 'Search central document metadata (external links only, never hosted copies).', { query: z.string().max(150).optional() }, async ({ query }) => {
    const check = await guardAndAudit('search_documents', 'document');
    if (!check.allowed) return makeDenied('search_documents', check.reason);
    const docs = await listDocuments();
    const q = (query ?? '').trim().toLowerCase();
    const filtered = q ? docs.filter((d) => `${d.title} ${d.issuingAuthority} ${d.documentType}`.toLowerCase().includes(q)) : docs;
    return { content: [{ type: 'text', text: JSON.stringify({ ok: true, documents: filtered.slice(0, 30) }) }] };
  });

  server.tool(
    'request_publication_approval',
    'Queue a verifiable Tier 3 human approval request in /rstmc/mcp. Never self-approves or publishes directly.',
    {
      caseId: z.string().min(6).max(12),
      requestedAction: z.enum(['publish', 'unpublish', 'withdraw']),
      rationale: z.string().min(10).max(500),
    },
    async ({ caseId, requestedAction, rationale }) => {
      const cleanId = caseId.trim().replace(/^#/, '').toUpperCase();
      const check = await guardAndAudit('request_publication_approval', 'mcp_approval', cleanId);
      if (!check.allowed) return makeDenied('request_publication_approval', check.reason);

      const db = getDb();
      if (!db) {
        return makeDenied('request_publication_approval', 'DATABASE_URL is not configured; approval queue requires PostgreSQL.');
      }

      const approvalId = `apr_${randomUUID()}`;
      const payloadSummary = { caseId: cleanId, requestedAction, rationale };
      const payloadHash = sha256Hex(JSON.stringify(payloadSummary));

      await db.insert(schema.mcpApprovals).values({
        id: approvalId,
        toolName: `${requestedAction}_case`,
        riskTier: 3,
        actorType: caller.actorType,
        clientId: caller.clientId,
        targetEntity: cleanId,
        payloadHash,
        payloadSummary,
        diffPreview: `Action: ${requestedAction.toUpperCase()} on #${cleanId}\nRationale: ${rationale}`,
        status: 'pending',
      });

      await recordAuditEvent({
        actorId: caller.actorId,
        actorType: caller.actorType,
        clientId: caller.clientId,
        action: 'mcp.approval.queued',
        targetEntity: 'case',
        targetId: cleanId,
        outcome: 'queued_approval',
        approvalId,
        summary: payloadSummary,
        ipHash: caller.ipHash,
      });

      return {
        content: [{
          type: 'text',
          text: JSON.stringify({
            ok: true,
            status: 'queued_for_human_approval',
            approvalId,
            message: 'Awaiting explicit owner or editor decision in /rstmc/mcp.',
          }),
        }],
      };
    },
  );

  // Read-only MCP resources
  server.resource('methodology', 'unheard-india://methodology', async () => {
    const formula = await getActiveHeatmapFormula();
    return {
      contents: [{
        uri: 'unheard-india://methodology',
        mimeType: 'application/json',
        text: JSON.stringify({ heatmapFormula: formula, claimTypes: ['verified_fact', 'allegation', 'disputed_claim', 'reported_account', 'editorial_context', 'unconfirmed'] }),
      }],
    };
  });

  server.resource('categories', 'unheard-india://categories', async () => {
    const categories = await listCategories();
    return {
      contents: [{
        uri: 'unheard-india://categories',
        mimeType: 'application/json',
        text: JSON.stringify(categories),
      }],
    };
  });

  return server;
}
