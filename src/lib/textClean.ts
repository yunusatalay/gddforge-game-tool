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
// width joiner is kept between two emoji, where it builds one symbol, and a
// non-joiner after a letter, where Persian spelling needs it.
const FORMAT_RE = /(?<![\p{L}\p{M}])\u200C|(?![\u200C\u200D])\p{Cf}/gu;
const LOOSE_ZWJ_RE = /(?<![\p{Extended_Pictographic}\p{Emoji_Modifier}]\uFE0F?)\u200D|\u200D(?!\p{Extended_Pictographic})/gu;

// Every kind of line break: Windows and old Mac ones, Word's Shift+Enter (a
// vertical tab), form feed, and the Unicode line and paragraph separators.
// eslint-disable-next-line no-control-regex -- see above
const LINE_BREAK_RE = /\r\n?|[\v\f\u0085\u2028\u2029]/g;

/**
 * The one cleaner for text that comes from outside the keyboard: imported
 * files, stored drafts, AI replies and pasted text. Line breaks become "\n";
 * `singleLine` turns them (and tabs) into spaces for names and titles.
 */
export function cleanText(v: string, singleLine = false): string {
  const s = v.normalize("NFC").replace(LINE_BREAK_RE, "\n").replace(CONTROL_RE, "").replace(FORMAT_RE, "").replace(LOOSE_ZWJ_RE, "");
  return singleLine ? s.replace(/[\n\t]/g, " ") : s;
}

/**
 * The name part of a download, e.g. `Son-Fener`: letters with their accents
 * (so "Şehir" pasted in decomposed form stays one word), digits and dashes.
 */
export function fileBase(name: string): string {
  return name
    .normalize("NFC")
    .replace(/\u200C/g, "")
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** The document with `line` applied to every one-line field and `body` to the long ones. */
export function mapText(gdd: GddState, line: (v: string) => string, body = line): GddState {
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

/** The document as it should appear in a preview or an export: chip markup and stray characters removed. */
export function forExport(gdd: GddState): GddState {
  return mapText(gdd, (v) => cleanText(v, true), (v) => cleanTags(cleanText(v)));
}
