import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { escapeCsvCell, sanitizeRelativeRedirect, validateSafeExternalUrl } from '@/lib/security';
import { evaluateToolAccess, generateMcpApiKey, verifyPkceS256 } from '@/server/mcp/policy';

describe('SSRF & Input Security Guards', () => {
  it('blocks loopback, private RFC1918, and cloud metadata URLs', () => {
    expect(validateSafeExternalUrl('http://127.0.0.1/admin').ok).toBe(false);
    expect(validateSafeExternalUrl('http://169.254.169.254/latest/meta-data/').ok).toBe(false);
    expect(validateSafeExternalUrl('http://10.0.0.5/secret').ok).toBe(false);
    expect(validateSafeExternalUrl('http://localhost:3000').ok).toBe(false);
    expect(validateSafeExternalUrl('javascript:alert(1)').ok).toBe(false);
    expect(validateSafeExternalUrl('https://example.org/order.pdf').ok).toBe(true);
  });

  it('prevents open redirects', () => {
    expect(sanitizeRelativeRedirect('https://evil.example')).toBe('/');
    expect(sanitizeRelativeRedirect('//evil.example')).toBe('/');
    expect(sanitizeRelativeRedirect('/archive?year=2024')).toBe('/archive?year=2024');
  });

  it('neutralizes CSV formula injection', () => {
    expect(escapeCsvCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`);
    expect(escapeCsvCell('+1+1')).toBe(`'+1+1`);
    expect(escapeCsvCell('Plain text')).toBe('Plain text');
  });
});

describe('Master MCP Security & OAuth PKCE', () => {
  it('verifies PKCE S256 challenges accurately', () => {
    const verifier = 'sample-pkce-verifier-value-at-least-43-characters-long';
    const challenge = createHash('sha256').update(verifier, 'ascii').digest('base64url');
    expect(verifyPkceS256(verifier, challenge)).toBe(true);
    expect(verifyPkceS256('wrong-verifier', challenge)).toBe(false);
  });

  it('generates prefixed hashed API keys without storing plaintext in hash', () => {
    const generated = generateMcpApiKey();
    expect(generated.fullKey.startsWith('ui_mcp_')).toBe(true);
    expect(generated.keyHash).not.toContain(generated.fullKey);
    expect(generated.keyHash).toHaveLength(64);
  });

  it('blocks read-only API keys from draft mutations and denies out-of-scope tools', () => {
    const writeCheck = evaluateToolAccess({
      toolName: 'create_case_draft',
      grantedScopes: ['cases:draft:create'],
      readOnly: true,
    });
    expect(writeCheck.allowed).toBe(false);

    const scopeCheck = evaluateToolAccess({
      toolName: 'publish_case',
      grantedScopes: ['cases:read'],
      readOnly: false,
    });
    expect(scopeCheck.allowed).toBe(false);

    const unknownTool = evaluateToolAccess({
      toolName: 'execute_sql',
      grantedScopes: ['archive:read'],
      readOnly: false,
    });
    expect(unknownTool.allowed).toBe(false);
  });
});
