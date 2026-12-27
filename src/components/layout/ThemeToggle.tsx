"use client";

import { useSyncExternalStore } from "react";
import { applyTheme, currentTheme, subscribeTheme } from "@/lib/theme";

/** Switches between light and dark. Until then the app follows the system setting. */
export function ThemeToggle() {
  // The server cannot know the system setting, so the icon appears once in the browser.
  const theme = useSyncExternalStore(subscribeTheme, currentTheme, () => null);
  const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={() => applyTheme(theme === "dark" ? "light" : "dark")}
      aria-label={label}
      title={label}
      className="grid size-8.5 shrink-0 place-items-center rounded-full border border-line bg-paper text-base text-ink hover:bg-hover"
    >
      <span aria-hidden="true">{theme === null ? "" : theme === "dark" ? "☀️" : "🌙"}</span>
    </button>
  );
}
