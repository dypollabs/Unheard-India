"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { StateFacts } from "@/lib/queries";

type Layer = "combined" | "sensitivity" | "pending" | "elapsed";

const LAYERS: { key: Layer; label: string; explanation: string }[] = [
  { key: "combined", label: "Combined", explanation: "Unweighted mean of the three documented indicators (see methodology)." },
  { key: "sensitivity", label: "Sensitivity", explanation: "Mean published sensitivity level of cases in the window." },
  { key: "pending", label: "Pending cases", explanation: "Cases whose status is ongoing, unresolved or under review." },
  { key: "elapsed", label: "Elapsed time", explanation: "Mean days since the last documented event, for open cases only." },
];

/** Muted green → muted red. Never the only signal: values are always printed. */
function heatColour(value: number | null): string {
  if (value === null) return "var(--paper-sunk)";
  const t = Math.min(Math.max(value, 0), 1);
  // green (28, 91, 71) → ochre (176, 138, 44) → red (138, 47, 47)
  const stops = [
    { at: 0, rgb: [214, 232, 223] },
    { at: 0.5, rgb: [238, 213, 160] },
    { at: 1, rgb: [222, 168, 158] },
  ];
  const lower = t <= 0.5 ? stops[0] : stops[1];
  const upper = t <= 0.5 ? stops[1] : stops[2];
  const ratio = t <= 0.5 ? t / 0.5 : (t - 0.5) / 0.5;
  const rgb = lower.rgb.map((channel, index) => Math.round(channel + (upper.rgb[index] - channel) * ratio));
  return `rgb(${rgb.join(" ")})`;
}

function valueFor(state: StateFacts, layer: Layer): number | null {
  switch (layer) {
    case "sensitivity":
      return state.sensitivityScore;
    case "pending":
      return state.pendingScore;
    case "elapsed":
      return state.elapsedScore;
    default:
      return state.combinedScore;
  }
}

export function StateMap({
  initial,
  minYear,
  maxYear,
  tiles,
}: {
  initial: StateFacts[];
  minYear: number;
  maxYear: number;
  tiles: { code: string; nameEn: string; col: number; row: number }[];
}) {
  const [layer, setLayer] = useState<Layer>("combined");
  const [facts, setFacts] = useState<StateFacts[]>(initial);
  const [start, setStart] = useState(minYear);
  const [end, setEnd] = useState(maxYear);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  const factsByCode = useMemo(() => new Map(facts.map((f) => [f.stateCode, f])), [facts]);
  const selectedFacts = selected ? factsByCode.get(selected) ?? null : null;

  const refetch = useCallback(
    async (nextStart: number, nextEnd: number) => {
      setLoading(true);
      try {
        const response = await fetch(`/api/states/heatmap?start=${nextStart}-01-01&end=${nextEnd}-12-31`, {
          headers: { accept: "application/json" },
        });
        if (response.ok) {
          const payload = (await response.json()) as { states: StateFacts[] };
          setFacts(payload.states);
        }
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (start === minYear && end === maxYear) return;
    const timeout = setTimeout(() => void refetch(start, end), 250);
    return () => clearTimeout(timeout);
  }, [start, end, minYear, maxYear, refetch]);

  const span = Math.max(maxYear - minYear, 1);
  const leftPct = ((start - minYear) / span) * 100;
  const rightPct = ((end - minYear) / span) * 100;

  function drag(handle: "start" | "end") {
    return (event: React.PointerEvent<HTMLButtonElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      const move = (moveEvent: PointerEvent) => {
        const rect = trackRef.current?.getBoundingClientRect();
        if (!rect) return;
        const ratio = Math.min(Math.max((moveEvent.clientX - rect.left) / rect.width, 0), 1);
        const year = Math.round(minYear + ratio * span);
        if (handle === "start") setStart(Math.min(year, end));
        else setEnd(Math.max(year, start));
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    };
  }

  const activeLayer = LAYERS.find((l) => l.key === layer)!;

  return (
    <>
      <div className="layer-toggle" role="group" aria-label="Heatmap layer">
        {LAYERS.map((option) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={layer === option.key}
            onClick={() => setLayer(option.key)}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="map-layout">
        <div>
          <div className="map-grid" role="group" aria-label="Schematic state and territory heatmap">
            {tiles.map((tile) => {
              const item = factsByCode.get(tile.code);
              const value = item ? valueFor(item, layer) : null;
              return (
                <button
                  key={tile.code}
                  type="button"
                  className="state-cell"
                  style={{
                    gridColumn: tile.col,
                    gridRow: tile.row,
                    background: item && item.coverage !== "none" ? heatColour(value) : undefined,
                    border: selected === tile.code ? "2px solid var(--ink)" : undefined,
                  }}
                  data-coverage={item?.coverage ?? "none"}
                  data-selected={selected === tile.code}
                  onClick={() => setSelected(tile.code)}
                  aria-label={`${tile.nameEn}: ${item ? item.caseCount : 0} cases, ${
                    value === null ? "insufficient coverage" : `${Math.round(value * 100)} percent of scale`
                  }`}
                  title={`${tile.nameEn} — ${item ? item.caseCount : 0} cases`}
                >
                  <span>
                    {tile.nameEn.split(" ")[0]}
                    <br />
                    <span className="cell-code">{item ? item.caseCount : 0}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="heat-legend">
            <span>Lower on this indicator</span>
            <span className="heat-scale" aria-hidden="true">
              {[0, 0.25, 0.5, 0.75, 1].map((step) => (
                <span key={step} style={{ background: heatColour(step) }} />
              ))}
            </span>
            <span>Higher</span>
            <span style={{ marginLeft: "auto" }}>Hatched tiles: fewer than 3 cases (insufficient coverage)</span>
          </div>

          <p className="small muted" style={{ marginTop: "0.5rem" }}>
            {activeLayer.explanation} This is a schematic tile layout, not a political map, and it carries no claim about
            borders. Colour shows relative position within this archive&rsquo;s holdings only — never about a state&rsquo;s
            people, government or institutions.
          </p>
        </div>

        <div>
          {selectedFacts ? (
            <div className="map-popup">
              <h3>{selectedFacts.nameEn}</h3>
              <dl className="kv">
                <dt>Published cases</dt>
                <dd>{selectedFacts.caseCount}</dd>
                <dt>Open / unresolved</dt>
                <dd>{selectedFacts.pendingCount}</dd>
                <dt>High sensitivity</dt>
                <dd>{selectedFacts.highSensitivityCount}</dd>
                <dt>Mean days since last event</dt>
                <dd>{selectedFacts.meanElapsedDays ?? "—"}</dd>
                <dt>Coverage</dt>
                <dd style={{ fontFamily: "var(--font-body)" }}>{selectedFacts.coverage}</dd>
              </dl>
              <p className="small muted" style={{ marginTop: "0.6rem" }}>
                {selectedFacts.coverage === "insufficient"
                  ? "Fewer than three records: no composite score is calculated for this state in the selected window."
                  : selectedFacts.coverage === "none"
                    ? "No published records in this window. Missing coverage is not evidence of absence."
                    : "Values describe the archive's documented records in the selected window."}
              </p>
              <Link className="btn btn-sm" href={`/states/${selectedFacts.stateCode.toLowerCase().replace("in-", "")}`}>
                Explore {selectedFacts.nameEn} archive
              </Link>
            </div>
          ) : (
            <div className="map-popup">
              <h3>Select a state or territory</h3>
              <p className="small muted">
                Choose a tile for a quick summary and a link into that state&rsquo;s complete archive. The table below the
                map lists every region with the same numbers in text form.
              </p>
            </div>
          )}

          <div className="range-slider">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "1rem" }}>
              <strong style={{ fontSize: "var(--text-sm)" }}>Date range</strong>
              <span className="mono small muted" aria-live="polite">
                {start}–{end} {loading ? "· updating…" : ""}
              </span>
            </div>
            <div className="range-track" ref={trackRef}>
              <div className="range-rail" />
              <div className="range-fill" style={{ left: `${leftPct}%`, width: `${Math.max(rightPct - leftPct, 0)}%` }} />
              <button
                type="button"
                className="range-handle"
                style={{ left: `${leftPct}%` }}
                onPointerDown={drag("start")}
                aria-label={`Start year ${start}`}
                role="slider"
                aria-valuemin={minYear}
                aria-valuemax={end}
                aria-valuenow={start}
                onKeyDown={(event) => {
                  if (event.key === "ArrowLeft") setStart(Math.max(start - 1, minYear));
                  if (event.key === "ArrowRight") setStart(Math.min(start + 1, end));
                }}
              />
              <button
                type="button"
                className="range-handle"
                style={{ left: `${rightPct}%` }}
                onPointerDown={drag("end")}
                aria-label={`End year ${end}`}
                role="slider"
                aria-valuemin={start}
                aria-valuemax={maxYear}
                aria-valuenow={end}
                onKeyDown={(event) => {
                  if (event.key === "ArrowLeft") setEnd(Math.max(end - 1, start));
                  if (event.key === "ArrowRight") setEnd(Math.min(end + 1, maxYear));
                }}
              />
            </div>
            <div className="range-labels">
              <span>{minYear}</span>
              <span>{maxYear}</span>
            </div>
            <p className="small muted" style={{ marginTop: "0.5rem", marginBottom: 0 }}>
              Drag either circular endpoint, or focus a handle and use the arrow keys. A case counts when it began on or
              before the end year and has a documented event on or after the start year (or no later event recorded).
            </p>
          </div>
        </div>
      </div>

      <details style={{ marginTop: "1.5rem" }}>
        <summary style={{ cursor: "pointer", fontSize: "var(--text-sm)", fontWeight: 600 }}>
          Text alternative: table of every state and territory
        </summary>
        <div className="table-scroll" style={{ marginTop: "0.75rem" }}>
          <table className="data-table">
            <caption className="sr-only">
              State and territory coverage, {start} to {end}
            </caption>
            <thead>
              <tr>
                <th scope="col">State / territory</th>
                <th scope="col">Cases</th>
                <th scope="col">Open</th>
                <th scope="col">High sensitivity</th>
                <th scope="col">Mean days since event</th>
                <th scope="col">Coverage</th>
                <th scope="col">Archive</th>
              </tr>
            </thead>
            <tbody>
              {[...facts]
                .sort((a, b) => b.caseCount - a.caseCount || a.nameEn.localeCompare(b.nameEn))
                .map((state) => (
                  <tr key={state.stateCode}>
                    <td>{state.nameEn}</td>
                    <td className="mono">{state.caseCount}</td>
                    <td className="mono">{state.pendingCount}</td>
                    <td className="mono">{state.highSensitivityCount}</td>
                    <td className="mono">{state.meanElapsedDays ?? "—"}</td>
                    <td>{state.coverage}</td>
                    <td>
                      <Link href={`/states/${state.stateCode.toLowerCase().replace("in-", "")}`}>Open</Link>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
