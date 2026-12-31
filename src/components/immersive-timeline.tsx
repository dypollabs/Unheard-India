"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CaseEvent } from "@/lib/queries";
import { ConfidenceBadge } from "./badges";
import { formatEventDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n";

/**
 * Immersive case mode: a full-screen, bottom-to-top reading of the documented
 * chronology.
 *
 * The single winding path is derived from the event count; branching is shown
 * as a labelled track on each node (the "tree" is branching logic, not a drawn
 * tree). Related materials — citations, people, places, media — sit beside the
 * selected node on wide screens and below it on narrow screens. Scroll-driven
 * behaviour uses IntersectionObserver, so long timelines stay cheap, and the
 * whole experience is disabled under prefers-reduced-motion.
 */
export function ImmersiveTimeline({
  title,
  permanentId,
  events,
  sources,
  branches,
  locale,
  onClose,
}: {
  title: string;
  permanentId: string;
  events: CaseEvent[];
  sources: { number: number; id: string; title: string; url: string | null; credibility: string; publisher: string | null }[];
  branches: { id: string; label: string; kind: string }[];
  locale: Locale;
  onClose: () => void;
}) {
  const [activeId, setActiveId] = useState<string | null>(events[0]?.id ?? null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [reduced, setReduced] = useState(false);

  const branchLabels = useMemo(() => new Map(branches.map((b) => [b.id, b.label])), [branches]);

  // Continuous winding path: alternating cubic segments down the stage.
  const pathD = useMemo(() => {
    const segments = Math.max(events.length - 1, 1);
    let d = "M 50 0";
    for (let i = 0; i < segments; i += 1) {
      const y1 = (i + 0.33) * (100 / segments);
      const y2 = (i + 0.66) * (100 / segments);
      const y3 = (i + 1) * (100 / segments);
      const swing = i % 2 === 0 ? 76 : 24;
      d += ` C 50 ${y1}, ${swing} ${y2}, 50 ${y3}`;
    }
    return d;
  }, [events.length]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(media.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onScroll = () => {
      const max = stage.scrollHeight - stage.clientHeight;
      setProgress(max > 0 ? Math.min(stage.scrollTop / max, 1) : 0);
    };
    stage.addEventListener("scroll", onScroll, { passive: true });
    return () => stage.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActiveId(visible.target.getAttribute("data-event-id"));
      },
      { root: stage, threshold: [0.2, 0.6] },
    );
    stage.querySelectorAll("[data-event-id]").forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [events.length]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const ordered = [...events].reverse(); // bottom-to-top reading
  const active = events.find((e) => e.id === activeId) ?? events[0];

  return (
    <div className="immersive" role="dialog" aria-modal="true" aria-label={`Immersive timeline: ${title}`}>
      <div className="immersive-bar">
        <strong style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}>{title}</strong>
        <span className="case-id">{permanentId}</span>
        <div className="immersive-progress" aria-hidden="true">
          <span style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
        <label className="sr-only" htmlFor="immersive-jump">
          Jump to event
        </label>
        <select
          id="immersive-jump"
          value={activeId ?? ""}
          onChange={(event) => {
            const node = document.querySelector(`[data-event-id="${event.target.value}"]`);
            node?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
            setActiveId(event.target.value);
          }}
          style={{ maxWidth: 260 }}
        >
          {events.map((event) => (
            <option value={event.id} key={event.id}>
              {formatEventDate(event)} — {event.title}
            </option>
          ))}
        </select>
        <button className="btn btn-secondary btn-sm" type="button" onClick={onClose}>
          Exit immersive
        </button>
      </div>

      <div className="immersive-stage" ref={stageRef}>
        <div className="immersive-track">
          <svg className="immersive-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d={pathD} fill="none" stroke="var(--line-strong)" strokeWidth="0.4" vectorEffect="non-scaling-stroke" />
          </svg>

          {ordered.map((event, index) => {
            const side = index % 2 === 0 ? "left" : "right";
            return (
              <div
                className="imm-node"
                key={event.id}
                data-event-id={event.id}
                data-side={side}
                data-active={event.id === activeId}
                data-branch={Boolean(event.branchId)}
              >
                <button
                  type="button"
                  className="imm-node-button"
                  onClick={() => setActiveId(event.id)}
                  aria-expanded={event.id === activeId}
                >
                  <div className="imm-date">
                    <time dateTime={event.eventDate ?? undefined}>{formatEventDate(event)}</time>
                    {event.branchId ? <span className="branch-tag" style={{ marginLeft: "0.4rem" }}>{branchLabels.get(event.branchId) ?? "Track"}</span> : null}
                  </div>
                  <h3 className="imm-title">{event.title}</h3>
                  <p className="imm-desc">{event.description}</p>
                  <div style={{ marginTop: "0.5rem", display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                    <ConfidenceBadge state={event.confidence} locale={locale} />
                    <span className="badge badge-plain">{event.eventType}</span>
                  </div>
                </button>

                {event.id === activeId ? (
                  <div className="imm-panel">
                    {event.citations.length ? (
                      <>
                        <h4>Related materials</h4>
                        <ul>
                          {event.citations.map((citation) => {
                            const source = sources.find((s) => s.number === citation.number);
                            return (
                              <li key={citation.number}>
                                [{citation.number}]{" "}
                                {source?.url ? (
                                  <a href={source.url} target="_blank" rel="noopener noreferrer nofollow">
                                    {citation.title}
                                  </a>
                                ) : (
                                  citation.title
                                )}
                                {source?.publisher ? <span className="muted"> — {source.publisher}</span> : null}
                                <span className="cite-ref" style={{ marginLeft: "0.35rem" }}>{citation.credibility.replace(/_/g, " ")}</span>
                              </li>
                            );
                          })}
                        </ul>
                      </>
                    ) : (
                      <p className="small muted" style={{ margin: 0 }}>
                        No citation recorded for this event.
                      </p>
                    )}

                    {event.people.length ? (
                      <>
                        <h4>People</h4>
                        <p style={{ margin: 0 }}>{event.people.map((p) => (p.role ? `${p.name} (${p.role})` : p.name)).join(" · ")}</p>
                      </>
                    ) : null}
                    {event.locations.length ? (
                      <>
                        <h4>Locations</h4>
                        <p style={{ margin: 0 }}>{event.locations.map((l) => l.name).join(" · ")}</p>
                      </>
                    ) : null}
                    {event.media.length ? (
                      <>
                        <h4>Media</h4>
                        {event.media.map((media) => (
                          <figure key={media.url} style={{ margin: 0 }}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={media.url} alt={media.alt} width={480} height={270} loading="lazy" style={{ borderRadius: 6 }} />
                            <figcaption className="small muted">{media.caption}{media.isIllustrative ? " · Illustrative" : ""}</figcaption>
                          </figure>
                        ))}
                      </>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
