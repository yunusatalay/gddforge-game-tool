import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { CHANGELOG, CURRENT_VERSION } from "@/lib/changelog";

const read = (file: string) => readFileSync(resolve(process.cwd(), file), "utf-8");
const SEMVER = /^\d+\.\d+\.\d+$/;
const pkg = JSON.parse(read("package.json")) as { version: string };
const lock = JSON.parse(read("package-lock.json")) as { version: string; packages: Record<string, { version?: string }> };

/** "## [2.0.1] - 2026-12-01" headings, newest first. */
const released = (file: string) =>
  [...read(file).matchAll(/^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})$/gm)].map((m) => ({ version: m[1], date: m[2] }));

const newer = (a: string, b: string) => {
  const [x, y] = [a, b].map((v) => v.split(".").map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
};

describe("version", () => {
  it("package.json, package-lock.json and the in-app changelog agree", () => {
    expect(pkg.version).toMatch(SEMVER);
    expect(lock.version).toBe(pkg.version);
    expect(lock.packages[""].version).toBe(pkg.version);
    expect(CURRENT_VERSION).toBe(pkg.version);
  });

  it("the in-app changelog is SemVer, newest first, with ISO dates", () => {
    for (const e of CHANGELOG) {
      expect(e.version).toMatch(SEMVER);
      expect(e.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    for (let i = 1; i < CHANGELOG.length; i++) {
      expect(newer(CHANGELOG[i - 1].version, CHANGELOG[i].version)).toBe(true);
      expect(CHANGELOG[i - 1].date >= CHANGELOG[i].date).toBe(true);
    }
  });

  it.each(["CHANGELOG.md", "CHANGELOG.tr.md"])("%s lists the same releases, the newest being the package version", (file) => {
    const list = released(file);
    expect(list[0]?.version).toBe(pkg.version);
    // Every in-app entry has a matching heading with the same date.
    for (const e of CHANGELOG) expect(list).toContainEqual({ version: e.version, date: e.date });
    expect(list).toEqual(released("CHANGELOG.md"));
  });
});
