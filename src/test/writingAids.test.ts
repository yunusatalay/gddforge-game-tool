import { describe, expect, it } from "vitest";
import { SUGGESTIONS, getSuggestions, insertSuggestion, pageOf, rankSuggestions, textHas } from "@/lib/suggestions";
import { SUGGESTIONS_TR } from "@/lib/suggestionsTr";
import { insertRows, parseCharacterLine, pastedLines } from "@/components/wizard/listEdit";
import { docContext } from "@/components/wizard/docContext";
import { suggestionRequest } from "@/lib/aiSuggestions";
import { blankGdd } from "@/lib/gddStorage";

describe("suggestions", () => {
  it("uses the Turkish list in Turkish", () => {
    const tr = getSuggestions("vision", "action", 5, "", [], { lang: "tr" });
    expect(tr).toHaveLength(5);
    for (const s of tr) expect(SUGGESTIONS.vision.action).not.toContain(s);
    const pool = [...(SUGGESTIONS_TR.vision.action ?? []), ...(SUGGESTIONS_TR.vision.all ?? [])];
    for (const s of tr) expect(pool).toContain(s);
  });

  it("has a Turkish bucket for every English one", () => {
    for (const field of Object.keys(SUGGESTIONS) as (keyof typeof SUGGESTIONS)[]) {
      for (const bucket of Object.keys(SUGGESTIONS[field])) {
        expect(SUGGESTIONS_TR[field][bucket as "all"]?.length, `${field}.${bucket}`).toBeGreaterThan(0);
      }
    }
  });

  it("hides ideas the text already contains", () => {
    const first = getSuggestions("mechanics", "action", 5, "", [], { lang: "en" })[0];
    const ranked = rankSuggestions("mechanics", "action", `We have ${first.toUpperCase()} here`, [], { lang: "en" });
    expect(ranked).not.toContain(first);
  });

  it("ranks ideas related to the rest of the document higher", () => {
    const plain = rankSuggestions("mechanics", "rpg", "", [], { lang: "en" });
    const target = plain[plain.length - 1];
    const withCtx = rankSuggestions("mechanics", "rpg", "", [], { lang: "en", context: `The heart of it: ${target}` });
    expect(withCtx.indexOf(target)).toBeLessThan(plain.indexOf(target));
  });

  it("matches Turkish words across suffixes", () => {
    expect(textHas("İstanbul'da geçer", "istanbul", "tr")).toBe(true);
    const ranked = rankSuggestions("mechanics", "rpg", "", [], { lang: "tr", context: "yetenekleri olan karakterler" });
    const firstHit = ranked.findIndex((s) => s.includes("yetenek"));
    const plain = rankSuggestions("mechanics", "rpg", "", [], { lang: "tr" });
    if (firstHit >= 0) expect(firstHit).toBeLessThanOrEqual(plain.findIndex((s) => s.includes("yetenek")));
  });

  it("pages through the list and wraps", () => {
    const list = [1, 2, 3, 4, 5, 6, 7];
    expect(pageOf(list, 5, 0)).toEqual([1, 2, 3, 4, 5]);
    expect(pageOf(list, 5, 1)).toEqual([6, 7, 1, 2, 3]);
    expect(pageOf([1, 2], 5, 3)).toEqual([1, 2]);
  });

  it("inserts a chip as plain words", () => {
    expect(insertSuggestion("", "fast pace", "en")).toBe("Fast pace");
    expect(insertSuggestion("Dark and quick", "fast pace", "en")).toBe("Dark and quick, fast pace");
    expect(insertSuggestion("Dark and quick. ", "fast pace", "en")).toBe("Dark and quick. Fast pace");
    expect(insertSuggestion("Ideas:", "fast pace", "en")).toBe("Ideas: fast pace");
    expect(insertSuggestion("Line\n", "ilk iz", "tr")).toBe("Line\nİlk iz");
    expect(insertSuggestion("x", "a", "en")).not.toContain("#[");
  });
});

describe("AI suggestion prompt", () => {
  it("includes the rest of the document as context", () => {
    const req = suggestionRequest({ input: "", field: "story", category: "rpg", language: "en", existing: [], context: "a courier of ghosts" });
    expect(req.messages[1].content).toContain("a courier of ghosts");
    const bare = suggestionRequest({ input: "", field: "story", category: "rpg", language: "en", existing: [] });
    expect(bare.messages[1].content).not.toContain("Other parts");
  });

  it("docContext leaves out the field itself", () => {
    const g = { ...blankGdd(), vision: "VISION", story: "STORY" };
    g.characters = [{ id: "1", name: "Mira", role: "courier" }];
    const ctx = docContext(g, "vision");
    expect(ctx).toContain("STORY");
    expect(ctx).toContain("Mira courier");
    expect(ctx).not.toContain("VISION");
  });
});

describe("list editing", () => {
  it("keeps numbers that belong to the text", () => {
    expect(pastedLines("1. Mira - courier\n2. Tobin - keeper")).toEqual(["Mira - courier", "Tobin - keeper"]);
    expect(pastedLines("1. Bölüm\n2. Bölüm\n3. Bölüm")).toEqual(["1. Bölüm", "2. Bölüm", "3. Bölüm"]);
    expect(pastedLines("1. Bölüm: Orman\n2. Bölüm: Şehir")).toEqual(["1. Bölüm: Orman", "2. Bölüm: Şehir"]);
    expect(pastedLines("Giriş\n2. Dünya Savaşı")).toEqual(["Giriş", "2. Dünya Savaşı"]);
  });

  it("splits pasted lines and drops list markers", () => {
    expect(pastedLines("- Harbor\n\n2) Old mill\n* Tower  \r\n")).toEqual(["Harbor", "Old mill", "Tower"]);
  });

  it("parses name and role", () => {
    expect(parseCharacterLine("Mira - ghost courier")).toEqual({ name: "Mira", role: "ghost courier" });
    expect(parseCharacterLine("Mira: courier")).toEqual({ name: "Mira", role: "courier" });
    expect(parseCharacterLine("Mira\tcourier")).toEqual({ name: "Mira", role: "courier" });
    expect(parseCharacterLine("Anne-Marie")).toEqual({ name: "Anne-Marie", role: "" });
  });

  it("replaces an empty row and respects the limit", () => {
    const empty = (s: string) => s === "";
    expect(insertRows([""], 0, ["a", "b"], 10, empty)).toEqual({ list: ["a", "b"], last: 1, taken: 2 });
    expect(insertRows(["x", "y"], 0, ["a", "b"], 10, empty)).toEqual({ list: ["x", "a", "b", "y"], last: 2, taken: 2 });
    expect(insertRows(["", "", "x", "", ""], 0, ["a", "b", "c"], 5, empty)).toEqual({ list: ["a", "b", "c", "", "x"], last: 2, taken: 3 });
    expect(insertRows(["x", "y"], 1, ["a", "b", "c"], 3, empty).list).toEqual(["x", "y", "a"]);
  });
});

describe("section guides", () => {
  it("has three questions per section in both languages", async () => {
    const { SECTION_GUIDES } = await import("@/lib/sectionGuides");
    for (const [section, byLang] of Object.entries(SECTION_GUIDES)) {
      for (const lang of ["tr", "en"] as const) {
        expect(byLang[lang], `${section}.${lang}`).toHaveLength(3);
        for (const q of byLang[lang]) expect(q.trim().endsWith("?"), q).toBe(true);
      }
    }
  });

  it("gives the co-writer the same questions", async () => {
    const { coWriterSystemPrompt } = await import("@/lib/aiChat");
    const { sectionGuide } = await import("@/lib/sectionGuides");
    for (const lang of ["tr", "en"] as const) {
      const prompt = coWriterSystemPrompt("mechanics", "rpg", lang, "Kurye");
      for (const q of sectionGuide("mechanics", lang)) expect(prompt).toContain(q);
    }
  });
});
