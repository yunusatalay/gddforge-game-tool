import { forExport } from "./textClean";
import { genreLabel } from "./genre";
import { CATEGORIES } from "./categories";
import type { GddState } from "./gddTypes";
import { dicts, techLabel, type Lang } from "./i18n";
import { BRAND, SITE_URL } from "./site";

/** A single line of text, safe to put inside a list item or heading. */
const oneLine = (s: string) => s.replace(/\s*\n+\s*/g, " ").trim();

/**
 * A one-line field (title, genre, names, scenes) as literal text: these sit
 * inside headings, bold and italics, where a stray `*` or `_` would break the
 * formatting around them. A leading `#`, `>`, `+`, `-` or `1.` is escaped so a
 * list item doesn't turn into a heading, quote or nested list.
 */
const inline = (s: string) =>
  oneLine(s)
    .replace(/[\\`*_[\]<>~|]/g, "\\$&")
    .replace(/^([#>+-])/, "\\$1")
    .replace(/^(\d+)([.)])/, "$1\\$2");

const LIST_RE = /^\s*(?:[-*+]|\d+[.)])\s/;

const WEB_LINK_RE = /^https?:\/\//i;
const LINK_TARGET_RE = /\]\(\s*<?([^)\s>]*)>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g;
const LINK_OPEN_RE = /\]\(\s*<?([^)\s>]*)/g;
const LINK_DEF_RE = /^( {0,3})\[([^\]\n]+)\]:[ \t]*<?([^\s>]*)/gm;

/**
 * Free text is the user's Markdown, but it can come from a shared file or an
 * AI reply, and a .md file is opened in viewers that render raw HTML, load
 * images and follow links. So raw HTML is shown as text, images as their
 * Markdown, and only http(s) links stay links: any other target (javascript:,
 * data:, file paths) is dropped and the link text is kept.
 */
function inertMarkdown(s: string): string {
  return s
    .replace(/!\[/g, "!\\[")
    .replace(LINK_TARGET_RE, (m, url: string) => (WEB_LINK_RE.test(url) ? m : "]"))
    // A target the pattern above can't read (a space in it, say) still must
    // not form a link.
    .replace(LINK_OPEN_RE, (m, url: string) => (WEB_LINK_RE.test(url) ? m : m.replace("](", "]\\(")))
    .replace(LINK_DEF_RE, (m, indent: string, _label: string, url: string) =>
      WEB_LINK_RE.test(url) ? m : `${indent}\\${m.slice(indent.length)}`,
    )
    .replace(/</g, "&lt;");
}

/**
 * Free text keeps its paragraphs and any Markdown the user typed, with three
 * changes so it reads the same as in the PDF and DOCX: single line breaks stay
 * line breaks, "•" lines become list items, and the user's own headings move
 * below the section heading instead of competing with it. What could act on
 * the reader (HTML, images, odd links) is made inert first.
 */
const block = (s: string, empty: string) => {
  const lines = inertMarkdown(s.replace(/\r\n?/g, "\n"))
    .trim()
    .split("\n")
    .map((l) => l.trimEnd().replace(/^(\s*)•\s+/, "$1- ").replace(/^(#{1,4})(?=\s)/, "##$1"));
  if (!lines[0]) return `_${empty}_`;
  const breaks = (l: string) => !!l.trim() && !LIST_RE.test(l) && !/^#{1,6}\s/.test(l);
  return lines.map((l, i) => (breaks(l) && breaks(lines[i + 1] ?? "") ? `${l}  ` : l)).join("\n");
};

const list = (items: string[], empty: string) =>
  items.length ? items.map((i) => `- ${i}`).join("\n") : `_${empty}_`;

/**
 * The GDD as Markdown, with the same sections as the PDF and DOCX exports.
 * Any Markdown typed in the long fields still works; one-line fields print as typed.
 */
export function gddToMarkdown(raw: GddState, lang: Lang, now = new Date()): string {
  const state = forExport(raw);
  const t = dicts[lang];
  const none = t.notProvided;
  const title = inline(state.gameName) || t.untitled;
  const category = inline(genreLabel(state, t.categories)) || none;
  const created = now.toLocaleDateString(lang === "tr" ? "tr-TR" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const characters = state.characters
    .filter((c) => c.name.trim() || c.role.trim())
    .map((c) => `**${inline(c.name) || "—"}** — ${inline(c.role) || "—"}`);
  const scenes = state.scenes.map((s) => inline(s.name)).filter(Boolean);
  const references = state.category ? CATEGORIES[state.category].references : [];

  const parts = [
    `# ${title}`,
    `_${t.docCover} · ${category} · ${t.docCreated}: ${created}_`,
    `## ${t.docSection.info}`,
    `- **${t.step1GameName}:** ${inline(state.gameName) || none}\n- **${t.step1Category}:** ${category}` +
      (references.length ? `\n- **${t.similarGames}:** ${references.join(", ")}` : ""),
    `## ${t.docSection.vision}`,
    block(state.vision, none),
    `## ${t.docSection.mechanics}`,
    block(state.mechanics, none),
    `## ${t.docSection.story}`,
    block(state.story, none),
    `## ${t.docSection.characters}`,
    list(characters, none),
    `## ${t.docSection.scenes}`,
    list(scenes, none),
    `## ${t.docSection.ui}`,
    block(state.ui, none),
    `## ${t.docSection.goals}`,
    block(state.goals, none),
    `## ${t.docSection.tech}`,
    [
      `| | |`,
      `|---|---|`,
      `| ${t.engine} | ${state.tech.engine ? techLabel(t, state.tech.engine) : none} |`,
      `| ${t.platform} | ${state.tech.platforms.length ? state.tech.platforms.map((p) => techLabel(t, p)).join(", ") : none} |`,
      `| ${t.audience} | ${state.tech.audience ? techLabel(t, state.tech.audience) : none} |`,
    ].join("\n"),
    `---\n\n_${t.docFooter.replace(BRAND, `[${BRAND}](${SITE_URL})`)}_`,
  ];
  return parts.join("\n\n") + "\n";
}

export function gddMarkdownFilename(gdd: GddState): string {
  const base = gdd.gameName
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${base || "gdd"}.md`;
}
