/**
 * The app has a single page at the site's base path. Static hosts also serve
 * it for unknown paths (as 404.html), so every other path is "not found".
 */
export function isHomePath(pathname: string, base: string): boolean {
  return pathname === base || `${pathname}/` === base || pathname === `${base}index.html`;
}
