/** Light or dark. public/theme.js applies the saved (or system) theme before the page paints. */
export type Theme = "light" | "dark";

const THEME_KEY = "gddforge:theme";
const THEME_COLOR: Record<Theme, string> = { light: "#f4f1eb", dark: "#0d131c" };

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

/** Applies a theme and remembers it, so the system setting no longer decides. */
export function setTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* storage blocked: the choice lasts until the page is closed */
  }
}
