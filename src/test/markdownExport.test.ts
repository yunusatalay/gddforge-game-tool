import { describe, expect, it } from "vitest";
import { gddMarkdownFilename, gddToMarkdown } from "@/lib/markdownExport";
import { cleanTags, forExport } from "@/lib/textClean";
import type { GddState } from "@/lib/gddTypes";
import { blankGdd } from "@/lib/gddStorage";

const sample: GddState = {
  gameName: "Lantern Keeper",
  category: "",
  categoryOther: "",
  vision: "A cozy puzzle adventure.\n\nOne island at a time.",
  mechanics: "Redirect beams of light.",
  story: "",
  characters: [
    { id: "1", name: "Ines", role: "The keeper" },
    { id: "2", name: "", role: "" },
  ],
  scenes: [
    { id: "a", name: "Harbor" },
    { id: "b", name: "  " },
  ],
  ui: "Minimal HUD",
  goals: "Finish in 6 hours",
  tech: { engine: "Unity", platforms: ["PC", "Web"], audience: "Casual" },
};

describe("Markdown export", () => {
  it("has every section, in order, with the user's text kept", () => {
    const md = gddToMarkdown(sample, "en", new Date("2026-01-02T12:00:00Z"));
    expect(md.startsWith("# Lantern Keeper\n")).toBe(true);
    const order = ["## Game Info", "## Vision", "## Core Mechanics", "## Story", "## Characters", "## Scenes", "## Interface", "## Goals", "## Technical Specification"];
    const positions = order.map((h) => md.indexOf(h));
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(md).toContain("A cozy puzzle adventure.\n\nOne island at a time.");
    expect(md).toContain("- **Ines** — The keeper");
    expect(md).toContain("- Harbor");
    expect(md).toContain("| Platform | PC, Web |");
  });

  it("marks empty fields instead of dropping them, and skips blank list rows", () => {
    const md = gddToMarkdown(sample, "en");
    const story = md.slice(md.indexOf("## Story"), md.indexOf("## Characters"));
    expect(story).toContain("_Not provided_");
    expect(md).not.toContain("- **—** — —");
    expect(md.match(/^- /gm)?.length).toBe(4); // 2 info rows, 1 character, 1 scene
  });

  it("uses Turkish labels for Turkish", () => {
    const md = gddToMarkdown({ ...sample, gameName: "" }, "tr");
    expect(md.startsWith("# Adsız oyun\n")).toBe(true);
    expect(md).toContain("## Hikâye");
    expect(md).toContain("_Belirtilmedi_");
  });

  it("keeps headings and list items on one line", () => {
    const md = gddToMarkdown(
      { ...sample, gameName: "Two\nLines", characters: [{ id: "1", name: "A\n# not a heading", role: "r" }] },
      "en",
    );
    expect(md.startsWith("# Two Lines\n")).toBe(true);
    expect(md).toContain("- **A # not a heading** — r");
  });

  it("builds a safe file name", () => {
    expect(gddMarkdownFilename(sample)).toBe("Lantern-Keeper.md");
    expect(gddMarkdownFilename({ ...sample, gameName: "../Fener: Bekçisi?" })).toBe("Fener-Bekçisi.md");
    expect(gddMarkdownFilename({ ...sample, gameName: "  " })).toBe("gdd.md");
  });
});

describe("chip markup in exports", () => {
  it("turns #[idea] chips into plain words", () => {
    expect(cleanTags("Light puzzles #[mirrors] #[tides]")).toBe("Light puzzles mirrors tides");
  });
  it("is removed from every text field and from Markdown", () => {
    const gdd = { ...blankGdd(), gameName: "X", vision: "Calm #[cozy]", mechanics: "#[stealth]", story: "a", ui: "b #[hud]", goals: "c" };
    const clean = forExport(gdd);
    expect([clean.vision, clean.mechanics, clean.ui]).toEqual(["Calm cozy", "stealth", "b hud"]);
    const md = gddToMarkdown(gdd, "en");
    expect(md).not.toContain("#[");
    expect(md).toContain("Calm cozy");
  });
});
