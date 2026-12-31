import Link from "next/link";

/**
 * The permanent Case ID, displayed everywhere a case is referenced.
 * The href omits the leading # — the canonical URL is /case/UI42AB78.
 */
export function CaseId({ id, linked = true, label }: { id: string; linked?: boolean; label?: string }) {
  const display = id.startsWith("#") ? id : `#${id}`;
  const path = `/case/${id.replace(/^#/, "")}`;
  if (!linked) {
    return (
      <span className="case-id" aria-label={`${label ?? "Case ID"} ${display}`}>
        {display}
      </span>
    );
  }
  return (
    <Link className="case-id" href={path} aria-label={`${label ?? "Case ID"} ${display}`}>
      {display}
    </Link>
  );
}
