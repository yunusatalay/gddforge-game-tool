/**
 * The official address of the app, without a trailing slash. index.html (the
 * canonical and sharing tags) and the exported documents take it from here,
 * so a copy published elsewhere changes it in this one place.
 */
export const SITE_URL = "https://gddforge.yunusatalay.com";

/** The source code, linked from the start page and the privacy notes. */
export const GITHUB_URL = "https://github.com/yunusatalay/gddforge-game-tool";

/** The app's name as printed in the exports, where it links to SITE_URL. */
export const BRAND = "GDDForge";

/** Splits `text` around the first BRAND, so the name alone can become a link. */
export function aroundBrand(text: string): [before: string, after: string] | null {
  const i = text.indexOf(BRAND);
  return i < 0 ? null : [text.slice(0, i), text.slice(i + BRAND.length)];
}
