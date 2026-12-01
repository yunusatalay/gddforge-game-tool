import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { currentTheme, setTheme } from "@/lib/theme";

describe("theme", () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme;
    localStorage.clear();
  });

  it("setTheme applies the theme, remembers it and updates theme-color", () => {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.append(meta);
    setTheme("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(currentTheme()).toBe("light");
    expect(localStorage.getItem("gddforge:theme")).toBe("light");
    expect(meta.content).toBe("#f4f1eb");
    setTheme("dark");
    expect(currentTheme()).toBe("dark");
    expect(meta.content).toBe("#0d131c");
    meta.remove();
  });

  it("anything but light reads as dark, the default", () => {
    expect(currentTheme()).toBe("dark");
  });

  it("public/theme.js uses the same storage key and colours", () => {
    const early = readFileSync(resolve(process.cwd(), "public/theme.js"), "utf-8");
    for (const s of ['"gddforge:theme"', '"#f4f1eb"', '"#0d131c"']) expect(early).toContain(s);
  });
});
