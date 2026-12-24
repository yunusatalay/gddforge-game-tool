import { describe, expect, it } from "vitest";
import { isHomePath } from "@/lib/route";

describe("isHomePath", () => {
  it("matches the root when served from /", () => {
    expect(isHomePath("/", "/")).toBe(true);
    expect(isHomePath("/nope", "/")).toBe(false);
    expect(isHomePath("/index.html", "/")).toBe(true);
    expect(isHomePath("/nope/index.html", "/")).toBe(false);
  });

  it("matches a project sub-path with or without the trailing slash", () => {
    expect(isHomePath("/gddforge/", "/gddforge/")).toBe(true);
    expect(isHomePath("/gddforge", "/gddforge/")).toBe(true);
    expect(isHomePath("/gddforge/nope", "/gddforge/")).toBe(false);
    expect(isHomePath("/", "/gddforge/")).toBe(false);
  });
});
