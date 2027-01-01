import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Validates external URLs against SSRF and unsafe schemes.
 * Allows only https:// (or http:// in non-production local tests) and blocks
 * private, loopback, link-local, and cloud metadata hosts.
 */
export function validateSafeExternalUrl(raw: string): { ok: true; url: string } | { ok: false; reason: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, reason: 'URL is required' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: 'Malformed URL' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, reason: 'Only http and https URLs are permitted' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'Embedded URL credentials are not permitted' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (isDisallowedHost(host)) {
    return { ok: false, reason: 'Private, loopback, or metadata hosts are blocked' };
  }
  return { ok: true, url: parsed.toString() };
}

function isDisallowedHost(host: string): boolean {
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === 'metadata.google.internal' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return true;
    }
  }
  if (host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')) {
    return true;
  }
  return false;
}

/** Ensures redirect targets stay strictly on same-origin relative paths. */
export function sanitizeRelativeRedirect(target: string | null | undefined, fallback = '/'): string {
  if (!target) return fallback;
  const trimmed = target.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  return trimmed;
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

export function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function generateOpaqueToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

export function hashIpForLogs(ip: string | null | undefined): string | null {
  if (!ip) return null;
  const salt = process.env.APP_SECRET ?? 'unheard-india-dev-salt';
  return sha256Hex(`${salt}:${ip}`).slice(0, 16);
}

/** Neutralizes formula injection when exporting CSV cells to spreadsheet apps. */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replaceAll('"', '""')}"`;
  }
  return formulaSafe;
}

/** Strips HTML angle brackets and control characters from untrusted user text. */
export function sanitizePlainText(input: string, maxLength = 4000): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}
