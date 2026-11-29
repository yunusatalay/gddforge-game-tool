import jsPDF from "jspdf";
import { genreLabel } from "./genre";
import {
  AlignmentType,
  Bookmark,
  BorderStyle,
  Document,
  Footer,
  Header,
  InternalHyperlink,
  LevelFormat,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  Tab,
  TabStopType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  HeadingLevel,
  WidthType,
} from "docx";
import { saveAs } from "file-saver";
import { CATEGORIES, CategoryId } from "./categories";
import { GddState } from "./gddTypes";
import { dicts, Lang, T as Dict, techLabel } from "./i18n";
import { forExport } from "./textClean";

// Palette
// The exported document follows the app's "paper and ink" look: warm ink on
// white pages, a warm paper cover, and the category colour as the one accent.

type RGB = [number, number, number];

const INK: RGB = [34, 30, 27];
const BODY: RGB = [58, 53, 48];
const MUTED: RGB = [112, 104, 96];
const RULE: RGB = [224, 216, 204];
const PAPER: RGB = [244, 240, 233];

const toHex = (c: RGB) => c.map((v) => v.toString(16).padStart(2, "0")).join("");

function hslToRgb(h: number, s: number, l: number): RGB {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return [f(0), f(8), f(4)];
}

/** The category colour, or the app's signature amber when no category is set. */
export function accentRgb(cat: CategoryId | ""): RGB {
  if (!cat) return hslToRgb(38, 90, 60);
  const { h, s, l } = CATEGORIES[cat].hsl;
  return hslToRgb(h, s, l);
}

// Content

const oneLine = (s: string) => s.replace(/\s*\n+\s*/g, " ").trim();
const BULLET_RE = /^\s*[-*•]\s+/;

/** Free text as paragraphs of lines; blank lines separate paragraphs. */
const paragraphsOf = (text: string) =>
  text
    .replace(/\r\n?/g, "\n")
    .trim()
    .split(/\n\s*\n/)
    .map((p) => p.split("\n").map((l) => l.trimEnd()).filter((l) => l.trim()))
    .filter((p) => p.length);

/** The first sentence or two of the vision, shown on the cover. */
export function coverLogline(vision: string, max = 220): string {
  const text = oneLine(vision.replace(BULLET_RE, ""));
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const sentence = cut.match(/^(.{60,}[.!?])\s/);
  if (sentence) return sentence[1];
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "") + "…";
}

interface DocModel {
  t: Dict;
  locale: string;
  title: string;
  category: string;
  hasCategory: boolean;
  references: string[];
  logline: string;
  created: string;
  characters: Array<{ name: string; role: string }>;
  scenes: string[];
  tech: Array<{ label: string; value: string }>;
  sections: Array<{ id: SectionId; n: string; title: string }>;
}

type SectionId = "info" | "vision" | "mechanics" | "story" | "characters" | "scenes" | "ui" | "goals" | "tech";
const SECTION_ORDER: SectionId[] = ["info", "vision", "mechanics", "story", "characters", "scenes", "ui", "goals", "tech"];

/** The shared content of the PDF and DOCX exports. Exported for tests. */
export function buildModel(state: GddState, lang: Lang, now: Date): DocModel {
  const t = dicts[lang];
  const locale = lang === "tr" ? "tr-TR" : "en-US";
  const none = t.notProvided;
  return {
    t,
    locale,
    title: oneLine(state.gameName) || t.untitled,
    category: genreLabel(state, t.categories) || none,
    hasCategory: !!state.category,
    references: state.category ? CATEGORIES[state.category].references : [],
    logline: coverLogline(state.vision),
    created: now.toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" }),
    characters: state.characters
      .filter((c) => c.name.trim() || c.role.trim())
      .map((c) => ({ name: oneLine(c.name) || "—", role: oneLine(c.role) || "—" })),
    scenes: state.scenes.map((s) => oneLine(s.name)).filter(Boolean),
    tech: [
      { label: t.engine, value: state.tech.engine ? techLabel(t, state.tech.engine) : none },
      {
        label: t.platform,
        value: state.tech.platforms.length ? state.tech.platforms.map((p) => techLabel(t, p)).join(", ") : none,
      },
      { label: t.audience, value: state.tech.audience ? techLabel(t, state.tech.audience) : none },
    ],
    sections: SECTION_ORDER.map((id, i) => ({ id, n: String(i + 1).padStart(2, "0"), title: t.docSection[id] })),
  };
}

/** File name for a downloaded document, e.g. `Son-Fener.pdf`. Keeps non-English letters. */
export function docFilename(gdd: GddState, ext: "pdf" | "docx"): string {
  const base = gdd.gameName
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${base || "gdd"}.${ext}`;
}

// PDF fonts
// Noto Sans is embedded so Turkish letters (ğ, ş, ı, İ...) render everywhere.

export interface PdfFonts {
  regular: string;
  bold: string;
}

let fontPromise: Promise<PdfFonts> | null = null;

const arrayBufferToBase64 = (buf: ArrayBuffer) => {
  let binary = "";
  const bytes = new Uint8Array(buf);
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)));
  }
  return btoa(binary);
};

async function loadFonts(): Promise<PdfFonts> {
  if (fontPromise) return fontPromise;
  fontPromise = (async () => {
    const fetchTtf = async (url: string) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Font ${url} -> ${res.status}`);
      const buf = await res.arrayBuffer();
      const head = new Uint8Array(buf.slice(0, 4));
      // Valid TTF/OTF magic: 0x00010000, "OTTO", "true", "typ1"
      const isTtf =
        (head[0] === 0x00 && head[1] === 0x01 && head[2] === 0x00 && head[3] === 0x00) ||
        head[0] === 0x4f /* O */ ||
        head[0] === 0x74; /* t */
      if (!isTtf) throw new Error(`Font ${url} is not a valid TTF`);
      return buf;
    };
    const [r, b] = await Promise.all([
      fetchTtf(`${import.meta.env.BASE_URL}fonts/NotoSans-Regular.ttf`),
      fetchTtf(`${import.meta.env.BASE_URL}fonts/NotoSans-Bold.ttf`),
    ]);
    return { regular: arrayBufferToBase64(r), bold: arrayBufferToBase64(b) };
  })().catch((e) => {
    fontPromise = null; // let the next export retry
    throw e;
  });
  return fontPromise;
}

function registerFonts(doc: jsPDF, fonts: PdfFonts) {
  doc.addFileToVFS("NotoSans-Regular.ttf", fonts.regular);
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "normal");
  doc.addFileToVFS("NotoSans-Bold.ttf", fonts.bold);
  doc.addFont("NotoSans-Bold.ttf", "NotoSans", "bold");
}

// PDF

/**
 * Lays out the GDD as an A4 PDF: a paper cover, a linked contents page, then
 * the sections with a running header and "page / total" footer.
 * Pure apart from jsPDF, so tests and scripts can call it without a browser.
 */
export function buildPdf(raw: GddState, lang: Lang, opts: { fonts?: PdfFonts | null; now?: Date } = {}): jsPDF {
  const state = forExport(raw);
  const m = buildModel(state, lang, opts.now ?? new Date());
  const { t } = m;
  const upper = (s: string) => s.toLocaleUpperCase(m.locale);
  const accent = accentRgb(state.category);

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  let FONT = "helvetica";
  if (opts.fonts) {
    registerFonts(doc, opts.fonts);
    FONT = "NotoSans";
  }
  doc.setProperties({ title: `${m.title} · ${t.docCover}`, subject: t.docCover, creator: "GDDForge" });
  doc.setLanguage(lang === "tr" ? "tr" : "en-US");

  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const MX = 64;
  const CW = W - MX * 2;
  const TOP = 104;
  const BOTTOM = H - 80;
  const LH = 15.5;

  const font = (weight: "normal" | "bold", size: number, color: RGB) => {
    doc.setFont(FONT, weight);
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
  };
  const split = (text: string, width: number): string[] => doc.splitTextToSize(text, width);
  /** Shortens one line with "…" so it fits `width` in the current font. */
  const fitWidth = (text: string, width: number, force = false): string => {
    if (doc.getTextWidth(text) <= width && !force) return text;
    let s = text;
    while (s.length > 1 && doc.getTextWidth(s + "…") > width) s = s.slice(0, -1);
    return s.trimEnd() + "…";
  };
  const rule = (x1: number, y1: number, x2: number, color: RGB = RULE, width = 0.6) => {
    doc.setDrawColor(color[0], color[1], color[2]);
    doc.setLineWidth(width);
    doc.line(x1, y1, x2, y1);
  };
  const fill = (c: RGB) => doc.setFillColor(c[0], c[1], c[2]);

  // Cover
  fill(PAPER);
  doc.rect(0, 0, W, H, "F");
  fill(accent);
  doc.rect(0, 0, 10, H, "F");

  font("bold", 11, INK);
  doc.text("GDDForge", MX, 72);
  font("normal", 9, MUTED);
  doc.text(t.tagline, MX, 87);

  let y = H * 0.34;
  font("bold", 9, MUTED);
  doc.text(upper(t.docCover), MX, y, { charSpace: 1.6 });

  let titleSize = 40;
  font("bold", titleSize, INK);
  let titleLines = split(m.title, CW);
  if (titleLines.length > 3) {
    titleSize = 30;
    font("bold", titleSize, INK);
    titleLines = split(m.title, CW);
    if (titleLines.length > 4) {
      titleLines = titleLines.slice(0, 4);
      titleLines[3] = fitWidth(titleLines[3], CW, true);
    }
  }
  y += titleSize + 8;
  titleLines.forEach((line, i) => doc.text(line, MX, y + i * titleSize * 1.12));
  y += (titleLines.length - 1) * titleSize * 1.12 + 32;

  fill(m.hasCategory ? accent : RULE);
  doc.circle(MX + 4, y - 4, 4, "F");
  font("normal", 12, MUTED);
  doc.text(m.category, MX + 16, y);

  if (m.logline) {
    y += 34;
    rule(MX, y, MX + 48, accent, 1.6);
    y += 28;
    font("normal", 13, BODY);
    split(m.logline, CW * 0.86)
      .slice(0, 6)
      .forEach((line, i) => doc.text(line, MX, y + i * 20));
  }

  rule(MX, H - 112, W - MX);
  font("bold", 7.5, MUTED);
  doc.text(upper(t.docCreated), MX, H - 88, { charSpace: 1 });
  font("normal", 11, INK);
  doc.text(m.created, MX, H - 71);
  font("normal", 9, MUTED);
  doc.text(t.docFooter, W - MX, H - 71, { align: "right" });

  // Contents: two pages are reserved here and filled once page numbers are known
  doc.addPage();
  doc.addPage();
  y = TOP;
  const toc: Array<{ n: string; title: string; page: number }> = [];

  const ensure = (h: number) => {
    if (y + h > BOTTOM) {
      doc.addPage();
      y = TOP;
      return true;
    }
    return false;
  };

  const heading = (n: string, title: string) => {
    if (y > TOP) y += 30;
    ensure(96);
    toc.push({ n, title, page: doc.getNumberOfPages() });
    font("bold", 9, MUTED);
    doc.text(n, MX, y, { charSpace: 1 });
    y += 26;
    font("bold", 19, INK);
    const lines = split(title, CW);
    lines.forEach((line, i) => doc.text(line, MX, y + i * 23));
    y += (lines.length - 1) * 23 + 13;
    fill(accent);
    doc.rect(MX, y, 28, 2.4, "F");
    y += 26;
  };

  const empty = () => {
    font("normal", 10.5, MUTED);
    doc.text(t.notProvided, MX, y);
    y += LH;
  };

  const prose = (text: string) => {
    const paras = paragraphsOf(text);
    if (!paras.length) return empty();
    paras.forEach((para, pi) => {
      font("normal", 10.5, BODY);
      const lines = para.flatMap((raw) => {
        const bullet = BULLET_RE.test(raw);
        return split(bullet ? raw.replace(BULLET_RE, "") : raw.trim(), CW - (bullet ? 16 : 0)).map(
          (text, li) => ({ text, bullet, dot: bullet && li === 0 }),
        );
      });
      // No lone first line at a page bottom, no lone last lines at the top of the next.
      ensure((lines.length <= 3 ? lines.length : 2) * LH);
      lines.forEach((line, li) => {
        const left = lines.length - li;
        if (y + LH > BOTTOM || (li > 0 && left <= 2 && y + left * LH > BOTTOM && lines.length > 3)) {
          doc.addPage();
          y = TOP;
        }
        font("normal", 10.5, BODY);
        if (line.dot) {
          fill(accent);
          doc.circle(MX + 4, y - 3.6, 2, "F");
        }
        doc.text(line.text, MX + (line.bullet ? 16 : 0), y);
        y += LH;
      });
      if (pi < paras.length - 1) y += 8;
    });
  };

  const label = (text: string, x: number, yy: number) => {
    font("bold", 7.5, MUTED);
    doc.text(upper(text), x, yy, { charSpace: 0.8 });
  };

  for (const s of m.sections) {
    heading(s.n, s.title);

    if (s.id === "info") {
      const colW = CW / 2;
      const cols = [
        { label: t.step1GameName, value: m.title, dot: false },
        { label: t.step1Category, value: m.category, dot: m.hasCategory },
      ];
      ensure(48);
      let rows = 1;
      cols.forEach((c, i) => {
        const x = MX + i * colW;
        label(c.label, x, y);
        font("normal", 12, INK);
        const lines = split(c.value, colW - 24).slice(0, 3);
        if (c.dot) {
          fill(accent);
          doc.circle(x + 4, y + 18 - 4, 3.5, "F");
        }
        lines.forEach((line, li) => doc.text(line, x + (c.dot ? 14 : 0), y + 18 + li * 16));
        rows = Math.max(rows, lines.length);
      });
      y += 18 + (rows - 1) * 16 + 24;

      if (m.references.length) {
        ensure(46);
        label(t.similarGames, MX, y);
        y += 12;
        font("normal", 9.5, BODY);
        let x = MX;
        const chipH = 19;
        for (const full of m.references) {
          const ref = fitWidth(full, CW - 16);
          const w = doc.getTextWidth(ref) + 16;
          if (x + w > MX + CW) {
            x = MX;
            y += chipH + 6;
          }
          doc.setDrawColor(RULE[0], RULE[1], RULE[2]);
          doc.setLineWidth(0.8);
          doc.roundedRect(x, y, w, chipH, 9.5, 9.5, "S");
          doc.text(ref, x + 8, y + 13);
          x += w + 6;
        }
        y += chipH + 4;
      }
    } else if (s.id === "characters") {
      if (!m.characters.length) {
        empty();
        continue;
      }
      const nameW = 150;
      rule(MX, y - 4, MX + CW);
      for (const c of m.characters) {
        font("bold", 10.5, INK);
        const nameLines = split(c.name, nameW - 12);
        font("normal", 10.5, BODY);
        const roleLines = split(c.role, CW - nameW);
        const rowH = 15 + (Math.max(nameLines.length, roleLines.length) - 1) * LH + 11;
        if (ensure(rowH)) rule(MX, y - 4, MX + CW);
        const base = y + 11;
        font("bold", 10.5, INK);
        nameLines.forEach((line, i) => doc.text(line, MX, base + i * LH));
        font("normal", 10.5, BODY);
        roleLines.forEach((line, i) => doc.text(line, MX + nameW, base + i * LH));
        y += rowH;
        rule(MX, y - 4, MX + CW);
      }
      y += 4;
    } else if (s.id === "scenes") {
      if (!m.scenes.length) {
        empty();
        continue;
      }
      m.scenes.forEach((scene, i) => {
        font("normal", 10.5, BODY);
        const lines = split(scene, CW - 26);
        lines.forEach((line, li) => {
          ensure(LH);
          if (li === 0) {
            font("bold", 10.5, MUTED);
            doc.text(String(i + 1), MX + 12, y, { align: "right" });
          }
          font("normal", 10.5, BODY);
          doc.text(line, MX + 26, y);
          y += LH;
        });
        y += 3;
      });
    } else if (s.id === "tech") {
      const gap = 10;
      const boxW = (CW - gap * 2) / 3;
      font("bold", 10.5, INK);
      const values = m.tech.map((k) => split(k.value, boxW - 24));
      const boxH = 36 + (Math.max(...values.map((v) => v.length)) - 1) * 14 + 14;
      ensure(boxH);
      y -= 6;
      m.tech.forEach((k, i) => {
        const x = MX + i * (boxW + gap);
        doc.setDrawColor(RULE[0], RULE[1], RULE[2]);
        doc.setLineWidth(0.8);
        doc.roundedRect(x, y, boxW, boxH, 4, 4, "S");
        label(k.label, x + 12, y + 18);
        font("bold", 10.5, INK);
        values[i].forEach((line, li) => doc.text(line, x + 12, y + 36 + li * 14));
      });
      y += boxH;
    } else {
      prose(state[s.id]);
    }
  }

  // Contents
  doc.setPage(2);
  y = TOP + 8;
  font("bold", 9, MUTED);
  doc.text(upper(t.docCover), MX, y, { charSpace: 1.6 });
  y += 34;
  font("bold", 26, INK);
  doc.text(t.docContents, MX, y);
  y += 16;
  fill(accent);
  doc.rect(MX, y, 28, 2.4, "F");
  y += 40;
  rule(MX, y - 20, MX + CW);
  for (const e of toc) {
    font("bold", 9, MUTED);
    doc.text(e.n, MX, y, { charSpace: 1 });
    font("normal", 12.5, INK);
    doc.text(e.title, MX + 34, y);
    font("normal", 11, MUTED);
    doc.text(String(e.page), MX + CW, y, { align: "right" });
    doc.link(MX, y - 20, CW, 32, { pageNumber: e.page });
    rule(MX, y + 12, MX + CW);
    y += 32;
  }

  // Running header and footer on every page after the cover
  const total = doc.getNumberOfPages();
  font("normal", 8.5, MUTED);
  let headTitle = m.title;
  if (doc.getTextWidth(headTitle) > CW * 0.55) {
    while (headTitle.length > 1 && doc.getTextWidth(headTitle + "…") > CW * 0.55) headTitle = headTitle.slice(0, -1);
    headTitle = headTitle.trimEnd() + "…";
  }
  for (let p = 2; p <= total; p++) {
    doc.setPage(p);
    font("normal", 8.5, MUTED);
    doc.text(headTitle, MX, 52);
    doc.text(t.docCover, W - MX, 52, { align: "right" });
    rule(MX, 62, W - MX);
    rule(MX, H - 58, W - MX);
    font("bold", 8.5, MUTED);
    doc.text("GDDForge", MX, H - 42);
    font("normal", 8.5, MUTED);
    doc.text(`${p} / ${total}`, W - MX, H - 42, { align: "right" });
  }
  doc.setPage(1);
  return doc;
}

/**
 * Builds and downloads the PDF. Returns `{ fontFallback: true }` when the
 * embedded font couldn't load and Helvetica (no Turkish ı/ş/ğ) was used, so
 * the caller can tell the user.
 */
export async function generatePdf(raw: GddState, lang: Lang): Promise<{ fontFallback: boolean }> {
  let fonts: PdfFonts | null = null;
  try {
    fonts = await loadFonts();
  } catch (e) {
    console.warn("Noto Sans failed to load, falling back to Helvetica", e);
  }
  buildPdf(raw, lang, { fonts }).save(docFilename(raw, "pdf"));
  return { fontFallback: !fonts };
}

// DOCX

// A4 in twentieths of a point, 2 cm margins.
const A4_W = 11906;
const A4_H = 16838;
const MARGIN = 1134;
const TEXT_W = A4_W - MARGIN * 2;

const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: "auto" } as const;
const ruleBorder = (size = 4) => ({ style: BorderStyle.SINGLE, size, color: toHex(RULE) }) as const;

/** Builds the Word version of the GDD, laid out like the PDF. */
export function buildDocx(raw: GddState, lang: Lang, now: Date = new Date()): Document {
  const state = forExport(raw);
  const m = buildModel(state, lang, now);
  const { t } = m;
  const upper = (s: string) => s.toLocaleUpperCase(m.locale);
  const accent = toHex(accentRgb(state.category));
  const ink = toHex(INK);
  const body = toHex(BODY);
  const muted = toHex(MUTED);

  const labelRun = (text: string) =>
    new TextRun({ text: upper(text), bold: true, size: 15, color: muted, characterSpacing: 16 });

  const empty = () =>
    new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: t.notProvided, color: muted })] });

  const prose = (text: string): Paragraph[] => {
    const paras = paragraphsOf(text);
    if (!paras.length) return [empty()];
    const out: Paragraph[] = [];
    for (const para of paras) {
      let lines: string[] = [];
      const flush = () => {
        if (!lines.length) return;
        out.push(
          new Paragraph({
            spacing: { after: 160 },
            children: lines.map((l, i) => new TextRun({ text: l.trim(), break: i ? 1 : 0 })),
          }),
        );
        lines = [];
      };
      for (const line of para) {
        if (BULLET_RE.test(line)) {
          flush();
          out.push(
            new Paragraph({
              numbering: { reference: "bullets", level: 0 },
              spacing: { after: 80 },
              children: [new TextRun(line.replace(BULLET_RE, ""))],
            }),
          );
        } else {
          lines.push(line);
        }
      }
      flush();
    }
    return out;
  };

  const heading = (s: DocModel["sections"][number]) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: accent, space: 6 } },
      children: [
        new TextRun({ text: `${s.n}   `, font: "Calibri", size: 18, bold: true, color: muted }),
        new Bookmark({ id: `section-${s.id}`, children: [new TextRun(s.title)] }),
      ],
    });

  const borderless = {
    top: NO_BORDER,
    bottom: NO_BORDER,
    left: NO_BORDER,
    right: NO_BORDER,
    insideHorizontal: NO_BORDER,
    insideVertical: NO_BORDER,
  };

  const cell = (width: number, children: Paragraph[]) =>
    new TableCell({ width: { size: width, type: WidthType.DXA }, margins: { top: 100, bottom: 100, left: 0, right: 160 }, children });

  const sectionBody = (id: SectionId): (Paragraph | Table)[] => {
    if (id === "info") {
      const half = TEXT_W / 2;
      const out: (Paragraph | Table)[] = [
        new Table({
          width: { size: TEXT_W, type: WidthType.DXA },
          columnWidths: [half, half],
          borders: borderless,
          rows: [
            new TableRow({
              children: [
                cell(half, [
                  new Paragraph({ children: [labelRun(t.step1GameName)] }),
                  new Paragraph({ children: [new TextRun({ text: m.title, size: 24, color: ink })] }),
                ]),
                cell(half, [
                  new Paragraph({ children: [labelRun(t.step1Category)] }),
                  new Paragraph({
                    children: [
                      ...(m.hasCategory ? [new TextRun({ text: "●  ", color: accent, size: 20 })] : []),
                      new TextRun({ text: m.category, size: 24, color: ink }),
                    ],
                  }),
                ]),
              ],
            }),
          ],
        }),
      ];
      if (m.references.length) {
        out.push(
          new Paragraph({ spacing: { before: 200 }, children: [labelRun(t.similarGames)] }),
          new Paragraph({ spacing: { after: 160 }, children: [new TextRun(m.references.join("  ·  "))] }),
        );
      }
      return out;
    }
    if (id === "characters") {
      if (!m.characters.length) return [empty()];
      const nameW = 2800;
      return [
        new Table({
          width: { size: TEXT_W, type: WidthType.DXA },
          columnWidths: [nameW, TEXT_W - nameW],
          borders: { ...borderless, top: ruleBorder(), bottom: ruleBorder(), insideHorizontal: ruleBorder() },
          rows: m.characters.map(
            (c) =>
              new TableRow({
                children: [
                  cell(nameW, [new Paragraph({ children: [new TextRun({ text: c.name, bold: true, color: ink })] })]),
                  cell(TEXT_W - nameW, [new Paragraph({ children: [new TextRun(c.role)] })]),
                ],
              }),
          ),
        }),
      ];
    }
    if (id === "scenes") {
      if (!m.scenes.length) return [empty()];
      return m.scenes.map(
        (scene) =>
          new Paragraph({ numbering: { reference: "scenes", level: 0 }, spacing: { after: 80 }, children: [new TextRun(scene)] }),
      );
    }
    if (id === "tech") {
      const colW = Math.floor(TEXT_W / 3);
      return [
        new Table({
          width: { size: colW * 3, type: WidthType.DXA },
          columnWidths: [colW, colW, colW],
          borders: {
            top: ruleBorder(6),
            bottom: ruleBorder(6),
            left: ruleBorder(6),
            right: ruleBorder(6),
            insideHorizontal: ruleBorder(6),
            insideVertical: ruleBorder(6),
          },
          rows: [
            new TableRow({
              children: m.tech.map(
                (k) =>
                  new TableCell({
                    width: { size: colW, type: WidthType.DXA },
                    margins: { top: 140, bottom: 140, left: 180, right: 180 },
                    children: [
                      new Paragraph({ spacing: { after: 60 }, children: [labelRun(k.label)] }),
                      new Paragraph({ children: [new TextRun({ text: k.value, bold: true, color: ink })] }),
                    ],
                  }),
              ),
            }),
          ],
        }),
      ];
    }
    return prose(state[id]);
  };

  const cover: Paragraph[] = [
    new Paragraph({ children: [new TextRun({ text: "GDDForge", bold: true, size: 22, color: ink })] }),
    new Paragraph({ children: [new TextRun({ text: t.tagline, size: 18, color: muted })] }),
    new Paragraph({ spacing: { before: 3600, after: 240 }, children: [labelRun(t.docCover)] }),
    new Paragraph({
      spacing: { after: 280, line: 240 },
      children: [new TextRun({ text: m.title, font: "Georgia", bold: true, size: 72, color: ink })],
    }),
    new Paragraph({
      spacing: { after: 360 },
      children: [
        new TextRun({ text: "●  ", color: m.hasCategory ? accent : toHex(RULE), size: 22 }),
        new TextRun({ text: m.category, size: 24, color: muted }),
      ],
    }),
    // A short accent rule, like the one on the PDF cover.
    new Paragraph({
      spacing: { after: 360 },
      indent: { right: TEXT_W - 960 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: accent, space: 1 } },
      children: [],
    }),
    ...(m.logline
      ? [new Paragraph({ spacing: { after: 240, line: 360 }, children: [new TextRun({ text: m.logline, size: 26, color: body })] })]
      : []),
    new Paragraph({
      spacing: { before: 2400 },
      border: { top: ruleBorder(6) },
      children: [labelRun(t.docCreated)],
    }),
    new Paragraph({
      tabStops: [{ type: TabStopType.RIGHT, position: TEXT_W }],
      children: [
        new TextRun({ text: m.created, size: 22, color: ink }),
        new TextRun({ children: [new Tab(), t.docFooter], size: 18, color: muted }),
      ],
    }),
    new Paragraph({ children: [new PageBreak()] }),
  ];

  const contents: Paragraph[] = [
    new Paragraph({ spacing: { after: 160 }, children: [labelRun(t.docCover)] }),
    new Paragraph({
      spacing: { after: 360 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: accent, space: 6 } },
      children: [new TextRun({ text: t.docContents, font: "Georgia", bold: true, size: 48, color: ink })],
    }),
    ...m.sections.map(
      (s) =>
        new Paragraph({
          spacing: { before: 60, after: 60 },
          border: { bottom: ruleBorder() },
          tabStops: [{ type: TabStopType.LEFT, position: 680 }],
          children: [
            new TextRun({ text: s.n, bold: true, size: 18, color: muted }),
            new TextRun({ children: [new Tab()] }),
            new InternalHyperlink({
              anchor: `section-${s.id}`,
              children: [new TextRun({ text: s.title, size: 24, color: ink })],
            }),
          ],
        }),
    ),
    new Paragraph({ children: [new PageBreak()] }),
  ];

  const sectionsBody = m.sections.flatMap((s) => [heading(s), ...sectionBody(s.id)]);

  const runningHeader = new Header({
    children: [
      new Paragraph({
        tabStops: [{ type: TabStopType.RIGHT, position: TEXT_W }],
        border: { bottom: ruleBorder() },
        children: [new TextRun({ children: [m.title, new Tab(), t.docCover], size: 17, color: muted })],
      }),
    ],
  });
  const runningFooter = new Footer({
    children: [
      new Paragraph({
        tabStops: [{ type: TabStopType.RIGHT, position: TEXT_W }],
        border: { top: ruleBorder() },
        children: [
          new TextRun({ text: "GDDForge", bold: true, size: 17, color: muted }),
          new TextRun({ children: [new Tab(), PageNumber.CURRENT, " / ", PageNumber.TOTAL_PAGES], size: 17, color: muted }),
        ],
      }),
    ],
  });
  const blank = () => new Paragraph({ children: [] });

  return new Document({
    creator: "GDDForge",
    lastModifiedBy: "GDDForge",
    title: `${m.title} · ${t.docCover}`,
    subject: t.docCover,
    styles: {
      default: {
        document: { run: { font: "Calibri", size: 21, color: body }, paragraph: { spacing: { line: 300 } } },
      },
      paragraphStyles: [
        {
          id: "Heading1",
          name: "Heading 1",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: { font: "Georgia", size: 36, bold: true, color: ink },
          paragraph: { spacing: { before: 560, after: 240 }, keepNext: true, keepLines: true },
        },
      ],
    },
    numbering: {
      config: [
        {
          reference: "bullets",
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: "•",
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 360, hanging: 240 } }, run: { color: accent } },
            },
          ],
        },
        {
          reference: "scenes",
          levels: [
            {
              level: 0,
              format: LevelFormat.DECIMAL,
              text: "%1.",
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 420, hanging: 420 } }, run: { color: muted, bold: true } },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          titlePage: true,
          page: { size: { width: A4_W, height: A4_H }, margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN } },
        },
        headers: { default: runningHeader, first: new Header({ children: [blank()] }) },
        footers: { default: runningFooter, first: new Footer({ children: [blank()] }) },
        children: [...cover, ...contents, ...sectionsBody],
      },
    ],
  });
}

export async function generateDocx(raw: GddState, lang: Lang) {
  const blob = await Packer.toBlob(buildDocx(raw, lang));
  saveAs(blob, docFilename(raw, "docx"));
}
