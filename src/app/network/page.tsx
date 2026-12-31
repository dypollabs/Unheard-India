import type { Metadata } from "next";
import Link from "next/link";
import { getNetwork } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Case network",
  description:
    "Documented associations between cases, people, organisations and locations in the Unheard India archive, with provenance labels and a full table alternative. A shared node is not evidence of wrongdoing.",
  alternates: { canonical: "/network" },
};

const KIND_COLOUR: Record<string, string> = {
  case: "var(--saffron)",
  person: "var(--indigo)",
  organisation: "var(--green)",
  location: "var(--ochre)",
};

export default async function NetworkPage() {
  const { nodes, edges } = await getNetwork(8);

  // Deterministic radial layout: cases on an inner ring, associated entities
  // outside them. Computed on the server so the SVG is static and accessible.
  const caseNodes = nodes.filter((n) => n.kind === "case");
  const otherNodes = nodes.filter((n) => n.kind !== "case");
  const size = 760;
  const centre = size / 2;
  const positions = new Map<string, { x: number; y: number }>();
  caseNodes.forEach((node, index) => {
    const angle = (index / Math.max(caseNodes.length, 1)) * Math.PI * 2 - Math.PI / 2;
    positions.set(node.id, { x: centre + Math.cos(angle) * 130, y: centre + Math.sin(angle) * 130 });
  });
  otherNodes.forEach((node, index) => {
    const angle = (index / Math.max(otherNodes.length, 1)) * Math.PI * 2 - Math.PI / 2;
    const radius = 250 + (index % 3) * 22;
    positions.set(node.id, { x: centre + Math.cos(angle) * radius, y: centre + Math.sin(angle) * radius });
  });

  return (
    <div className="wrap" style={{ paddingBlock: "2rem 3rem" }}>
      <p className="eyebrow">Network · {nodes.length} nodes, {edges.length} documented links</p>
      <h1 className="section-title" style={{ fontSize: "var(--text-2xl)", marginBottom: "0.5rem" }}>
        Case network
      </h1>
      <p className="muted measure">
        Nodes are published cases and the people, organisations and places their records name. Edges mean
        &ldquo;documented in the same record&rdquo;. They do not imply collusion, coordination, causation or guilt, and a
        shared node is never presented as proof of a relationship beyond the cited records.
      </p>

      <div className="notice" data-tone="neutral" style={{ marginTop: "1.25rem" }}>
        Dense graphs mislead. Only {caseNodes.length} cases are plotted; the table below lists every link so the same
        information is available without reading a diagram.
      </div>

      <div style={{ marginTop: "1.25rem", border: "1px solid var(--line)", borderRadius: "var(--radius)", background: "var(--paper-raised)", overflow: "hidden" }}>
        <svg
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={`Network diagram of ${caseNodes.length} cases and ${otherNodes.length} related entities. A table alternative follows.`}
          style={{ width: "100%", height: "auto" }}
        >
          <defs>
            <marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 z" fill="var(--line-strong)" />
            </marker>
          </defs>
          {edges.map((edge, index) => {
            const from = positions.get(edge.from);
            const to = positions.get(edge.to);
            if (!from || !to) return null;
            return (
              <line
                key={`${edge.from}-${edge.to}-${index}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke="var(--line-strong)"
                strokeWidth={1}
                opacity={0.55}
              />
            );
          })}
          {nodes.map((node) => {
            const position = positions.get(node.id);
            if (!position) return null;
            const isCase = node.kind === "case";
            const label = isCase ? node.label.split(" · ")[0] : node.label;
            return (
              <g key={node.id}>
                <circle
                  cx={position.x}
                  cy={position.y}
                  r={isCase ? 9 : 6}
                  fill={KIND_COLOUR[node.kind] ?? "var(--ink-muted)"}
                  stroke="var(--paper)"
                  strokeWidth={2}
                />
                <text
                  x={position.x}
                  y={position.y - (isCase ? 14 : 11)}
                  textAnchor="middle"
                  fontSize={isCase ? 11 : 10}
                  fill="var(--ink-soft)"
                  fontFamily="var(--font-body)"
                >
                  {label.length > 26 ? `${label.slice(0, 25)}…` : label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="chips" style={{ marginTop: "0.75rem" }}>
        {Object.entries(KIND_COLOUR).map(([kind, colour]) => (
          <span className="chip" key={kind}>
            <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 999, background: colour, display: "inline-block" }} />
            {kind}
          </span>
        ))}
      </div>

      <section className="section">
        <h2 className="section-title" style={{ fontSize: "var(--text-lg)", marginBottom: "0.6rem" }}>
          Table alternative
        </h2>
        <div className="table-scroll">
          <table className="data-table">
            <caption className="sr-only">Documented case associations</caption>
            <thead>
              <tr>
                <th scope="col">Case</th>
                <th scope="col">Linked entity</th>
                <th scope="col">Entity type</th>
                <th scope="col">Provenance</th>
              </tr>
            </thead>
            <tbody>
              {edges.map((edge, index) => {
                const from = nodes.find((n) => n.id === edge.from);
                const to = nodes.find((n) => n.id === edge.to);
                if (!from || !to) return null;
                return (
                  <tr key={`${edge.from}-${edge.to}-${index}`}>
                    <td>{from.label.split(" · ")[1] ?? from.label}</td>
                    <td>{to.label}</td>
                    <td>
                      <span className="badge badge-plain" style={{ color: KIND_COLOUR[to.kind] }}>
                        {to.kind}
                      </span>
                    </td>
                    <td className="small muted">Named in the case record</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!edges.length ? <div className="empty-state">No documented associations plotted.</div> : null}
        <p className="small muted" style={{ marginTop: "0.85rem" }}>
          For larger archives this view would be paginated or filtered by entity type; the current limit keeps rendering
          cost predictable on low-end devices. Browse <Link href="/archive">the complete archive</Link> for the full set.
        </p>
      </section>
    </div>
  );
}
