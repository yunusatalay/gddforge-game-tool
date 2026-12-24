import { describe, expect, it } from "vitest";
import { applyUpdates, sanitizeUpdates } from "@/lib/chatMode";
import { blankGdd } from "@/lib/gddStorage";

describe("chat updates", () => {
  it("lines a list reply up with the filled rows, not with empty ones", () => {
    const prev = {
      ...blankGdd(),
      characters: [
        { id: "a", name: "", role: "" },
        { id: "b", name: "Ada", role: "keeper" },
        { id: "c", name: "Bo", role: "cat" },
      ],
    };
    const next = applyUpdates(prev, { characters: [{ name: "Ada", role: "keeper" }, { name: "Bo", role: "old cat" }] });
    expect(next.characters.map((c) => c.name)).toEqual(["Ada", "Bo", ""]);
    expect(next.characters[1]).toEqual({ id: "c", name: "Bo", role: "old cat" });
  });

  it("does the same for scenes", () => {
    const prev = { ...blankGdd(), scenes: [{ id: "a", name: "" }, { id: "b", name: "Harbor" }] };
    expect(applyUpdates(prev, { scenes: [{ name: "Old harbor" }] }).scenes).toEqual([{ id: "b", name: "Old harbor" }, { id: "a", name: "" }]);
  });

  it("never blanks a field with a value that is only invisible characters", () => {
    expect(sanitizeUpdates({ gameName: "​​", vision: "​" })).toEqual({});
  });
});
