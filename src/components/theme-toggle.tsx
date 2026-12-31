"use client";

/**
 * Manual theme selection from the footer. The choice is written to a cookie so
 * the server can render the correct theme on the next request (no flash of the
 * wrong theme). Light is the default.
 */
import { useEffect, useState } from "react";

type Theme = "light" | "dark";

export function ThemeToggle({ initial }: { initial: Theme }) {
  const [theme, setTheme] = useState<Theme>(initial);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function choose(next: Theme) {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    document.cookie = `ui-theme=${next}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <div className="theme-toggle" role="group" aria-label="Colour theme">
      <span aria-hidden="true" style={{ opacity: 0.6 }}>◐</span>
      <button type="button" aria-pressed={theme === "light"} onClick={() => choose("light")}>
        Light
      </button>
      <button type="button" aria-pressed={theme === "dark"} onClick={() => choose("dark")}>
        Dark
      </button>
    </div>
  );
}
