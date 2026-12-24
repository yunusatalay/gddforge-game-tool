import { describe, expect, it } from "vitest";
import { CSP, headersFile } from "@/lib/securityHeaders";

/** Reads a `_headers` file the way Cloudflare Pages does: a path, then indented "Name: value" lines. */
function parse(text: string): Map<string, Map<string, string>> {
  const rules = new Map<string, Map<string, string>>();
  let current: Map<string, string> | null = null;
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    if (!/^\s/.test(line)) {
      current = new Map();
      rules.set(line.trim(), current);
      continue;
    }
    const i = line.indexOf(":");
    current!.set(line.slice(0, i).trim().toLowerCase(), line.slice(i + 1).trim());
  }
  return rules;
}

describe("_headers", () => {
  it("sends the meta tag's CSP as a header, with framing forbidden", () => {
    const all = parse(headersFile()).get("/*")!;
    expect(all.get("content-security-policy")).toBe(`${CSP}; frame-ancestors 'none'`);
    for (const directive of ["object-src 'none'", "base-uri 'self'", "form-action 'none'"]) {
      expect(CSP).toContain(directive);
    }
    expect(all.get("x-frame-options")).toBe("DENY");
    expect(all.get("x-content-type-options")).toBe("nosniff");
    expect(all.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(all.get("cross-origin-opener-policy")).toBe("same-origin");
    expect(all.get("permissions-policy")).toMatch(/camera=\(\).*geolocation=\(\).*microphone=\(\)/);
  });

  it("caches hashed assets for good and revalidates the page", () => {
    const rules = parse(headersFile());
    expect(rules.get("/assets/*")!.get("cache-control")).toBe("public, max-age=31536000, immutable");
    // no-transform also keeps Cloudflare from adding its analytics script.
    expect(rules.get("/")!.get("cache-control")).toBe("no-cache, no-transform");
    expect(rules.get("/index.html")!.get("cache-control")).toBe("no-cache, no-transform");
    expect([...parse(headersFile("/gddforge/")).keys()]).toEqual([
      "/gddforge/*",
      "/gddforge/assets/*",
      "/gddforge/",
      "/gddforge/index.html",
    ]);
  });
});
