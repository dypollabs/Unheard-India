'use client';

import { useMemo, useState } from 'react';
import type { FaqEntry, Locale } from '@/lib/types';
import { t } from '@/lib/format';

export function FaqClient({ items, locale }: { items: FaqEntry[]; locale: Locale }) {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<string>('all');

  const topics = useMemo(() => Array.from(new Set(items.map((i) => i.topic))), [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (topic !== 'all' && item.topic !== topic) return false;
      if (!q) return true;
      return `${item.question.en} ${item.question.hi ?? ''} ${item.answer.en} ${item.answer.hi ?? ''}`.toLowerCase().includes(q);
    });
  }, [items, query, topic]);

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-col sm:flex-row gap-3">
        <label htmlFor="faq-search" className="sr-only">Search frequently asked questions</label>
        <input
          id="faq-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search questions (Case ID, heatmap, PDF, Hindi, privacy)"
          className="flex-1 h-11 px-3 text-base sm:text-sm bg-bg-elevated border border-rule-strong rounded-full text-ink"
        />
        <select
          aria-label="Filter FAQ topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="h-11 px-3 text-sm bg-bg-elevated border border-rule-strong rounded-full text-ink capitalize"
        >
          <option value="all">All topics</option>
          {topics.map((tp) => (
            <option key={tp} value={tp}>{tp}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-ink-muted bg-bg-elevated border border-rule rounded-2xl p-6">
          No FAQ entries match that filter.
        </p>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <details key={item.id} className="bg-bg-elevated border border-rule rounded-2xl p-5">
              <summary className="font-display text-xl font-medium text-ink cursor-pointer">
                {t(item.question, locale)}
              </summary>
              <p className="mt-3 text-sm text-ink-secondary leading-relaxed">{t(item.answer, locale)}</p>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
