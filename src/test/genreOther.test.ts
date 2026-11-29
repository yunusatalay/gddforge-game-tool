import { describe, expect, it } from "vitest";
import { CATEGORY_OTHER_MAX, cleanCategoryOther, genreForAi, genreLabel } from "@/lib/genre";
import { blankGdd, exportGddJson, isBlank, parseGddJson, sanitizeGdd } from "@/lib/gddStorage";
import { gddToMarkdown } from "@/lib/markdownExport";
import { buildModel } from "@/lib/docGenerators";
import { dicts } from "@/lib/i18n";
import type { GddState } from "@/lib/gddTypes";

const now = new Date("2026-11-29T10:00:00Z");
const game = (patch: Partial<GddState>): GddState => ({ ...blankGdd(), gameName: "Kurye", ...patch });

describe("genre: Other with the user's own words", () => {
  it("labels a normal category by its name and ignores leftover own text", () => {
    expect(genreLabel(game({ category: "rpg", categoryOther: "Ritim" }), dicts.tr.categories)).toBe(dicts.tr.categories.rpg);
  });

  it("uses the own text for Other, and falls back to Other when it is empty", () => {
    expect(genreLabel(game({ category: "other", categoryOther: "Ritim platform" }), dicts.en.categories)).toBe("Ritim platform");
    expect(genreLabel(game({ category: "other", categoryOther: "   " }), dicts.en.categories)).toBe(dicts.en.categories.other);
    expect(genreLabel(game({ category: "" }), dicts.en.categories)).toBe("");
  });

  it("gives AI prompts the own words for Other", () => {
    expect(genreForAi(game({ category: "other", categoryOther: "Kozmik korku" }))).toBe("Kozmik korku");
    expect(genreForAi(game({ category: "puzzle" }))).toBe("puzzle");
    expect(genreForAi(game({ category: "other" }))).toBe("other");
  });

  it("keeps the text on one line, without control characters, within the limit", () => {
    expect(cleanCategoryOther("Ritim\n\tplatform\u0007")).toBe("Ritim platform");
    expect(cleanCategoryOther("Roguelike\u202E\u200B<x>")).toBe("Roguelike<x>");
    expect(cleanCategoryOther("x".repeat(200))).toHaveLength(CATEGORY_OTHER_MAX);
    expect(cleanCategoryOther(42)).toBe("");
    expect(cleanCategoryOther(null)).toBe("");
  });
});

describe("categoryOther in storage and JSON import", () => {
  it("is sanitised: capped, one line, non-strings dropped", () => {
    expect(sanitizeGdd({ gameName: "A", category: "other", categoryOther: "y".repeat(500) }).categoryOther).toHaveLength(CATEGORY_OTHER_MAX);
    expect(sanitizeGdd({ gameName: "A", category: "other", categoryOther: "a\nb" }).categoryOther).toBe("a b");
    expect(sanitizeGdd({ gameName: "A", categoryOther: { evil: true } }).categoryOther).toBe("");
    expect(sanitizeGdd({ gameName: "A" }).categoryOther).toBe("");
  });

  it("round-trips through a JSON export", () => {
    const g = game({ category: "other", categoryOther: "Kargo simülasyonu" });
    const back = parseGddJson(exportGddJson(g));
    expect(back?.category).toBe("other");
    expect(back?.categoryOther).toBe("Kargo simülasyonu");
  });

  it("counts as content, so a document with only an own genre is not blank", () => {
    expect(isBlank({ ...blankGdd(), categoryOther: "Ritim" })).toBe(false);
  });
});

describe("categoryOther in the exports", () => {
  const g = game({ category: "other", categoryOther: "Kargo simülasyonu" });

  it("Markdown shows the own genre", () => {
    expect(gddToMarkdown(g, "tr", now)).toContain("Kargo simülasyonu");
    expect(gddToMarkdown(game({ category: "other" }), "en", now)).toContain(dicts.en.categories.other);
  });

  it("PDF and DOCX (shared model) show the own genre", () => {
    expect(buildModel(g, "en", now).category).toBe("Kargo simülasyonu");
    expect(buildModel(game({ category: "action" }), "tr", now).category).toBe(dicts.tr.categories.action);
    expect(buildModel(game({}), "en", now).category).toBe(dicts.en.notProvided);
  });
});

describe("sample document", () => {
  it("is complete, survives sanitising unchanged and exists in both languages", async () => {
    const { sampleGdd } = await import("@/lib/sampleGdd");
    for (const lang of ["tr", "en"] as const) {
      const g = sampleGdd(lang);
      expect(sanitizeGdd(g)).toEqual(g);
      expect(isBlank(g)).toBe(false);
      expect(g.characters.length).toBeGreaterThan(0);
      expect(g.scenes.length).toBeGreaterThan(0);
    }
    expect(sampleGdd("tr").gameName).not.toBe(sampleGdd("en").gameName);
  });
});

describe("genre: Other reaches every AI path", () => {
  it("suggestion and co-writer prompts carry the own genre", async () => {
    const { suggestionRequest } = await import("@/lib/aiSuggestions");
    const { coWriterSystemPrompt } = await import("@/lib/aiChat");
    const req = suggestionRequest({ input: "", field: "story", category: "Kozmik korku", language: "tr", existing: [] });
    expect(req.messages[1].content).toContain("Kozmik korku");
    expect(coWriterSystemPrompt("story", "Kozmik korku", "tr", "Kurye")).toContain("Kozmik korku");
  });

  it("chat keeps an own genre the model names, cleaned and capped", async () => {
    const { sanitizeUpdates, applyUpdates } = await import("@/lib/chatMode");
    const u = sanitizeUpdates({ category: "other", categoryOther: "Ritim\nplatform " + "x".repeat(80) });
    expect(u.category).toBe("other");
    expect(u.categoryOther).not.toContain("\n");
    expect(u.categoryOther!.length).toBeLessThanOrEqual(CATEGORY_OTHER_MAX);
    const next = applyUpdates(game({}), u);
    expect(next.categoryOther).toBe(u.categoryOther);
  });

  it("JSON export drops an own genre that is not in use", () => {
    const stale = JSON.parse(exportGddJson(game({ category: "rpg", categoryOther: "Ritim" })));
    expect(stale.gdd.categoryOther).toBe("");
    const used = JSON.parse(exportGddJson(game({ category: "other", categoryOther: "Ritim" })));
    expect(used.gdd.categoryOther).toBe("Ritim");
  });
});
