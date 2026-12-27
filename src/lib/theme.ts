/**
 * Light or dark. The system setting applies unless the user picked the other one, which is kept
 * in a cookie so the server can render it (no flash, and no inline script for the CSP).
 */
export type Theme = "light" | "dark";

export const THEME_COOKIE = "theme";

const CHANGED = "themechange";
const darkQuery = () => window.matchMedia("(prefers-color-scheme: dark)");

const systemTheme = (): Theme => (darkQuery().matches ? "dark" : "light");

export function currentTheme(): Theme {
  const chosen = document.documentElement.dataset.theme;
  return chosen === "light" || chosen === "dark" ? chosen : systemTheme();
}

export function applyTheme(theme: Theme): void {
  // Choosing what the system already uses goes back to following the system.
  const follow = theme === systemTheme();
  if (follow) delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  const age = follow ? 0 : 60 * 60 * 24 * 365;
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=${age}; SameSite=Lax`;
  window.dispatchEvent(new Event(CHANGED));
}

export function subscribeTheme(change: () => void): () => void {
  const query = darkQuery();
  query.addEventListener("change", change);
  window.addEventListener(CHANGED, change);
  return () => {
    query.removeEventListener("change", change);
    window.removeEventListener(CHANGED, change);
  };
}
