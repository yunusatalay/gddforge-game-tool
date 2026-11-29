import { forExport } from "./textClean";
import { genreLabel } from "./genre";
import { CATEGORIES } from "./categories";
import type { GddState } from "./gddTypes";
import { dicts, techLabel, type Lang } from "./i18n";

/** A single line of text, safe to put inside a list item or heading. */
const oneLine = (s: string) => s.replace(/\s*\n+\s*/g, " ").trim();

/** Free text keeps its paragraphs; empty fields say so instead of vanishing. */
const block = (s: string, empty: string) => {
  const text = s.replace(/\r\n?/g, "\n").trim();
  return text ? text : `_${empty}_`;
};

const list = (items: string[], empty: string) =>
  items.length ? items.map((i) => `- ${i}`).join("\n") : `_${empty}_`;

/**
 * The GDD as Markdown, with the same sections as the PDF and DOCX exports.
 * Users' own text is kept as written, so any Markdown they typed still works.
 */
export function gddToMarkdown(raw: GddState, lang: Lang, now = new Date()): string {
  const state = forExport(raw);
  const t = dicts[lang];
  const none = t.notProvided;
  const title = oneLine(state.gameName) || t.untitled;
  const category = genreLabel(state, t.categories) || none;
  const created = now.toLocaleDateString(lang === "tr" ? "tr-TR" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const characters = state.characters
    .filter((c) => c.name.trim() || c.role.trim())
    .map((c) => `**${oneLine(c.name) || "—"}** — ${oneLine(c.role) || "—"}`);
  const scenes = state.scenes.map((s) => oneLine(s.name)).filter(Boolean);
  const references = state.category ? CATEGORIES[state.category].references : [];

  const parts = [
    `# ${title}`,
    `_${t.docCover} · ${category} · ${t.docCreated}: ${created}_`,
    `## ${t.docSection.info}`,
    `- **${t.step1GameName}:** ${oneLine(state.gameName) || none}\n- **${t.step1Category}:** ${category}` +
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
    `---\n\n_${t.docFooter}_`,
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
