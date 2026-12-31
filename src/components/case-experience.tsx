"use client";

import { useState } from "react";
import { ImmersiveTimeline } from "./immersive-timeline";
import type { CaseEvent } from "@/lib/queries";
import type { Locale } from "@/lib/i18n";

interface Props {
  title: string;
  permanentId: string;
  locale: Locale;
  events: CaseEvent[];
  sources: { number: number; id: string; title: string; url: string | null; credibility: string; publisher: string | null }[];
  branches: { id: string; label: string; kind: string }[];
  children: React.ReactNode;
}

/**
 * Mode switch, available on the case page only. Normal mode is the default
 * server-rendered editorial page; immersive mode replaces it with the
 * full-screen timeline experience and restores scroll position on exit.
 */
export function CaseExperience({ title, permanentId, locale, events, sources, branches, children }: Props) {
  const [immersive, setImmersive] = useState(false);

  return (
    <>
      <div className="chips" style={{ marginBottom: "1rem" }} role="group" aria-label="Reading mode">
        <button
          type="button"
          className="chip"
          aria-pressed={!immersive}
          onClick={() => setImmersive(false)}
          style={{ background: !immersive ? "var(--ink)" : undefined, color: !immersive ? "var(--paper)" : undefined }}
        >
          Editorial view
        </button>
        <button
          type="button"
          className="chip"
          aria-pressed={immersive}
          onClick={() => setImmersive(true)}
          style={{ background: immersive ? "var(--ink)" : undefined, color: immersive ? "var(--paper)" : undefined }}
        >
          Immersive timeline
        </button>
      </div>

      {immersive ? (
        <ImmersiveTimeline
          title={title}
          permanentId={permanentId}
          events={events}
          sources={sources}
          branches={branches}
          locale={locale}
          onClose={() => setImmersive(false)}
        />
      ) : null}

      {children}
    </>
  );
}
