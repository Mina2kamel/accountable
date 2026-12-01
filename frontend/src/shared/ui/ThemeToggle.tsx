import { Moon, Sun } from "lucide-react";

import { useTheme } from "../lib/theme";

/** The sun/moon button at the right of the top bar (G9). */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const dark = theme === "dark";
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  const Icon = dark ? Sun : Moon;
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={label}
      title={label}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      <Icon size={17} strokeWidth={2} aria-hidden data-icon={dark ? "sun" : "moon"} />
    </button>
  );
}
