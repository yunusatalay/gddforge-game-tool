import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanSuggestions, getSuggestionsSmart, suggestionRequest } from "@/lib/aiSuggestions";
import { parseChatTurn, sanitizeUpdates } from "@/lib/chatMode";
import { cleanSimilarGames } from "@/lib/similarGames";

const wrap = (obj: unknown) => ({ choices: [{ message: { content: JSON.stringify(obj) } }] });
const realFetch = globalThis.fetch;

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});
afterEach(() => {
  globalThis.fetch = realFetch;
  vi.restoreAllMocks();
});

describe("suggestions", () => {
  it("cleanSuggestions trims, dedupes, filters existing and caps at 5", () => {
    const data = wrap({
      suggestions: [" a one. ", "a one", "b two\"", "existing", "c", "d", "e", "f", "g", 42, "", "x".repeat(60)],
    });
    const out = cleanSuggestions(data, ["existing"]);
    expect(out).toEqual(["a one", "b two", "c", "d", "e"]);
  });

  it("cleanSuggestions returns [] for garbage", () => {
    expect(cleanSuggestions({}, [])).toEqual([]);
    expect(cleanSuggestions(wrap({ suggestions: "nope" }), [])).toEqual([]);
  });

  it("suggestionRequest forces the tool and includes existing picks", () => {
    const req = suggestionRequest({ input: "draft", field: "vision", category: "rpg", language: "en", existing: ["foo"] });
    expect(req.tool_choice.function.name).toBe("return_suggestions");
    expect(req.messages[1].content).toContain("foo");
    expect(req.messages[1].content).toContain("draft");
  });

  it("getSuggestionsSmart is local and does not fetch without providers", async () => {
    const f = vi.fn();
    globalThis.fetch = f as unknown as typeof fetch;
    const res = await getSuggestionsSmart({ input: "", field: "vision", category: "rpg", language: "en" });
    expect(res.source).toBe("local");
    expect(res.items.length).toBeGreaterThan(0);
    expect(f).not.toHaveBeenCalled();
  });
});

describe("chat sanitizing", () => {
  it("drops unknown category and non-object input", () => {
    expect(sanitizeUpdates({ category: "mmo", gameName: "X" })).toEqual({ gameName: "X" });
    expect(sanitizeUpdates({ category: "rpg" })).toEqual({ category: "rpg" });
    expect(sanitizeUpdates(null)).toEqual({});
    expect(sanitizeUpdates("str")).toEqual({});
  });

  it("caps lengths and ignores blank / wrong-typed fields", () => {
    const out = sanitizeUpdates({
      gameName: "n".repeat(200),
      vision: "v".repeat(5000),
      story: "   ",
      ui: 5,
    });
    expect(out.gameName).toHaveLength(80);
    expect(out.vision).toHaveLength(4000);
    expect(out).not.toHaveProperty("story");
    expect(out).not.toHaveProperty("ui");
  });

  it("limits to 5 characters and 10 scenes and drops empties", () => {
    const out = sanitizeUpdates({
      characters: Array.from({ length: 8 }, (_, i) => ({ name: `c${i}`, role: "r".repeat(200) })),
      scenes: [...Array.from({ length: 12 }, (_, i) => ({ name: `s${i}` })), { name: "" }],
    });
    expect(out.characters).toHaveLength(5);
    expect(out.characters![0].role).toHaveLength(80);
    expect(out.scenes).toHaveLength(10);
    expect(sanitizeUpdates({ characters: [{ name: "", role: "" }, null], scenes: [{ name: " " }] })).toEqual({});
  });

  it("parseChatTurn builds a safe turn", () => {
    const turn = parseChatTurn(wrap({ reply: "hello", updates: { category: "puzzle", bogus: 1 }, done: true }));
    expect(turn).toEqual({ reply: "hello", updates: { category: "puzzle" }, done: true });
    expect(parseChatTurn({})).toEqual({ reply: "", updates: {}, done: false });
    expect(parseChatTurn(wrap({ done: "yes" })).done).toBe(false);
  });
});

describe("cleanSimilarGames", () => {
  it("defaults bad similarity to medium, drops untitled, caps at 5", () => {
    const games = [
      { title: "A", reason: "r", similarity: "high" },
      { title: "B", reason: "r", similarity: "extreme" },
      { title: "", reason: "r", similarity: "low" },
      null,
      { title: "C" },
      { title: "D", reason: "x".repeat(900), similarity: "low" },
      { title: "E" },
      { title: "F" },
    ];
    const out = cleanSimilarGames(wrap({ games }));
    expect(out).toHaveLength(5);
    expect(out.map((g) => g.title)).toEqual(["A", "B", "C", "D", "E"]);
    expect(out[0].similarity).toBe("high");
    expect(out[1].similarity).toBe("medium");
    expect(out[2].reason).toBe("");
    expect(out[3].reason).toHaveLength(500);
  });

  it("returns [] for garbage", () => {
    expect(cleanSimilarGames({})).toEqual([]);
    expect(cleanSimilarGames(wrap({ games: "x" }))).toEqual([]);
  });
});
