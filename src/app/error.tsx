"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * Route-level error boundary. Visitors see a branded, non-technical message;
 * the error digest is displayed so it can be quoted to the editorial desk, but
 * no stack trace or internal detail is exposed.
 */
export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Server-side logs already hold the structured error; this is a client
    // breadcrumb only, with no payload or personal data.
    console.error(JSON.stringify({ event: "route.error", digest: error.digest ?? null }));
  }, [error]);

  return (
    <div className="wrap error-page">
      <p className="error-code">SOMETHING WENT WRONG</p>
      <h1 style={{ fontSize: "var(--text-xl)" }}>This page could not be loaded.</h1>
      <p className="muted">
        The archive is still available. You can retry this page or return to the homepage. If the problem continues,
        please report it through the contact page and quote the reference below.
      </p>
      {error.digest ? <p className="mono small muted">Reference: {error.digest}</p> : null}
      <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
        <button className="btn" type="button" onClick={reset}>
          Try again
        </button>
        <Link className="btn btn-secondary" href="/">
          Homepage
        </Link>
        <Link className="btn btn-secondary" href="/contact">
          Report a problem
        </Link>
      </div>
    </div>
  );
}
