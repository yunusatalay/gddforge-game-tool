import type { GddState } from "./gddTypes";

const TAG_RE = /\s*#\[([^\]]+)\]/g;

/** Turns the `#[idea]` chips the editor inserts into plain words. */
export function cleanTags(text: string): string {
  return text.replace(TAG_RE, (_, tag: string) => ` ${tag}`).trim();
}

// Control characters other than tab and newline, the noncharacters U+FFFE and
// U+FFFF, and lone surrogates. None of them is valid in XML, so a single one
// in a field makes the DOCX unreadable; in a PDF or Markdown file they print
// as boxes or carry terminal escape sequences.
// eslint-disable-next-line no-control-regex -- finding control characters is the point
const CONTROL_RE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\uFFFE\uFFFF]|\p{Cs}/gu;
// Invisible format characters: bidi overrides and isolates can make a name
// read backwards ("Star\u202Egnp.exe"), zero-width ones hide text. A zero
// width joiner is kept between two emoji, where it builds one symbol.
const FORMAT_RE = /(?!\u200D)\p{Cf}/gu;
const LOOSE_ZWJ_RE = /(?<![\p{Extended_Pictographic}\p{Emoji_Modifier}]\uFE0F?)\u200D|\u200D(?!\p{Extended_Pictographic})/gu;

/**
 * The one cleaner for text that comes from outside the keyboard: imported
 * files, stored drafts, AI replies and pasted text. Line breaks become "\n";
 * `singleLine` turns them (and tabs) into spaces for names and titles.
 */
export function cleanText(v: string, singleLine = false): string {
  const s = v.normalize("NFC").replace(/\r\n?/g, "\n").replace(CONTROL_RE, "").replace(FORMAT_RE, "").replace(LOOSE_ZWJ_RE, "");
  return singleLine ? s.replace(/[\n\t]/g, " ") : s;
}

/**
 * The name part of a download, e.g. `Son-Fener`: letters with their accents
 * (so "Şehir" pasted in decomposed form stays one word), digits and dashes.
 */
export function fileBase(name: string): string {
  return name
    .normalize("NFC")
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

// Emoji have no glyph in the PDF's Noto Sans and print as empty boxes. The
// marks ©, ® and ™ are in the font, so they stay.
const EMOJI_RE = /(?![©®™])[\p{Extended_Pictographic}\p{Emoji_Modifier}]|[️⃣‍]/gu;

/** Removes emoji from every text field, for the PDF only; DOCX and Markdown keep them. */
export function withoutEmoji(gdd: GddState): GddState {
  const strip = (v: string) => v.replace(EMOJI_RE, "").replace(/[ \t]{2,}/g, " ").trim();
  return {
    ...gdd,
    gameName: strip(gdd.gameName),
    categoryOther: strip(gdd.categoryOther),
    vision: strip(gdd.vision),
    mechanics: strip(gdd.mechanics),
    story: strip(gdd.story),
    ui: strip(gdd.ui),
    goals: strip(gdd.goals),
    characters: gdd.characters.map((c) => ({ ...c, name: strip(c.name), role: strip(c.role) })),
    scenes: gdd.scenes.map((s) => ({ ...s, name: strip(s.name) })),
  };
}

/** The document as it should appear in a preview or an export: chip markup and stray characters removed. */
export function forExport(gdd: GddState): GddState {
  const line = (v: string) => cleanText(v, true);
  const body = (v: string) => cleanTags(cleanText(v));
  return {
    ...gdd,
    gameName: line(gdd.gameName),
    categoryOther: line(gdd.categoryOther),
    vision: body(gdd.vision),
    mechanics: body(gdd.mechanics),
    story: body(gdd.story),
    ui: body(gdd.ui),
    goals: body(gdd.goals),
    characters: gdd.characters.map((c) => ({ ...c, name: line(c.name), role: line(c.role) })),
    scenes: gdd.scenes.map((s) => ({ ...s, name: line(s.name) })),
  };
}
