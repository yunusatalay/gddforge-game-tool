/**
 * Origins the production Content-Security-Policy lets the page connect to.
 * `vite.config.ts` builds `connect-src` from this list, and the AI settings use
 * it to warn about an endpoint the hosted site would block. A self-hoster who
 * adds a custom AI endpoint adds its origin here.
 */
export const CONNECT_ORIGINS = [
  "https://generativelanguage.googleapis.com",
  "https://openrouter.ai",
  "https://api.groq.com",
  "http://localhost:11434",
  "http://127.0.0.1:11434",
  // No "http://[::1]:11434": CSP source lists can't hold IPv6 literals, and
  // browsers drop such an entry with a console error.
] as const;

/** True when the production CSP allows requests to this URL. */
export function allowedByCsp(raw: string, pageOrigin?: string): boolean {
  let origin: string;
  try {
    origin = new URL(raw).origin;
  } catch {
    return false;
  }
  if (pageOrigin && origin === pageOrigin) return true;
  return (CONNECT_ORIGINS as readonly string[]).includes(origin);
}
