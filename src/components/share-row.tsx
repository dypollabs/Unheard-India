"use client";

import { useState } from "react";

/**
 * Sharing controls. Uses the Web Share API where available and falls back to
 * copying the canonical link. No third-party script is loaded, so no visitor
 * data is sent to a social network until the visitor chooses to share.
 */
export function ShareRow({ url, title, caseId }: { url: string; title: string; caseId: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${title} — ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: `${title} — ${caseId}`, url });
      } catch {
        /* visitor cancelled */
      }
    } else {
      await copy();
    }
  }

  return (
    <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" }}>
      <button type="button" className="btn btn-secondary btn-sm" onClick={share}>
        Share
      </button>
      <button type="button" className="btn btn-secondary btn-sm" onClick={copy}>
        {copied ? "Link copied" : "Copy link"}
      </button>
      <a
        className="btn btn-secondary btn-sm"
        href={`https://wa.me/?text=${encodeURIComponent(`${title} (${caseId}) ${url}`)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        WhatsApp
      </a>
      <a
        className="btn btn-secondary btn-sm"
        href={`https://x.com/intent/post?text=${encodeURIComponent(`${title} (${caseId})`)}&url=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        X
      </a>
      <a
        className="btn btn-secondary btn-sm"
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Facebook
      </a>
    </div>
  );
}
