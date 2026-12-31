/**
 * Permanent Unheard India case identity.
 *
 * Format: #UIXXYYZZ — UI prefix, two random digits, two random uppercase
 * letters, two random digits (7 random characters = 36 bits of entropy in
 * ~6.7M combinations). Generated with crypto.randomInt (CSPRNG, unbiased).
 * Issuance is retried inside a transaction; the database enforces uniqueness.
 */
import { randomInt } from "node:crypto";

export const CASE_ID_PATTERN = /^#UI\d{2}[A-Z]{2}\d{2}$/;
const DIGITS = "0123456789";
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function generateCaseId(): string {
  const pick = (alphabet: string) => alphabet[randomInt(alphabet.length)];
  return `#UI${pick(DIGITS)}${pick(DIGITS)}${pick(LETTERS)}${pick(LETTERS)}${pick(DIGITS)}${pick(DIGITS)}`;
}

export function isValidCaseId(value: string): boolean {
  return CASE_ID_PATTERN.test(value);
}

/** `/case/UI42AB78` — the hash is display-only and never part of the URL. */
export function caseUrlPath(permanentId: string): string {
  return `/case/${permanentId.replace(/^#/, "")}`;
}

export function caseUrl(permanentId: string, siteUrl: string): string {
  return `${siteUrl.replace(/\/$/, "")}${caseUrlPath(permanentId)}`;
}

/** Accept `UI42AB78`, `#UI42AB78`, `ui42ab78` and return the canonical form. */
export function normaliseCaseIdInput(input: string): string | null {
  const cleaned = input.trim().toUpperCase().replace(/^#/, "");
  if (!/^UI\d{2}[A-Z]{2}\d{2}$/.test(cleaned)) return null;
  return `#${cleaned}`;
}

/**
 * Canonical QR payload. Contains ONLY immutable identity information:
 * permanent URL, permanent ID, short description and the site name.
 * Nothing mutable (status, priority, statistics, recent developments) is
 * admissible here — the payload hash is pinned at issuance and immutable.
 */
export interface IdentityPayload {
  v: 1;
  id: string;
  url: string;
  titleAtIssue: string;
  description: string;
  publisher: "Unheard India";
}

export function buildIdentityPayload(params: {
  permanentId: string;
  siteUrl: string;
  shortDescription: string;
  titleAtIssue: string;
}): IdentityPayload {
  const description = params.shortDescription.trim().slice(0, 160);
  return {
    v: 1,
    id: params.permanentId,
    url: caseUrl(params.permanentId, params.siteUrl),
    titleAtIssue: params.titleAtIssue.trim().slice(0, 120),
    description,
    publisher: "Unheard India",
  };
}

export function identityPayloadText(payload: IdentityPayload): string {
  // Human-readable payload encoded into the QR code. The URL is first so a
  // scanner that only understands URLs still lands on the canonical page.
  return payload.url;
}
