/**
 * RFC 6238 TOTP (SHA-1, 6 digits, 30 second step) plus base32 helpers and
 * otpauth:// URI construction. Implemented with node:crypto so no dependency
 * sits between the authenticator secret and the verification path.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += B32[(value << (5 - bits)) & 31];
  return output;
}

export function base32Decode(input: string): Buffer {
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const char of clean) {
    const idx = B32.indexOf(char);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function generateTotpSecret(bytes = 20): string {
  return base32Encode(randomBytes(bytes));
}

function hotp(secret: Buffer, counter: number): string {
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(counter / 2 ** 32), 0);
  buf.writeUInt32BE(counter % 2 ** 32, 4);
  const digest = createHmac("sha1", secret).update(buf).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const code =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return (code % 1_000_000).toString().padStart(6, "0");
}

export function totpAt(secretBase32: string, atMs = Date.now(), step = 30): string {
  return hotp(base32Decode(secretBase32), Math.floor(atMs / 1000 / step));
}

export function totpCounter(atMs = Date.now(), step = 30): number {
  return Math.floor(atMs / 1000 / step);
}

/**
 * Verify a code allowing ±1 step of clock drift. `lastCounter` prevents reuse
 * of the same time-step code (replay) and must be persisted by the caller.
 */
export function verifyTotp(
  secretBase32: string,
  code: string,
  opts: { atMs?: number; window?: number; lastCounter?: number | null } = {},
): { valid: boolean; counter?: number; reason?: "format" | "mismatch" | "replay" } {
  const normalised = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(normalised)) return { valid: false, reason: "format" };
  const at = opts.atMs ?? Date.now();
  const window = opts.window ?? 1;
  const counter = totpCounter(at);
  for (let drift = -window; drift <= window; drift += 1) {
    const candidate = counter + drift;
    const expected = hotp(base32Decode(secretBase32), candidate);
    const a = Buffer.from(expected);
    const b = Buffer.from(normalised);
    if (a.length === b.length && timingSafeEqual(a, b)) {
      if (opts.lastCounter && candidate <= opts.lastCounter) return { valid: false, reason: "replay" };
      return { valid: true, counter: candidate };
    }
  }
  return { valid: false, reason: "mismatch" };
}

export function otpauthUri(params: { secret: string; account: string; issuer: string }): string {
  const label = `${encodeURIComponent(params.issuer)}:${encodeURIComponent(params.account)}`;
  const query = new URLSearchParams({
    secret: params.secret,
    issuer: params.issuer,
    algorithm: "SHA1",
    digits: "6",
    period: "30",
  });
  return `otpauth://totp/${label}?${query.toString()}`;
}

/** Group recovery codes for legibility; stored only as Argon2id hashes. */
export function generateRecoveryCodes(count = 8): string[] {
  return Array.from({ length: count }, () => {
    const raw = randomBytes(10).toString("base64url").replace(/[-_]/g, "").toLowerCase();
    return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
  });
}
