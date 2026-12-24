import { readFileSync } from "node:fs";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { describe, expect, it, vi } from "vitest";
import { Packer } from "docx";
import type { jsPDF } from "jspdf";

// jsPDF puts `text` and `save` on each instance, so a thin subclass records
// what is drawn and saved (only while a test switches it on).
const spyState = vi.hoisted(() => ({
  on: false,
  drawn: [] as Array<{ text: string; right: number }>,
  saved: [] as string[],
}));
vi.mock("jspdf", async (orig) => {
  const real = await orig<typeof import("jspdf")>();
  class Recording extends real.jsPDF {
    constructor(...a: ConstructorParameters<typeof real.jsPDF>) {
      super(...a);
      const text = this.text.bind(this);
      this.text = ((...args: unknown[]) => {
        const [s, x, , opts] = args as [unknown, number, number, { align?: string } | undefined];
        if (spyState.on && typeof s === "string" && opts?.align !== "right") {
          spyState.drawn.push({ text: s, right: x + this.getTextWidth(s) });
        }
        return (text as (...a: unknown[]) => jsPDF)(...args);
      }) as jsPDF["text"];
      this.save = ((name: string) => {
        spyState.saved.push(name);
      }) as unknown as jsPDF["save"];
    }
  }
  return { ...real, jsPDF: Recording, default: Recording };
});

import {
  ACCENT,
  PAPER,
  TITLE_FROM,
  TITLE_TO,
  buildDocx,
  buildPdf,
  coverLogline,
  docFilename,
  generatePdf,
  mix,
} from "@/lib/docGenerators";
import type { GddState } from "@/lib/gddTypes";
import { SITE_URL } from "@/lib/site";

/** The text files in a zip (enough of the format to read a .docx). */
function unzip(buf: Buffer): Map<string, string> {
  const files = new Map<string, string>();
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  let at = buf.readUInt32LE(end + 16);
  for (let n = buf.readUInt16LE(end + 10); n > 0; n--) {
    const method = buf.readUInt16LE(at + 10);
    const size = buf.readUInt32LE(at + 20);
    const nameLen = buf.readUInt16LE(at + 28);
    const skip = nameLen + buf.readUInt16LE(at + 30) + buf.readUInt16LE(at + 32);
    const local = buf.readUInt32LE(at + 42);
    const name = buf.toString("utf8", at + 46, at + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + size);
    files.set(name, (method === 8 ? inflateRawSync(data) : data).toString("utf8"));
    at += 46 + skip;
  }
  return files;
}

const font = (f: string) => readFileSync(join(process.cwd(), "public/fonts", f)).toString("base64");
const fonts = { regular: font("NotoSans-Regular.ttf"), bold: font("NotoSans-Bold.ttf") };
const now = new Date("2026-11-24T10:00:00Z");

const long = (s: string, n: number) => Array.from({ length: n }, () => s).join(" ");

const full: GddState = {
  gameName: "Gölge Avcısı",
  category: "horror",
  categoryOther: "",
  vision: "Işığın azaldığı bir şehirde geçen kısa bir korku oyunu. " + long("Atmosfer önce gelir.", 20),
  mechanics: "- Fener pili sınırlı\n- Sesler yön gösterir\n\n" + long("Her bölüm on dakika sürer.", 30),
  story: long("Şehrin ışıkları bir bir sönüyor.", 60),
  characters: [
    { id: "1", name: "Ayşe", role: "Gece bekçisi" },
    { id: "2", name: "", role: "" },
  ],
  scenes: [
    { id: "1", name: "İstasyon" },
    { id: "2", name: "" },
  ],
  ui: "Neredeyse hiç arayüz yok.",
  goals: "- Dört saatlik oynanış",
  tech: { engine: "Unity", platforms: ["PC"], audience: "Mixed" },
};

const empty: GddState = {
  gameName: "",
  category: "",
  categoryOther: "",
  vision: "",
  mechanics: "",
  story: "",
  characters: [],
  scenes: [],
  ui: "",
  goals: "",
  tech: { engine: "", platforms: [], audience: "" },
};

describe("PDF export", () => {
  it("lays out a cover, a contents page and the sections with Noto Sans", () => {
    const doc = buildPdf(full, "tr", { fonts, now });
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(4);
    const out = doc.output();
    expect(out).toContain("NotoSans");
    // One clickable contents entry per section.
    expect(out.match(/\/Dest \[/g)?.length).toBe(9);
  });

  it("links every printed GDDForge to the site: cover, cover footer and each page footer", () => {
    const doc = buildPdf(full, "en", { fonts, now });
    const out = doc.output();
    const links = out.match(/\/URI \(https:\/\/gddforge\.yunusatalay\.com\)/g) ?? [];
    // Two on the cover, one in the footer of every other page.
    expect(links).toHaveLength(2 + doc.getNumberOfPages() - 1);
    expect(out).toContain(`/URI (${SITE_URL}`);
    // No visible link box drawn around the name.
    expect(out.match(/\/Border \[0 0 0\]/g)?.length).toBe(out.match(/\/Subtype \/Link/g)?.length);
  });

  it("handles an empty document and the Helvetica fallback", () => {
    expect(() => buildPdf(empty, "en", { now })).not.toThrow();
    expect(buildPdf(empty, "en", { now }).getNumberOfPages()).toBeGreaterThanOrEqual(3);
  });
});

describe("DOCX export", () => {
  it("packs both languages", async () => {
    for (const lang of ["tr", "en"] as const) {
      const buf = await Packer.toBuffer(buildDocx(full, lang, now));
      expect(buf.length).toBeGreaterThan(5000);
    }
    const blank = await Packer.toBuffer(buildDocx(empty, "en", now));
    expect(blank.length).toBeGreaterThan(5000);
  });

  it("stays valid XML when a field carries characters XML forbids", async () => {
    const odd = { ...full, gameName: "Cozy\uFFFF Farm\u0007", vision: "Grow crops.\uFFFE\uD800", characters: [{ id: "1", name: "Mi\u0001ra", role: "farmer" }] };
    const zip = unzip(await Packer.toBuffer(buildDocx(odd, "en", now)));
    const doc = zip.get("word/document.xml")!;
    expect(new DOMParser().parseFromString(doc, "application/xml").getElementsByTagName("parsererror")).toHaveLength(0);
    expect(doc).toContain("Cozy Farm");
    expect(doc).toContain("Mira");
  });

  it("links GDDForge on the cover and in the running footer to the site", async () => {
    const zip = unzip(await Packer.toBuffer(buildDocx(full, "tr", now)));
    const doc = zip.get("word/document.xml")!;
    const docRels = zip.get("word/_rels/document.xml.rels")!;
    const ids = [...doc.matchAll(/<w:hyperlink [^>]*r:id="([^"]+)"[^>]*>.*?<\/w:hyperlink>/g)];
    expect(ids).toHaveLength(2);
    for (const [, id] of ids) {
      expect(docRels).toMatch(new RegExp(`Id="${id}"[^>]*Target="${SITE_URL}"[^>]*TargetMode="External"`));
    }
    expect(ids.every(([xml]) => xml.includes(">GDDForge</w:t>"))).toBe(true);
    // The rest of the cover line stays plain text next to the link.
    expect(doc).toContain("> ile oluşturuldu</w:t>");

    const footer = [...zip.keys()].find((k) => /^word\/footer\d+\.xml$/.test(k) && zip.get(k)!.includes("GDDForge"))!;
    const footerId = zip.get(footer)!.match(/<w:hyperlink [^>]*r:id="([^"]+)"/)![1];
    expect(zip.get(footer.replace("word/", "word/_rels/") + ".rels")).toMatch(
      new RegExp(`Id="${footerId}"[^>]*Target="${SITE_URL}"`),
    );
  });
});

describe("export helpers", () => {
  it("keeps non-English letters in file names", () => {
    expect(docFilename(full, "pdf")).toBe("Gölge-Avcısı.pdf");
    expect(docFilename(empty, "docx")).toBe("gdd.docx");
  });

  it("shortens a long vision for the cover", () => {
    expect(coverLogline("Short idea.")).toBe("Short idea.");
    const line = coverLogline(long("A lonely keeper tends the light every night.", 20));
    expect(line.length).toBeLessThanOrEqual(221);
    expect(line.endsWith(".") || line.endsWith("…")).toBe(true);
  });

  it("uses one deep teal accent and a cover title that stays readable", () => {
    const [r, g, b] = ACCENT;
    expect(g).toBeGreaterThan(r + 80);
    expect(b).toBeGreaterThan(r + 80);
    const luminance = (c: number[]) => {
      const [lr, lg, lb] = c.map((v) => {
        const s = v / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
    };
    const contrast = (a: number[], c: number[]) => {
      const [hi, lo] = [luminance(a), luminance(c)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };
    expect(contrast(ACCENT, [255, 255, 255])).toBeGreaterThanOrEqual(4.5);
    for (let t = 0; t <= 1; t += 0.05) {
      expect(contrast(mix(TITLE_FROM, TITLE_TO, t), PAPER)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("PDF long text and font fallback", () => {
  it("never draws text past the right margin, even unbroken words and very long titles", () => {
    spyState.drawn = [];
    spyState.on = true;
    const word = "Çokçokçokuzunbirkelimeki".repeat(8);
    const doc = buildPdf(
      {
        ...full,
        gameName: long("Uzunbaşlık", 8).slice(0, 80),
        vision: `${word} ${word}`,
        story: word,
        characters: [{ id: "1", name: word.slice(0, 80), role: word.slice(0, 80) }],
      },
      "tr",
      { fonts, now },
    );
    spyState.on = false;
    const limit = doc.internal.pageSize.getWidth() - 64 + 0.5;
    expect(spyState.drawn.filter((d) => d.right > limit)).toEqual([]);
    expect(spyState.drawn.length).toBeGreaterThan(20);
  });

  it("ends a game name cut at three lines on the info page with an ellipsis", () => {
    spyState.drawn = [];
    spyState.on = true;
    buildPdf({ ...full, gameName: long("Wwwwwwwwww", 8).slice(0, 80) }, "en", { fonts, now });
    spyState.on = false;
    // The info page prints the name in a half-width column: two words a line.
    const nameLines = spyState.drawn.map((d) => d.text).filter((s) => /^Wwwwwwwwww Wwwwwwwwww…?$/.test(s));
    expect(nameLines).toHaveLength(3);
    expect(nameLines[2].endsWith("…")).toBe(true);
  });

  it("tells the caller when the embedded font couldn't load", async () => {
    spyState.saved = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async () => new Response("", { status: 404 })) as unknown as typeof fetch;
    vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      expect(await generatePdf(full, "tr")).toMatchObject({ fontFallback: true });
      expect(spyState.saved).toEqual(["Gölge-Avcısı.pdf"]);
    } finally {
      globalThis.fetch = realFetch;
      vi.restoreAllMocks();
    }
  });
});

describe("characters the PDF font lacks", () => {
  const drawn = (gdd: GddState) => {
    const missing = new Set<string>();
    spyState.on = true;
    spyState.drawn = [];
    buildPdf(gdd, "en", { fonts, now, missing });
    spyState.on = false;
    return { text: spyState.drawn.map((d) => d.text).join("\n"), missing: [...missing] };
  };
  it("a tab doesn't swallow the rest of its line", () => {
    const { text, missing } = drawn({ ...full, mechanics: "1.\tExplore the ruins\nHP\t100" });
    expect(text).toContain("1. Explore the ruins");
    expect(text).toContain("HP 100");
    expect(text).not.toContain("\t");
    expect(missing).toEqual([]);
  });
  it("signs are written out, and what can't be is reported", () => {
    const { text, missing } = drawn({ ...full, gameName: "Space 🚀 Run™", vision: "A→B, x ≥ 2 ✓", story: "冒険 begins ❤️" });
    expect(text).toContain("A->B, x >= 2 +");
    expect(text).toContain("begins");
    expect(missing).toEqual(["🚀", "冒", "険", "❤"]);
  });
  it("without the font, Turkish letters lose their marks instead of garbling the line", () => {
    spyState.on = true;
    spyState.drawn = [];
    const doc = buildPdf({ ...full, mechanics: "Kılıç ⭐ → ışık" }, "tr", { fonts: null, now });
    spyState.on = false;
    expect(doc.output()).toContain("Kiliç -> isik".replace("ç", "\u00e7"));
    expect(doc.output()).not.toContain("\0K\0");
  });
  it("every stand-in exists in the font", () => {
    const { missing } = drawn({ ...full, vision: "→←↔⇒➔➜➡≤≥≠≈−✓✔✗✘✕★☆■□▪●○►▶✦" });
    expect(missing).toEqual([]);
  });
});

describe("genre examples", () => {
  // The wizard shows a few known games per genre as a hint. The user never
  // picked them, so they must not appear in the document as if they had.
  it("stay out of the PDF, DOCX and Markdown", async () => {
    const { gddToMarkdown } = await import("@/lib/markdownExport");
    spyState.on = true;
    spyState.drawn = [];
    buildPdf(full, "en", { fonts, now });
    spyState.on = false;
    const pdfText = spyState.drawn.map((d) => d.text).join(" ");
    const docx = unzip(await Packer.toBuffer(buildDocx(full, "en", now))).get("word/document.xml")!;
    const md = gddToMarkdown(full, "en", now);
    for (const out of [pdfText, docx, md]) {
      expect(out).not.toContain("Resident Evil");
      expect(out).not.toContain("Silent Hill");
    }
    expect(pdfText).toContain("Horror");
  });
});
