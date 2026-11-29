import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { CONNECT_ORIGINS } from "./src/lib/ai/csp";

/**
 * Sub-path the site is served from. GitHub Pages project sites live under
 * /<repo>/, so the deploy workflow sets BASE_PATH; locally and on a custom
 * domain it stays "/".
 */
const base = (() => {
  const raw = process.env.BASE_PATH || "/";
  const withLead = raw.startsWith("/") ? raw : `/${raw}`;
  return withLead.endsWith("/") ? withLead : `${withLead}/`;
})();

/**
 * Content-Security-Policy for production builds only (the dev server needs
 * inline scripts and a websocket for hot reload). The page talks to nothing
 * but itself and the AI providers in `src/lib/ai/providers.ts`.
 * A self-hoster who adds a custom AI endpoint adds its origin to
 * `src/lib/ai/csp.ts`, which the AI settings also read.
 * A meta CSP can't carry frame-ancestors; `src/main.tsx` refuses to run framed.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob:",
  ["connect-src 'self'", ...CONNECT_ORIGINS].join(" "),
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

function productionHtml(): Plugin {
  let outDir = "dist";
  return {
    name: "gddforge-production-html",
    apply: "build",
    configResolved(c) {
      outDir = c.build.outDir;
    },
    transformIndexHtml(html) {
      // Fail the build rather than ship a page without its security policy.
      if (!html.includes("<head>")) throw new Error("index.html has no <head>; cannot add the CSP");
      return html.replace(
        "<head>",
        `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      );
    },
    // GitHub Pages has no SPA rewrites: serving the app as 404.html lets the
    // router handle unknown paths (it shows the in-app "not found" page).
    closeBundle() {
      const index = path.resolve(outDir, "index.html");
      if (fs.existsSync(index)) fs.copyFileSync(index, path.resolve(outDir, "404.html"));
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  base,
  server: {
    host: "localhost",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), productionHtml()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
});
