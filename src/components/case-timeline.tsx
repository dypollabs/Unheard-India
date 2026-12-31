import type { CaseEvent } from "@/lib/queries";
import { ConfidenceBadge } from "./badges";
import { formatEventDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n";

/**
 * The editorial timeline. Every event carries its documented date precision and
 * a confidence state; citations resolve to the numbered references section via
 * anchors. Uncertain dates are rendered as documented, never normalised into a
 * false exact date.
 */
export function CaseTimeline({
  events,
  branches,
  locale,
}: {
  events: CaseEvent[];
  branches: { id: string; label: string; kind: string; description: string | null }[];
  locale: Locale;
}) {
  if (!events.length) {
    return <div className="empty-state">No documented timeline events have been published for this case.</div>;
  }

  const branchLabels = new Map(branches.map((b) => [b.id, b.label]));

  return (
    <>
      {branches.length > 1 ? (
        <div className="chips" style={{ marginBottom: "1rem" }}>
          <span className="small muted">Documented tracks:</span>
          {branches.map((branch) => (
            <span className="chip" key={branch.id} title={branch.description ?? undefined}>
              <span className="branch-tag">{branch.kind}</span> {branch.label}
            </span>
          ))}
        </div>
      ) : null}

      <ol className="timeline">
        {events.map((event) => (
          <li
            className="tl-item"
            id={`event-${event.id}`}
            key={event.id}
            data-confidence={event.confidence}
          >
            <div className="tl-date">
              <time dateTime={event.eventDate ?? undefined}>{formatEventDate(event)}</time>
              <ConfidenceBadge state={event.confidence} locale={locale} />
              {event.branchId ? <span className="branch-tag">{branchLabels.get(event.branchId) ?? "Track"}</span> : null}
              <span className="mono" style={{ opacity: 0.6 }}>{event.eventType}</span>
            </div>
            <h3 className="tl-heading">{event.title}</h3>
            <p className="tl-desc">{event.description}</p>

            {event.people.length ? (
              <p className="small muted" style={{ marginTop: "0.35rem" }}>
                People: {event.people.map((p) => (p.role ? `${p.name} (${p.role})` : p.name)).join(" · ")}
              </p>
            ) : null}
            {event.locations.length ? (
              <p className="small muted" style={{ marginTop: "0.15rem" }}>
                Locations: {event.locations.map((l) => l.name).join(" · ")}
              </p>
            ) : null}

            {event.citations.length ? (
              <div className="tl-cites">
                {event.citations.map((citation) => (
                  <a className="cite-ref" href={`#ref-${citation.number}`} key={citation.sourceId} title={citation.title}>
                    [{citation.number}]
                  </a>
                ))}
              </div>
            ) : (
              <p className="small" style={{ marginTop: "0.4rem", color: "var(--ink-muted)" }}>
                No citation recorded for this event.
              </p>
            )}

            {event.media.length ? (
              <div style={{ display: "grid", gap: "0.5rem", marginTop: "0.75rem" }}>
                {event.media.map((media) => (
                  <figure key={media.url} style={{ margin: 0 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={media.url}
                      alt={media.alt}
                      width={640}
                      height={360}
                      loading="lazy"
                      decoding="async"
                      style={{ borderRadius: "var(--radius)", border: "1px solid var(--line)", objectFit: "cover" }}
                    />
                    <figcaption className="small muted" style={{ marginTop: "0.25rem" }}>
                      {media.caption}
                      {media.isIllustrative ? " · Illustrative media, not documentary evidence." : ""}
                      {media.credit ? ` · ${media.credit}` : ""}
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : null}
          </li>
        ))}
      </ol>
    </>
  );
}
