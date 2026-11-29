import { readFileSync } from "node:fs";
import { join } from "node:path";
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

import { accentRgb, buildDocx, buildPdf, coverLogline, docFilename, generatePdf } from "@/lib/docGenerators";
import type { GddState } from "@/lib/gddTypes";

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
    expect(out.match(/\/Subtype \/Link/g)?.length).toBe(9);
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

  it("uses the app's amber when no category is set", () => {
    const [r, g, b] = accentRgb("");
    expect(r).toBeGreaterThan(200);
    expect(g).toBeGreaterThan(140);
    expect(b).toBeLessThan(100);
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

  it("tells the caller when the embedded font couldn't load", async () => {
    spyState.saved = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async () => new Response("", { status: 404 })) as unknown as typeof fetch;
    vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      expect(await generatePdf(full, "tr")).toEqual({ fontFallback: true });
      expect(spyState.saved).toEqual(["Gölge-Avcısı.pdf"]);
    } finally {
      globalThis.fetch = realFetch;
      vi.restoreAllMocks();
    }
  });
});
