import { createHash } from 'node:crypto';
import type { McpScope, RiskTier } from '@/lib/types';
import { generateOpaqueToken, sha256Hex } from '@/lib/security';

export interface McpToolPolicy {
  name: string;
  description: string;
  riskTier: RiskTier;
  requiredScope: McpScope;
  requiresApproval: boolean;
}

export const MCP_TOOL_CATALOGUE: McpToolPolicy[] = [
  // Tier 0: Public read-only
  { name: 'search_archive', description: 'Search published public-interest cases, IDs, people, places, and sources.', riskTier: 0, requiredScope: 'archive:read', requiresApproval: false },
  { name: 'get_case', description: 'Retrieve a published case record by permanent Case ID.', riskTier: 0, requiredScope: 'cases:read', requiresApproval: false },
  { name: 'list_cases', description: 'List filtered and paginated published cases.', riskTier: 0, requiredScope: 'cases:read', requiresApproval: false },
  { name: 'get_case_timeline', description: 'Retrieve branching timeline events for a published case.', riskTier: 0, requiredScope: 'timeline:read', requiresApproval: false },
  { name: 'list_categories', description: 'List archive taxonomy categories.', riskTier: 0, requiredScope: 'archive:read', requiresApproval: false },
  { name: 'get_public_statistics', description: 'Retrieve aggregate published archive counts and as-of metadata.', riskTier: 0, requiredScope: 'archive:read', requiresApproval: false },
  { name: 'get_methodology', description: 'Retrieve current editorial and heatmap methodology summary.', riskTier: 0, requiredScope: 'archive:read', requiresApproval: false },
  { name: 'search_documents', description: 'Search central document metadata (external publisher links only).', riskTier: 0, requiredScope: 'documents:read', requiresApproval: false },
  // Tier 2: Draft / reversible mutations
  { name: 'create_case_draft', description: 'Create a new draft case record with a freshly allocated #UIXXYYZZ permanent ID.', riskTier: 2, requiredScope: 'cases:draft:create', requiresApproval: false },
  { name: 'add_timeline_event_draft', description: 'Queue a draft timeline event entry (never publishes directly).', riskTier: 2, requiredScope: 'timeline:draft:write', requiresApproval: false },
  // Tier 3: Approval-gated public-record operations
  { name: 'request_publication_approval', description: 'Create a verifiable Tier 3 human approval request for publishing, unpublishing, or withdrawing a case.', riskTier: 3, requiredScope: 'publication:request', requiresApproval: true },
  { name: 'publish_case', description: 'Queues publication for mandatory owner/editor approval in /rstmc/mcp. Never self-approves.', riskTier: 3, requiredScope: 'publication:approve', requiresApproval: true },
];

export const ALL_MCP_SCOPES: McpScope[] = [
  'archive:read', 'cases:read', 'cases:draft:create', 'cases:draft:update',
  'timeline:read', 'timeline:draft:write', 'people:read', 'people:draft:write',
  'locations:read', 'documents:read', 'documents:draft:write', 'sources:read',
  'sources:draft:write', 'submissions:read', 'submissions:moderate',
  'exports:create', 'publication:request', 'publication:approve',
  'settings:read', 'settings:write',
];

export const PROHIBITED_CAPABILITIES = [
  'Arbitrary SQL execution',
  'Shell command execution',
  'Environment variable or secret inspection',
  'Owner password or MFA modification',
  'Self-elevation of roles or MCP scopes',
  'Modification or deletion of audit_events',
  'Deletion of permanent Case IDs or QR identity payloads',
];

export interface McpClientCompatibilityRow {
  client: string;
  transport: string;
  authMode: string;
  discoveryTested: string;
  readWriteTested: string;
  limitations: string;
  lastTested: string;
}

export const MCP_COMPATIBILITY_MATRIX: McpClientCompatibilityRow[] = [
  {
    client: 'Generic MCP Streamable HTTP Client',
    transport: 'Streamable HTTP (/mcp)',
    authMode: 'OAuth 2.1 (PKCE S256) or API Key (Bearer / x-mcp-api-key)',
    discoveryTested: 'Implemented (endpoints verified locally)',
    readWriteTested: 'Not yet tested against live remote deployment',
    limitations: 'Requires live DATABASE_URL and HTTPS public endpoint in production.',
    lastTested: 'Pending live deploy',
  },
  {
    client: 'ChatGPT / OpenAI Remote MCP',
    transport: 'Streamable HTTP (/mcp)',
    authMode: 'OAuth 2.1 preferred',
    discoveryTested: 'Awaiting owner deployment test',
    readWriteTested: 'Not tested',
    limitations: 'Client account plan and redirect URI allowlist controlled by provider.',
    lastTested: 'Not tested',
  },
  {
    client: 'Claude Remote Connectors',
    transport: 'Streamable HTTP (/mcp)',
    authMode: 'OAuth 2.1 (PKCE S256)',
    discoveryTested: 'Awaiting owner deployment test',
    readWriteTested: 'Not tested',
    limitations: 'Requires verified HTTPS callback URL registration in /rstmc/mcp.',
    lastTested: 'Not tested',
  },
  {
    client: 'Grok / Custom Agent Clients',
    transport: 'Streamable HTTP (/mcp)',
    authMode: 'API Key header or OAuth 2.1',
    discoveryTested: 'Awaiting client support confirmation',
    readWriteTested: 'Not tested',
    limitations: 'Verify header forwarding and transport support per client release.',
    lastTested: 'Not tested',
  },
];

export function generateMcpApiKey(): { fullKey: string; prefix: string; keyHash: string } {
  const random = generateOpaqueToken(32);
  const fullKey = `ui_mcp_${random}`;
  const prefix = fullKey.slice(0, 14);
  const keyHash = sha256Hex(fullKey);
  return { fullKey, prefix, keyHash };
}

export function verifyPkceS256(verifier: string, expectedChallenge: string): boolean {
  const computed = createHash('sha256').update(verifier, 'ascii').digest('base64url');
  return computed === expectedChallenge;
}

export function evaluateToolAccess(params: {
  toolName: string;
  grantedScopes: readonly string[];
  readOnly: boolean;
  allowedCaseIds?: readonly string[] | null;
  targetCaseId?: string;
}): { allowed: true; policy: McpToolPolicy } | { allowed: false; code: 'UNKNOWN_TOOL' | 'TIER4_PROHIBITED' | 'SCOPE_DENIED' | 'READ_ONLY' | 'CASE_RESTRICTED'; reason: string } {
  const policy = MCP_TOOL_CATALOGUE.find((t) => t.name === params.toolName);
  if (!policy) {
    return { allowed: false, code: 'UNKNOWN_TOOL', reason: `Tool '${params.toolName}' is not registered.` };
  }
  if (policy.riskTier >= 4) {
    return { allowed: false, code: 'TIER4_PROHIBITED', reason: 'Tier 4 security operations are never exposed via MCP.' };
  }
  if (!params.grantedScopes.includes(policy.requiredScope)) {
    return { allowed: false, code: 'SCOPE_DENIED', reason: `Missing required scope '${policy.requiredScope}'.` };
  }
  if (params.readOnly && policy.riskTier >= 2) {
    return { allowed: false, code: 'READ_ONLY', reason: 'Credential is restricted to read-only operations.' };
  }
  if (params.allowedCaseIds && params.allowedCaseIds.length > 0 && params.targetCaseId) {
    if (!params.allowedCaseIds.includes(params.targetCaseId)) {
      return { allowed: false, code: 'CASE_RESTRICTED', reason: `Credential is not permitted to access case '${params.targetCaseId}'.` };
    }
  }
  return { allowed: true, policy };
}
