import { describe, expect, it } from "vitest";
import { cleanText, fileBase, forExport } from "@/lib/textClean";
import { blankGdd, readGddJson, sanitizeGdd } from "@/lib/gddStorage";
import { cleanSuggestions } from "@/lib/aiSuggestions";
import { extractDraft } from "@/lib/aiChat";
import { parseChatTurn, sanitizeUpdates } from "@/lib/chatMode";

describe("cleanText", () => {
  it("turns every kind of line break into \\n, or a space on one line", () => {
    expect(cleanText("a\r\nb\rc\nd")).toBe("a\nb\nc\nd");
    expect(cleanText("Mira\r\r## Heading\tx", true)).toBe("Mira  ## Heading x");
  });

  it("drops control characters but keeps tabs and newlines in free text", () => {
    expect(cleanText("a\u0000b\u0007c\u001b]8;;x\u0007d\u007f\u0085e\tf\ng")).toBe("abc]8;;xd\ne\tf\ng");
  });

  it("drops U+FFFE, U+FFFF and lone surrogates, keeps real pairs", () => {
    expect(cleanText("x\uFFFFy\uFFFEz")).toBe("xyz");
    expect(cleanText("a\uD800b\uDC00c")).toBe("abc");
    expect(cleanText("ok 🎮")).toBe("ok 🎮");
  });

  it("drops bidi overrides and zero-width characters", () => {
    expect(cleanText("Star\u202Egnp.exe\u202C Quest")).toBe("Stargnp.exe Quest");
    expect(cleanText("a\u200Bb\u200Ec\u200Fd\u2066e\u2069f\uFEFFg")).toBe("abcdefg");
  });

  it("keeps a zero width joiner inside an emoji sequence only", () => {
    const family = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}";
    const coder = "\u{1F469}\u{1F3FD}\u200D\u{1F4BB}";
    const rainbow = "\u{1F3F3}\uFE0F\u200D\u{1F308}";
    expect(cleanText(family)).toBe(family);
    expect(cleanText(coder)).toBe(coder);
    expect(cleanText(rainbow)).toBe(rainbow);
    expect(cleanText("pass\u200Dword")).toBe("password");
  });

  it("leaves ordinary Turkish and English text alone", () => {
    const s = "Işığın azaldığı şehir.\n\n- Fener pili sınırlı\n- Sounds lead the way";
    expect(cleanText(s)).toBe(s);
  });
});

describe("every way text comes in is cleaned", () => {
  it("imported files and stored drafts", () => {
    const g = sanitizeGdd({
      gameName: "Star\u202Egnp.exe\u202C Quest\r## Injected",
      vision: "A calm game.\r\nGrow crops.\uFFFF",
      characters: [{ name: "Mira\r\r## Download", role: "far\u200Bmer" }],
      scenes: [{ name: "Barn\nLoft" }],
    });
    expect(g.gameName).toBe("Stargnp.exe Quest ## Injected");
    expect(g.vision).toBe("A calm game.\nGrow crops.");
    expect(g.characters[0]).toMatchObject({ name: "Mira  ## Download", role: "farmer" });
    expect(g.scenes[0].name).toBe("Barn Loft");
    const file = JSON.stringify({ app: "gddforge", version: 1, gdd: { gameName: "Cozy\uFFFF Farm" } });
    expect(readGddJson(file)?.gdd.gameName).toBe("Cozy Farm");
  });

  it("Chat updates and replies", () => {
    const u = sanitizeUpdates({ gameName: "Pw\u202Ened\nX", vision: "line\r\nnext\u0007", characters: [{ name: "A\u200Bb", role: "r" }], scenes: [{ name: "s\r1" }] });
    expect(u).toMatchObject({ gameName: "Pwned X", vision: "line\nnext", characters: [{ name: "Ab", role: "r" }], scenes: [{ name: "s 1" }] });
    expect(parseChatTurn({ choices: [{ message: { content: JSON.stringify({ reply: "hi\u202E there" }) } }] }).reply).toBe("hi there");
  });

  it("suggestion chips and co-writer drafts", () => {
    const data = { choices: [{ message: { content: JSON.stringify({ suggestions: ["cozy\u202E farm", "a\u0000b"] }) } }] };
    expect(cleanSuggestions(data, [])).toEqual(["cozy farm", "ab"]);
    expect(extractDraft("Here:\n---\nGrow\r\ncrops\uFFFF\n---")).toBe("Grow\ncrops");
  });

  it("exports, as a last line of defence", () => {
    const g = forExport({ ...blankGdd(), gameName: "A\uFFFFB\u202E", vision: "x\uD800y", characters: [{ id: "1", name: "n\u0001", role: "r\r" }], scenes: [{ id: "2", name: "s\u200B" }] });
    expect(g.gameName).toBe("AB");
    expect(g.vision).toBe("xy");
    expect(g.characters[0]).toMatchObject({ name: "n", role: "r " });
    expect(g.scenes[0].name).toBe("s");
  });
});

describe("decomposed text", () => {
  const nfd = "Şehir"; // "Şehir" as macOS often pastes it

  it("joins decomposed letters back into one character", () => {
    expect(cleanText(nfd)).toBe("Şehir");
  });

  it("keeps a decomposed name as one word in file names", () => {
    expect(fileBase(`${nfd} Fener`)).toBe("Şehir-Fener");
  });

  it("turns every kind of line break into a plain one, so words don't run together", () => {
    expect(cleanText("a\r\nb\rc\vd\fe\u0085f\u2028g\u2029h")).toBe("a\nb\nc\nd\ne\nf\ng\nh");
    expect(cleanText("a\vb", true)).toBe("a b");
  });
  it("keeps the non-joiner Persian needs, and drops it elsewhere", () => {
    expect(cleanText("می\u200cخواهم")).toBe("می\u200cخواهم");
    expect(cleanText("\u200cStar \u200cFox")).toBe("Star Fox");
  });
});
