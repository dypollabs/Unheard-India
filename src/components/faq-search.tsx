"use client";

import { useMemo, useState } from "react";

interface Entry {
  id: string;
  topic: string;
  question_en: string;
  answer_en: string;
}

/** Searchable FAQ, grouped by topic. Filtering is client-side over published entries only. */
export function FaqSearch({ entries }: { entries: Entry[] }) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("all");

  const topics = useMemo(() => Array.from(new Set(entries.map((e) => e.topic))).sort(), [entries]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return entries.filter((entry) => {
      const matchesTopic = topic === "all" || entry.topic === topic;
      const matchesQuery =
        !needle || entry.question_en.toLowerCase().includes(needle) || entry.answer_en.toLowerCase().includes(needle);
      return matchesTopic && matchesQuery;
    });
  }, [entries, query, topic]);

  const grouped = useMemo(() => {
    const map = new Map<string, Entry[]>();
    for (const entry of filtered) {
      const list = map.get(entry.topic) ?? [];
      list.push(entry);
      map.set(entry.topic, list);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  return (
    <>
      <div className="filters" style={{ marginTop: "1.25rem" }}>
        <div className="field">
          <label htmlFor="faq-q">Search questions</label>
          <input id="faq-q" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. QR code, corrections, Case ID" />
        </div>
        <div className="field">
          <label htmlFor="faq-topic">Topic</label>
          <select id="faq-topic" value={topic} onChange={(event) => setTopic(event.target.value)}>
            <option value="all">All topics</option>
            {topics.map((item) => (
              <option key={item} value={item}>
                {item.replace(/-/g, " ")}
              </option>
            ))}
          </select>
        </div>
        <div className="field" style={{ alignSelf: "end" }}>
          <span className="small muted" aria-live="polite">
            {filtered.length} of {entries.length} entries
          </span>
        </div>
      </div>

      {grouped.map(([groupTopic, items]) => (
        <section className="case-section" key={groupTopic}>
          <h2 style={{ textTransform: "capitalize" }}>{groupTopic.replace(/-/g, " ")}</h2>
          <div style={{ display: "grid", gap: "0.5rem" }}>
            {items.map((entry) => (
              <details className="admin-card" key={entry.id} style={{ margin: 0 }}>
                <summary style={{ cursor: "pointer", fontWeight: 600 }}>{entry.question_en}</summary>
                <p className="small" style={{ marginTop: "0.6rem", marginBottom: 0, color: "var(--ink-soft)" }}>
                  {entry.answer_en}
                </p>
              </details>
            ))}
          </div>
        </section>
      ))}

      {!filtered.length ? (
        <div className="empty-state" style={{ marginTop: "1rem" }}>
          No matching entries. Try a shorter phrase, or open the <a href="/contact">contact page</a>.
        </div>
      ) : null}
    </>
  );
}
