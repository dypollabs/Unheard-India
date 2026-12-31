/** Date, number and text formatting shared by server components. */
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_HI = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];

export function formatDate(value: string | Date | null | undefined, locale: "en" | "hi" = "en"): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value.length <= 10 ? `${value}T00:00:00Z` : value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  const months = locale === "hi" ? MONTHS_HI : MONTHS;
  return `${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function formatMonthYear(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value.length <= 10 ? `${value}T00:00:00Z` : value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** Date as documented, honouring precision so we never imply false accuracy. */
export function formatEventDate(event: {
  eventDate: string | null;
  dateLabel: string | null;
  datePrecision: string;
}): string {
  if (event.dateLabel) return event.dateLabel;
  if (!event.eventDate) return "Date not recorded";
  const date = new Date(`${event.eventDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return event.eventDate;
  switch (event.datePrecision) {
    case "year":
      return String(date.getUTCFullYear());
    case "month":
      return formatMonthYear(date);
    case "approximate":
      return `c. ${formatDate(date)}`;
    case "unknown":
      return "Date unknown";
    default:
      return formatDate(date);
  }
}

export function yearOf(value: string | Date | null | undefined): number | null {
  if (!value) return null;
  const date = typeof value === "string" ? new Date(value.length <= 10 ? `${value}T00:00:00Z` : value) : value;
  return Number.isNaN(date.getTime()) ? null : date.getUTCFullYear();
}

export function pluralise(count: number, singular: string, plural?: string): string {
  return `${count.toLocaleString("en-IN")} ${count === 1 ? singular : plural ?? `${singular}s`}`;
}

export function formatNumber(value: number): string {
  return value.toLocaleString("en-IN");
}

export interface Segment {
  text: string;
  hit: boolean;
}

/** Split text into highlightable segments for search results (no HTML injection). */
export function highlightSegments(text: string, terms: string[]): Segment[] {
  if (!terms.length || !text) return [{ text, hit: false }];
  const escaped = terms
    .filter((t) => t.length >= 2)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!escaped.length) return [{ text, hit: false }];
  const pattern = new RegExp(`(${escaped.join("|")})`, "gi");
  return text
    .split(pattern)
    .filter((part) => part !== "")
    .map((part) => ({ text: part, hit: new RegExp(`^(${escaped.join("|")})$`, "i").test(part) }));
}

/** First paragraph(s) of a body field rendered as prose. */
export function paragraphs(body: string | null | undefined): string[] {
  if (!body) return [];
  return body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function readingTime(body: string | null | undefined): number {
  if (!body) return 1;
  const words = body.split(/\s+/).length;
  return Math.max(1, Math.round(words / 220));
}

export function truncate(text: string, length = 160): string {
  if (text.length <= length) return text;
  return `${text.slice(0, length).replace(/\s+\S*$/, "")}…`;
}
