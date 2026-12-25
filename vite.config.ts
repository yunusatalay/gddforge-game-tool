/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import fs from "fs";
import { CSP, headersFile } from "./src/lib/securityHeaders.ts";
import { SITE_URL } from "./src/lib/site.ts";

/**
 * Sub-path the site is served from. It stays "/" on Cloudflare Pages, a custom
 * domain and locally. A copy served from a sub-path, such as a GitHub Pages
 * project site at /<repo>/, sets BASE_PATH when it builds.
 */
const base = (() => {
  const raw = process.env.BASE_PATH || "/";
  const withLead = raw.startsWith("/") ? raw : `/${raw}`;
  return withLead.endsWith("/") ? withLead : `${withLead}/`;
})();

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
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "_headers", source: headersFile(base) });
      // The app is one page, so the sitemap lists one address.
      this.emitFile({ type: "asset", fileName: "robots.txt", source: `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
` });
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE_URL}/</loc></url>
</urlset>
`,
      });
    },
    // Static hosts serve 404.html for unknown paths (Cloudflare Pages and
    // GitHub Pages both do). Serving the app there lets it show its own
    // "not found" page.
    closeBundle() {
      // Vite lists the packages behind the scripts; these two are only in the CSS.
      const licenses = path.resolve(outDir, "licenses.txt");
      for (const pkg of ["tailwindcss", "tw-animate-css"]) {
        const text = fs.readFileSync(path.resolve(import.meta.dirname, "node_modules", pkg, "LICENSE"), "utf8");
        fs.appendFileSync(licenses, `\n## ${pkg}\n\n${text}`);
      }
      const index = path.resolve(outDir, "index.html");
      if (fs.existsSync(index)) fs.copyFileSync(index, path.resolve(outDir, "404.html"));
    },
  };
}

/** Puts the official address (src/lib/site.ts) into index.html, in dev and in builds. */
function siteUrl(): Plugin {
  return {
    name: "gddforge-site-url",
    transformIndexHtml: {
      order: "pre",
      handler: (html) => html.replaceAll("__SITE_URL__", SITE_URL),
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
  // The notices of everything bundled into the site; their licences ask for them.
  build: {
    license: { fileName: "licenses.txt" },
    // Small font files stay files, so a visitor only loads the ones the text needs.
    assetsInlineLimit: 0,
  },
  plugins: [react(), tailwindcss(), siteUrl(), productionHtml()],
  // Tailwind runs as a Vite plugin; an empty PostCSS config stops Vite from
  // picking up one from a parent folder.
  css: { postcss: {} },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
});
