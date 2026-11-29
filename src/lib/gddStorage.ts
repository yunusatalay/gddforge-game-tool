import { CATEGORIES, CategoryId } from "./categories";
import { GddState, MAX_CHARACTERS, MAX_SCENES, TechSpec } from "./gddTypes";
import { cleanCategoryOther } from "./genre";

/**
 * Local draft autosave. The GDD never leaves the browser: it is written to
 * localStorage and sanitised on the way back in, because storage content is
 * user-editable and may come from an older version of the app.
 */

const KEY = "gddforge:draft:v1";
const MAX_STEP = 9;

const ENGINES: TechSpec["engine"][] = ["Unity", "Unreal", "Custom", "Other"];
const PLATFORMS: TechSpec["platforms"] = ["PC", "Console", "Mobile", "Web"];
const AUDIENCES: TechSpec["audience"][] = ["Hardcore", "Casual", "Mixed"];

export interface Draft {
  gdd: GddState;
  step: number;
}

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const id = (v: unknown) =>
  typeof v === "string" && v.length > 0 && v.length <= 64 ? v : crypto.randomUUID();
const list = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" ? (v as Record<string, unknown>) : {};

export function blankGdd(): GddState {
  return {
    gameName: "",
    category: "",
    categoryOther: "",
    vision: "",
    mechanics: "",
    story: "",
    characters: [{ id: crypto.randomUUID(), name: "", role: "" }],
    scenes: [{ id: crypto.randomUUID(), name: "" }],
    ui: "",
    goals: "",
    tech: { engine: "", platforms: [], audience: "" },
  };
}

const characterFilled = (c: unknown) => !!(str(obj(c).name, 80).trim() || str(obj(c).role, 80).trim());
const sceneFilled = (s: unknown) => !!str(obj(s).name, 100).trim();

/**
 * The rows to keep, at most `max` (the wizard's limit). A list within the
 * limit is kept as it is, empty rows included, so drafts round-trip; a longer
 * one (only from an edited file) loses its empty rows first, then the tail.
 */
function fitRows(v: unknown, max: number, filled: (row: unknown) => boolean): { rows: unknown[]; dropped: number } {
  const all = list(v, 500);
  if (all.length <= max) return { rows: all, dropped: 0 };
  const kept = all.filter(filled);
  return { rows: kept.slice(0, max), dropped: Math.max(0, kept.length - max) };
}

/** How many filled characters and scenes `sanitizeGdd` leaves out to stay within the limits. */
export function rowsOverLimit(raw: unknown): number {
  const r = obj(raw);
  return fitRows(r.characters, MAX_CHARACTERS, characterFilled).dropped + fitRows(r.scenes, MAX_SCENES, sceneFilled).dropped;
}

export function sanitizeGdd(raw: unknown): GddState {
  const r = obj(raw);
  const base = blankGdd();
  const tech = obj(r.tech);

  // Ids become React keys and edit/delete targets, so repeats from a shared
  // file are replaced instead of trusted.
  const seen = new Set<string>();
  const uniqueId = (v: unknown) => {
    let next = id(v);
    if (seen.has(next)) next = crypto.randomUUID();
    seen.add(next);
    return next;
  };

  // Capped like in the wizard; see fitRows.
  const characters = fitRows(r.characters, MAX_CHARACTERS, characterFilled)
    .rows.map((c) => ({
      id: uniqueId(obj(c).id),
      name: str(obj(c).name, 80),
      role: str(obj(c).role, 80),
    }));
  const scenes = fitRows(r.scenes, MAX_SCENES, sceneFilled)
    .rows.map((s) => ({
      id: uniqueId(obj(s).id),
      name: str(obj(s).name, 100),
    }));

  return {
    gameName: str(r.gameName, 80),
    category:
      typeof r.category === "string" && Object.prototype.hasOwnProperty.call(CATEGORIES, r.category)
        ? (r.category as CategoryId)
        : "",
    categoryOther: cleanCategoryOther(r.categoryOther),
    vision: str(r.vision, 4000),
    mechanics: str(r.mechanics, 4000),
    story: str(r.story, 4000),
    characters: characters.length ? characters : base.characters,
    scenes: scenes.length ? scenes : base.scenes,
    ui: str(r.ui, 4000),
    goals: str(r.goals, 4000),
    tech: {
      engine: ENGINES.find((e) => e === tech.engine) ?? "",
      platforms: PLATFORMS.filter((p) => list(tech.platforms, 10).includes(p)),
      audience: AUDIENCES.find((a) => a === tech.audience) ?? "",
    },
  };
}

export function isBlank(g: GddState): boolean {
  return (
    !g.gameName.trim() &&
    !g.category &&
    !g.categoryOther.trim() &&
    !g.vision.trim() &&
    !g.mechanics.trim() &&
    !g.story.trim() &&
    !g.ui.trim() &&
    !g.goals.trim() &&
    g.characters.every((c) => !c.name.trim() && !c.role.trim()) &&
    g.scenes.every((s) => !s.name.trim()) &&
    !g.tech.engine &&
    !g.tech.audience &&
    g.tech.platforms.length === 0
  );
}

export function loadDraft(): Draft | null {
  const ls = storage();
  if (!ls) return null;
  try {
    const raw = ls.getItem(KEY);
    if (!raw) return null;
    const parsed = obj(JSON.parse(raw));
    const gdd = sanitizeGdd(parsed.gdd);
    if (isBlank(gdd)) return null;
    const step = Number.isInteger(parsed.step) ? (parsed.step as number) : 1;
    return { gdd, step: Math.min(MAX_STEP, Math.max(1, step)) };
  } catch {
    return null;
  }
}

/**
 * Saves the draft, or removes it when nothing has been written yet.
 * Returns false when the browser refused (storage full, blocked or private mode).
 */
export function saveDraft(gdd: GddState, step: number): boolean {
  const ls = storage();
  if (!ls) return false;
  try {
    if (isBlank(gdd)) ls.removeItem(KEY);
    else ls.setItem(KEY, JSON.stringify({ v: 1, gdd, step, savedAt: Date.now() }));
    return true;
  } catch {
    return false;
  }
}

const DOC_ID_KEY = "gddforge:doc-id";

/**
 * An id for the document being worked on. Things saved alongside it (the
 * Chat mode) carry it, so they are dropped if the document changes.
 */
export function currentDocId(): string {
  const ls = storage();
  try {
    const v = ls?.getItem(DOC_ID_KEY);
    if (v) return v;
  } catch { /* fall through */ }
  return newDocId();
}

/** Starts a new document id (after "start over" or an import). */
export function newDocId(): string {
  const v = crypto.randomUUID();
  try { storage()?.setItem(DOC_ID_KEY, v); } catch { /* ignore */ }
  return v;
}

export function clearDraft(): void {
  try {
    storage()?.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

// JSON export / import (backup and device transfer)

export const GDD_JSON_APP = "gddforge";
export const GDD_JSON_VERSION = 1;
export const GDD_JSON_MAX_BYTES = 1024 * 1024;

export function exportGddJson(gdd: GddState): string {
  return JSON.stringify(
    {
      app: GDD_JSON_APP,
      version: GDD_JSON_VERSION,
      exportedAt: new Date().toISOString(),
      // An own genre only counts while "Other" is the genre.
      gdd: gdd.category === "other" ? gdd : { ...gdd, categoryOther: "" },
    },
    null,
    2,
  );
}

/**
 * Parses an exported file (envelope or bare GddState). Everything goes through
 * `sanitizeGdd`; returns null for invalid JSON, wrong shape or oversized input.
 */
export function parseGddJson(text: string): GddState | null {
  return readGddJson(text)?.gdd ?? null;
}

/** Like `parseGddJson`, and also says how many characters and scenes were over the limit. */
export function readGddJson(text: string): { gdd: GddState; trimmed: number } | null {
  if (typeof text !== "string" || text.length > GDD_JSON_MAX_BYTES) return null;
  try {
    const data: unknown = JSON.parse(text);
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    const r = data as Record<string, unknown>;
    const inner = r.app === GDD_JSON_APP && "gdd" in r ? r.gdd : data;
    if (!inner || typeof inner !== "object" || Array.isArray(inner)) return null;
    const gdd = sanitizeGdd(inner);
    // Reject objects that carry nothing recognisable (e.g. `{}` or unrelated JSON).
    return isBlank(gdd) ? null : { gdd, trimmed: rowsOverLimit(inner) };
  } catch {
    return null;
  }
}

export function gddJsonFilename(gdd: GddState): string {
  const base = gdd.gameName
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${base || "gdd"}.gddforge.json`;
}
