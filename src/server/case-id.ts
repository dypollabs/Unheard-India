import { randomInt } from 'node:crypto';
import QRCode from 'qrcode';
import { CASE_ID_REGEX } from '@/lib/format';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const TOTAL_ID_NAMESPACE = 100 * 26 * 26 * 100; // 6,760,000 IDs for #UIXXYYZZ

export function generateCandidateCaseId(): string {
  const xx = String(randomInt(0, 100)).padStart(2, '0');
  const y1 = LETTERS[randomInt(0, 26)] ?? 'A';
  const y2 = LETTERS[randomInt(0, 26)] ?? 'A';
  const zz = String(randomInt(0, 100)).padStart(2, '0');
  return `UI${xx}${y1}${y2}${zz}`;
}

export function isValidCaseId(caseId: string): boolean {
  return CASE_ID_REGEX.test(caseId);
}

/** Allocates a collision-free permanent Case ID using bounded retries and reports namespace pressure. */
export async function allocateUniqueCaseId(
  existsFn: (candidate: string) => Promise<boolean>,
  options: { maxAttempts?: number; usedCount?: number } = {},
): Promise<{ caseId: string; attempts: number; namespaceWarning: string | null }> {
  const maxAttempts = options.maxAttempts ?? 25;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const candidate = generateCandidateCaseId();
    const taken = await existsFn(candidate);
    if (!taken) {
      const used = options.usedCount ?? 0;
      const utilization = used / TOTAL_ID_NAMESPACE;
      const namespaceWarning =
        utilization >= 0.7
          ? `Case ID namespace is ${(utilization * 100).toFixed(1)}% utilized. Plan approved format expansion before exhaustion.`
          : null;
      return { caseId: candidate, attempts: attempt, namespaceWarning };
    }
  }
  throw new Error(`Unable to allocate unique Case ID after ${maxAttempts} attempts.`);
}

export interface ImmutableQrIdentityInput {
  caseId: string;
  canonicalBaseUrl: string;
  stableSummary: string;
}

/** Builds the immutable QR payload strictly from permanent identity fields (no mutable status/stats). */
export function buildImmutableQrPayload(input: ImmutableQrIdentityInput): string {
  if (!isValidCaseId(input.caseId)) {
    throw new Error(`Invalid permanent Case ID: ${input.caseId}`);
  }
  const base = input.canonicalBaseUrl.replace(/\/+$/, '');
  return JSON.stringify({
    id: input.caseId,
    url: `${base}/case/${input.caseId}`,
    summary: input.stableSummary.trim().slice(0, 160),
  });
}

export async function renderQrSvg(payload: string): Promise<string> {
  return QRCode.toString(payload, {
    type: 'svg',
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#1B1917',
      light: '#FFFDF9',
    },
  });
}

export async function renderQrPngBuffer(payload: string): Promise<Buffer> {
  return QRCode.toBuffer(payload, {
    type: 'png',
    width: 240,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#1B1917',
      light: '#FFFDF9',
    },
  });
}
