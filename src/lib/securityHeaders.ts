import { CONNECT_ORIGINS } from "./ai/csp.ts";

/**
 * Content-Security-Policy for production builds only (the dev server needs
 * inline scripts and a websocket for hot reload). The page talks to nothing
 * but itself and the AI providers in `src/lib/ai/providers.ts`.
 * A self-hoster who adds a custom AI endpoint adds its origin to
 * `src/lib/ai/csp.ts`, which the AI settings also read.
 * The build puts it in a meta tag in `index.html` and in `_headers`. Hosts
 * that ignore `_headers` only get the meta tag, which can't forbid framing,
 * so `src/main.tsx` also refuses to run inside another site's frame.
 */
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob:",
  ["connect-src 'self'", ...CONNECT_ORIGINS].join(" "),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

/** Browser features the app never uses; the header turns them off. */
const UNUSED_FEATURES = [
  "accelerometer",
  "camera",
  "display-capture",
  "geolocation",
  "gyroscope",
  "hid",
  "magnetometer",
  "microphone",
  "midi",
  "payment",
  "serial",
  "usb",
  "xr-spatial-tracking",
];

/**
 * The `_headers` file for Cloudflare Pages (Netlify reads the same format).
 * It sends the CSP as a real header, which unlike the meta tag can forbid
 * framing, plus the usual hardening headers and cache rules.
 */
export function headersFile(basePath = "/"): string {
  const rules: Array<[string, string[]]> = [
    [
      `${basePath}*`,
      [
        `Content-Security-Policy: ${CSP}; frame-ancestors 'none'`,
        // AI keys live on this origin, so never let a first visit stay on plain http.
        "Strict-Transport-Security: max-age=31536000; includeSubDomains",
        "X-Content-Type-Options: nosniff",
        "Referrer-Policy: strict-origin-when-cross-origin",
        "X-Frame-Options: DENY",
        "Cross-Origin-Opener-Policy: same-origin",
        `Permissions-Policy: ${UNUSED_FEATURES.map((f) => `${f}=()`).join(", ")}`,
      ],
    ],
    // File names under assets/ carry a content hash, so they never change.
    [`${basePath}assets/*`, ["Cache-Control: public, max-age=31536000, immutable"]],
    // no-transform: Cloudflare can add its own analytics script to pages. The
    // CSP blocks it, but the app promises no analytics, so it isn't added at all.
    [basePath, ["Cache-Control: no-cache, no-transform"]],
    [`${basePath}index.html`, ["Cache-Control: no-cache, no-transform"]],
  ];
  const blocks = rules.map(([path, lines]) => [path, ...lines.map((l) => `  ${l}`)].join("\n"));
  return blocks.join("\n\n") + "\n";
}
