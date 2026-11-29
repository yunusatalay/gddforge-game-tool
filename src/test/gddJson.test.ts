import { describe, expect, it } from "vitest";
import { GDD_JSON_VERSION, blankGdd, exportGddJson, gddJsonFilename, isNewerGddJson, parseGddJson, readGddJson, sanitizeGdd } from "@/lib/gddStorage";
import { MAX_CHARACTERS, MAX_SCENES } from "@/lib/gddTypes";

const sample = () => ({
  ...blankGdd(),
  gameName: "Hollow Keep",
  category: "rpg" as const,
  vision: "A quiet dungeon crawler",
  tech: { engine: "Unity" as const, platforms: ["PC" as const, "Web" as const], audience: "Casual" as const },
});

describe("gdd JSON export / import", () => {
  it("exports a pretty-printed envelope", () => {
    const text = exportGddJson(sample());
    const env = JSON.parse(text);
    expect(env.app).toBe("gddforge");
    expect(env.version).toBe(1);
    expect(new Date(env.exportedAt).toISOString()).toBe(env.exportedAt);
    expect(text).toContain("\n  ");
  });

  it("round-trips", () => {
    const gdd = sample();
    expect(parseGddJson(exportGddJson(gdd))).toEqual(gdd);
  });

  it("accepts a bare GddState object", () => {
    const gdd = sample();
    expect(parseGddJson(JSON.stringify(gdd))).toEqual(gdd);
  });

  it("rejects invalid JSON and wrong shapes", () => {
    expect(parseGddJson("not json {")).toBeNull();
    expect(parseGddJson("")).toBeNull();
    expect(parseGddJson("[]")).toBeNull();
    expect(parseGddJson("42")).toBeNull();
    expect(parseGddJson("null")).toBeNull();
    expect(parseGddJson("{}")).toBeNull();
    expect(parseGddJson(JSON.stringify({ app: "gddforge", version: 1, gdd: "x" }))).toBeNull();
  });

  it("rejects files over 1 MB", () => {
    const big = JSON.stringify({ ...sample(), pad: "x".repeat(1024 * 1024) });
    expect(parseGddJson(big)).toBeNull();
  });

  it("sanitises hostile fields", () => {
    const text = JSON.stringify({
      app: "gddforge",
      version: 1,
      gdd: {
        gameName: "x".repeat(500),
        category: "__proto__",
        vision: 123,
        story: "ok",
        characters: Array.from({ length: 50 }, () => ({ id: { evil: 1 }, name: "n", role: "r", extra: "<script>" })),
        scenes: "nope",
        tech: { engine: "Godot", platforms: ["PC", "Toaster", { a: 1 }], audience: "Everyone" },
        __proto__: { polluted: true },
        isAdmin: true,
      },
    });
    const gdd = parseGddJson(text);
    expect(gdd).not.toBeNull();
    expect(gdd!.gameName).toHaveLength(80);
    expect(gdd!.category).toBe("");
    expect(gdd!.vision).toBe("");
    expect(gdd!.story).toBe("ok");
    expect(gdd!.characters).toHaveLength(5);
    expect(typeof gdd!.characters[0].id).toBe("string");
    expect(gdd!.characters[0]).not.toHaveProperty("extra");
    expect(gdd!.scenes).toHaveLength(1);
    expect(gdd!.tech).toEqual({ engine: "", platforms: ["PC"], audience: "" });
    expect(gdd).not.toHaveProperty("isAdmin");
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("builds a safe filename", () => {
    expect(gddJsonFilename({ ...blankGdd(), gameName: "Hollow Keep: 2/3" })).toBe("Hollow-Keep-2-3.gddforge.json");
    expect(gddJsonFilename(blankGdd())).toBe("gdd.gddforge.json");
  });
});

describe("import limits", () => {
  const rows = (n: number, name = (i: number) => `n${i}`) => Array.from({ length: n }, (_, i) => ({ id: `c${i}`, name: name(i), role: "" }));

  it("keeps a list within the limit as it is, empty rows included", () => {
    const g = sanitizeGdd({ characters: [{ id: "a", name: "", role: "" }, { id: "b", name: "Mira", role: "" }] });
    expect(g.characters.map((c) => c.id)).toEqual(["a", "b"]);
  });

  it("over the limit, empty rows go first and the count of lost rows is reported", () => {
    const characters = [...rows(3, () => ""), ...rows(7).map((c, i) => ({ ...c, id: `f${i}` }))];
    const scenes = Array.from({ length: 12 }, (_, i) => ({ id: `s${i}`, name: `scene ${i}` }));
    const read = readGddJson(JSON.stringify({ gameName: "X", characters, scenes }))!;
    expect(read.gdd.characters).toHaveLength(MAX_CHARACTERS);
    expect(read.gdd.characters.every((c) => c.name)).toBe(true);
    expect(read.gdd.scenes).toHaveLength(MAX_SCENES);
    expect(read.trimmed).toBe(2 + 2);
  });

  it("nothing lost, nothing reported", () => {
    expect(readGddJson(JSON.stringify({ gameName: "X", characters: rows(5) }))!.trimmed).toBe(0);
    expect(parseGddJson(JSON.stringify({ gameName: "X" }))).not.toBeNull();
  });
});

describe("imported GDD ids", () => {
  it("replaces duplicate character and scene ids", () => {
    const gdd = parseGddJson(
      JSON.stringify({
        gameName: "Dupes",
        characters: [
          { id: "same", name: "A", role: "" },
          { id: "same", name: "B", role: "" },
        ],
        scenes: [
          { id: "same", name: "S1" },
          { id: "s2", name: "S2" },
        ],
      }),
    )!;
    const ids = [...gdd.characters.map((c) => c.id), ...gdd.scenes.map((s) => s.id)];
    expect(new Set(ids).size).toBe(ids.length);
    expect(gdd.characters[0].id).toBe("same");
  });
});

describe("JSON round trip", () => {
  it("keeps every field of a full document, including an own genre, characters and scenes", () => {
    const gdd = {
      gameName: "Şövalye İğne",
      category: "other" as const,
      categoryOther: "Kozmik balıkçılık",
      vision: "İlk satır\n\n- madde *yıldız* _alt_ #etiket",
      mechanics: "m",
      story: "s",
      characters: Array.from({ length: MAX_CHARACTERS }, (_, i) => ({ id: `c${i}`, name: `Ç${i}`, role: i ? "" : "rol" })),
      scenes: Array.from({ length: MAX_SCENES }, (_, i) => ({ id: `s${i}`, name: i % 2 ? "" : `Sahne ${i}` })),
      ui: "u",
      goals: "g",
      tech: { engine: "Custom" as const, platforms: ["PC" as const, "Console" as const, "Mobile" as const, "Web" as const], audience: "Hardcore" as const },
    };
    expect(parseGddJson(exportGddJson(gdd))).toEqual(gdd);
  });

  it("re-imports an exported empty document", () => {
    const gdd = blankGdd();
    expect(parseGddJson(exportGddJson(gdd))).toEqual(gdd);
    // A bare object with nothing in it is still not a document.
    expect(parseGddJson(JSON.stringify(blankGdd()))).toBeNull();
  });

  it("reads a document saved before own genres existed (no categoryOther)", () => {
    const old = {
      gameName: "Eski",
      category: "rpg",
      vision: "v",
      mechanics: "",
      story: "",
      characters: [{ id: "a", name: "Ada", role: "r" }],
      scenes: [{ id: "b", name: "Liman" }],
      ui: "",
      goals: "",
      tech: { engine: "Unity", platforms: ["PC"], audience: "Casual" },
    };
    expect(parseGddJson(JSON.stringify(old))).toEqual({ ...old, categoryOther: "" });
  });

  it("refuses a file written by a newer version and says so", () => {
    const newer = JSON.stringify({ app: "gddforge", version: GDD_JSON_VERSION + 1, gdd: sample() });
    expect(readGddJson(newer)).toBeNull();
    expect(isNewerGddJson(newer)).toBe(true);
    expect(isNewerGddJson(JSON.stringify({ app: "gddforge", version: "99", gdd: sample() }))).toBe(true);
  });

  it("still reads this version, older ones and files without a version", () => {
    for (const version of [GDD_JSON_VERSION, 0, undefined, "1"]) {
      const text = JSON.stringify({ app: "gddforge", version, gdd: sample() });
      expect(readGddJson(text)?.gdd.gameName).toBe("Hollow Keep");
      expect(isNewerGddJson(text)).toBe(false);
    }
    expect(isNewerGddJson("{not json")).toBe(false);
    expect(isNewerGddJson(JSON.stringify({ app: "other", version: 9 }))).toBe(false);
  });
});
