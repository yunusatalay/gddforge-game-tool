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
    const order = ["## Game Info", "## Vision", "## Core Mechanics", "## Story", "## Characters", "## Scenes", "## Interface", "## Goals", "## Technical Specifications"];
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

describe("Markdown link and escaping", () => {
  it("links GDDForge in the closing line", () => {
    expect(gddToMarkdown(sample, "tr").trimEnd().endsWith("_[GDDForge](https://gddforge.yunusatalay.com) ile oluşturuldu_")).toBe(true);
    expect(gddToMarkdown(sample, "en").trimEnd().endsWith("_Made with [GDDForge](https://gddforge.yunusatalay.com)_")).toBe(true);
  });

  it("prints names, genres and scenes literally, without breaking the bold and italics around them", () => {
    const md = gddToMarkdown(
      {
        ...sample,
        gameName: "*Star* _Fox_",
        category: "other",
        categoryOther: "rogue_like*",
        characters: [{ id: "1", name: "Ali **the** Brave", role: "[link](x) <b>" }],
        scenes: [{ id: "a", name: "# Boss" }, { id: "b", name: "1. Intro" }, { id: "c", name: "- dash" }],
      },
      "en",
    );
    expect(md.split("\n")[0]).toBe(String.raw`# \*Star\* \_Fox\_`);
    expect(md).toContain(String.raw`· rogue\_like\* ·`);
    expect(md).toContain(String.raw`- **Ali \*\*the\*\* Brave** — \[link\](x) \<b\>`);
    expect(md).toContain([String.raw`- \# Boss`, String.raw`- 1\. Intro`, String.raw`- \- dash`].join("\n"));
  });

  it("shows raw HTML and images in free text as text", () => {
    const md = gddToMarkdown(
      { ...sample, vision: 'A calm game.\n\n<img src="https://attacker.test/t.gif" width=0>\n![](https://attacker.test/x.png?d=1)\n<script>alert(1)</script>' },
      "en",
    );
    const vision = md.slice(md.indexOf("## Vision"), md.indexOf("## Core Mechanics"));
    expect(vision).not.toMatch(/<img|<script|!\[\]\(/);
    expect(vision).toContain('&lt;img src="https://attacker.test/t.gif" width=0>');
    expect(vision).toContain("!\\[](https://attacker.test/x.png?d=1)");
  });

  it("keeps http(s) links and turns every other link into plain text", () => {
    const md = gddToMarkdown(
      {
        ...sample,
        vision: [
          "See [the wiki](https://example.com/wiki) and [Docs](HTTP://example.com).",
          "[Download the patch](javascript:alert(1)) or [this](data:text/html,x) or [that](<file:///c:/x.exe>).",
          "[nested [brackets]](vbscript:x) and [spaced]( javascript:y )",
          "[ref]: javascript:alert(2)",
          "[ok]: https://example.com",
        ].join("\n"),
      },
      "en",
    );
    expect(md).toContain("[the wiki](https://example.com/wiki)");
    expect(md).toContain("[Docs](HTTP://example.com)");
    expect(md).toContain("[Download the patch]");
    expect(md).not.toMatch(/\]\((?!https?:\/\/)/i);
    expect(md).not.toMatch(/^\[ref\]:/m);
    expect(md).toContain("[ok]\\: https://example.com"); // a definition line would be hidden
  });

  it("leaves no link definition alive, wherever it hides", () => {
    const target = "javascript:alert(1)";
    const vision = [`> [a]: ${target}`, `- [b]: ${target}`, `1. [c]: ${target}`, `• [d]: ${target}`, `[e\nf]: ${target}`, `[g\\]h]: ${target}`, "[Boss]: hard"].join("\n\n");
    const md = gddToMarkdown({ ...sample, vision }, "en");
    expect(md).not.toMatch(/\]:/);
    expect(md).toContain("[Boss]\\: hard");
  });

  it("doesn't lose text that only looks like a link", () => {
    const md = gddToMarkdown({ ...sample, vision: "dizi[0](kaynak) and [me](mailto:a@b.test)" }, "en");
    expect(md).toContain("dizi[0]\\(kaynak) and [me]\\(mailto:a@b.test)");
  });

  it("keeps a list apart from the plain lines around it", () => {
    const md = gddToMarkdown({ ...sample, mechanics: "Flow:\n2. World War\n- Parry\nThen rest\n- Dodge\n  while running" }, "en");
    expect(md).toContain("Flow:\n\n2. World War\n- Parry\n\nThen rest\n- Dodge\n  while running");
  });

  it("keeps lines that Markdown would turn into a heading or pull into the block above", () => {
    const md = gddToMarkdown({ ...sample, vision: "Title\n---\nMore\n===\n> said\nPlain\n- a\n  cont\nEnd" }, "en");
    expect(md).toContain("Title\n\n---  \nMore\n\n===  \n> said\n\nPlain\n- a\n  cont\n\nEnd");
  });

  it("still reads well for ordinary prose, lists and headings", () => {
    const md = gddToMarkdown({ ...sample, mechanics: "## Combat\n- Parry\n- Dodge\n\nScore > 10 means a win & a *star*." }, "en");
    expect(md).toContain("#### Combat\n- Parry\n- Dodge\n\nScore > 10 means a win & a *star*.");
  });

  it("keeps free text's line breaks and lists, and nests the user's headings under the section", () => {
    const md = gddToMarkdown(
      { ...sample, vision: "First line\nsecond line\n\n• dot item\n• another\n\n# My heading\nAfter *it*" },
      "en",
    );
    const vision = md.slice(md.indexOf("## Vision"), md.indexOf("## Core Mechanics"));
    expect(vision).toContain("First line  \nsecond line\n\n- dot item\n- another\n\n### My heading\nAfter *it*");
    expect(md.match(/^# /gm)).toHaveLength(1);
  });
});
