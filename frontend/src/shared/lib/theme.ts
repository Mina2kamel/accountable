// Light or dark mode (Decision 13, G9). The choice is kept in localStorage and shown by
// data-theme="dark" on <html>, which switches the tokens in tokens.css.
// index.html has a tiny inline copy of readTheme() that applies a saved dark mode before the
// first paint. Keep the two in step: same key, same "dark" value.
import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

export const THEME_KEY = "accountable-theme";

/** The saved choice. Light unless "dark" was saved, including when storage can't be used. */
export function readTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light"; // Storage blocked: the default, as G9 says.
  }
}

/** Save the choice. If storage can't be used, the mode still changes but isn't remembered. */
export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage blocked or full: nothing more to do; the mode lasts until the page reloads.
  }
}

/** The mode on screen now, from the attribute on <html>. */
export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

const listeners = new Set<() => void>();

/** Switch the whole app to `theme` at once, and remember it. */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === "dark") root.dataset.theme = "dark";
  else delete root.dataset.theme;
  saveTheme(theme);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The current mode and a way to change it. Starts from <html>, which index.html already set. */
export function useTheme(): { theme: Theme; setTheme: (theme: Theme) => void } {
  const theme = useSyncExternalStore(subscribe, currentTheme);
  return { theme, setTheme: applyTheme };
}
