import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { blankGdd, clearDraft, currentDocId, draftRevision, isBlank, loadDraft, newDocId, sanitizeGdd, saveDraft } from "@/lib/gddStorage";

const KEY = "gddforge:draft:v1";

beforeEach(() => window.localStorage.clear());

// What a tab that has seen the latest draft would pass.
const base = () => ({ docId: currentDocId(), rev: draftRevision() });
afterEach(() => vi.restoreAllMocks());

describe("gdd draft autosave", () => {
  it("round-trips a draft and its step", () => {
    const gdd = { ...blankGdd(), gameName: "Hollow Keep", category: "rpg" as const, vision: "A quiet dungeon crawler" };
    saveDraft(gdd, 4, base());
    const back = loadDraft();
    expect(back?.step).toBe(4);
    expect(back?.gdd.gameName).toBe("Hollow Keep");
    expect(back?.gdd.category).toBe("rpg");
  });

  it("saving an emptied document keeps the key but loads as no draft", () => {
    saveDraft({ ...blankGdd(), gameName: "x" }, 2, base());
    saveDraft(blankGdd(), 1, base());
    expect(window.localStorage.getItem(KEY)).not.toBeNull();
    expect(loadDraft()).toBeNull();
    expect(draftRevision()).toBe(2);
  });

  it("counts revisions up and refuses to write over a newer one", () => {
    const seen = base();
    expect(saveDraft({ ...blankGdd(), gameName: "first" }, 1, seen)).toBe(1);
    expect(saveDraft({ ...blankGdd(), gameName: "older tab" }, 1, seen)).toBe("conflict");
    expect(loadDraft()?.gdd.gameName).toBe("first");
    expect(loadDraft()?.rev).toBe(1);
  });

  it("refuses to write once another tab started a new document", () => {
    const seen = base();
    newDocId();
    expect(saveDraft({ ...blankGdd(), gameName: "old doc" }, 1, seen)).toBe("conflict");
    expect(loadDraft()).toBeNull();
  });

  it("reads drafts saved before revisions existed", () => {
    window.localStorage.setItem(KEY, JSON.stringify({ v: 1, gdd: { gameName: "Legacy" }, step: 3, savedAt: 1 }));
    expect(loadDraft()).toMatchObject({ step: 3, rev: 0 });
    expect(saveDraft({ ...blankGdd(), gameName: "Legacy 2" }, 3, base())).toBe(1);
  });

  it("clearDraft removes the stored draft", () => {
    saveDraft({ ...blankGdd(), gameName: "x" }, 1, base());
    clearDraft();
    expect(loadDraft()).toBeNull();
  });

  it("clamps the step into the valid range", () => {
    saveDraft({ ...blankGdd(), gameName: "x" }, 99, base());
    expect(loadDraft()?.step).toBe(9);
    window.localStorage.setItem(KEY, JSON.stringify({ gdd: { gameName: "x" }, step: -3 }));
    expect(loadDraft()?.step).toBe(1);
  });

  it("survives corrupt storage content", () => {
    window.localStorage.setItem(KEY, "{not json");
    expect(loadDraft()).toBeNull();
    window.localStorage.setItem(KEY, JSON.stringify([1, 2, 3]));
    expect(loadDraft()).toBeNull();
  });
});

describe("sanitizeGdd", () => {
  it("rejects wrong types, unknown enums and oversized values", () => {
    const g = sanitizeGdd({
      gameName: "n".repeat(500),
      category: "<script>",
      vision: 123,
      characters: [{ id: "c1", name: "A", role: { x: 1 } }, "junk", null],
      scenes: "nope",
      tech: { engine: "Godot", platforms: ["PC", "Toaster"], audience: "Everyone" },
    });
    expect(g.gameName).toHaveLength(80);
    expect(g.category).toBe("");
    expect(g.vision).toBe("");
    expect(g.characters[0]).toMatchObject({ id: "c1", name: "A", role: "" });
    expect(g.scenes).toHaveLength(1);
    expect(g.tech).toEqual({ engine: "", platforms: ["PC"], audience: "" });
  });

  it("always leaves at least one character and scene row", () => {
    const g = sanitizeGdd({ characters: [], scenes: [] });
    expect(g.characters).toHaveLength(1);
    expect(g.scenes).toHaveLength(1);
    expect(isBlank(g)).toBe(true);
  });

  it("caps list lengths", () => {
    const g = sanitizeGdd({
      characters: Array.from({ length: 50 }, (_, i) => ({ id: `c${i}`, name: "n", role: "r" })),
      scenes: Array.from({ length: 50 }, (_, i) => ({ id: `s${i}`, name: "n" })),
    });
    expect(g.characters).toHaveLength(5);
    expect(g.scenes).toHaveLength(10);
  });
});

describe("saving", () => {
  it("returns the new revision, and says so when the browser refuses", () => {
    const g = { ...blankGdd(), gameName: "X" };
    expect(saveDraft(g, 1, base())).toBe(1);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    expect(saveDraft(g, 1, base())).toBe("storage");
  });

  it("reports a full storage after a new document as a failed save, not a conflict", () => {
    saveDraft({ ...blankGdd(), gameName: "Old" }, 1, base());
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const docId = newDocId();
    expect(saveDraft({ ...blankGdd(), gameName: "New" }, 1, { docId, rev: draftRevision() })).toBe("storage");
  });
});

describe("document id", () => {
  it("keeps the same document id until a new one is started", () => {
    const a = currentDocId();
    expect(currentDocId()).toBe(a);
    const b = newDocId();
    expect(b).not.toBe(a);
    expect(currentDocId()).toBe(b);
  });
});
