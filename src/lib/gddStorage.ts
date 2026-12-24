import { CATEGORIES, CategoryId } from "./categories";
import { GddState, MAX_CHARACTERS, MAX_SCENES, TechSpec } from "./gddTypes";
import { CATEGORY_OTHER_MAX, cleanCategoryOther } from "./genre";
import { cleanText, fileBase } from "./textClean";

/**
 * Local draft autosave. The GDD never leaves the browser: it is written to
 * localStorage and sanitised on the way back in, because storage content is
 * user-editable and may come from an older version of the app.
 */

export const DRAFT_KEY = "gddforge:draft:v1";
export const DOC_ID_KEY = "gddforge:doc-id";
const KEY = DRAFT_KEY;
const MAX_STEP = 9;

export const ENGINES: TechSpec["engine"][] = ["Unity", "Unreal", "Custom", "Other"];
export const PLATFORMS: TechSpec["platforms"] = ["PC", "Console", "Mobile", "Web"];
export const AUDIENCES: TechSpec["audience"][] = ["Hardcore", "Casual", "Mixed"];

export interface Draft {
  gdd: GddState;
  step: number;
  /** Goes up by one on every save, so a tab can tell whether another tab saved since. */
  rev: number;
}

/** What a tab last read or wrote: its document id and the draft revision. */
export interface DraftBase {
  docId: string;
  rev: number;
}

/**
 * The new revision when saved. "conflict": another tab saved, or started a new
 * document, since `base`. "storage": the browser refused (full, blocked or
 * private mode).
 */
export type SaveResult = number | "conflict" | "storage";

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

// Cut first, then clean: the cleaner also drops half a surrogate pair left at the cut.
const str = (v: unknown, max: number, singleLine = false) => (typeof v === "string" ? cleanText(v.slice(0, max), singleLine) : "");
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

const characterFilled = (c: unknown) => !!(str(obj(c).name, 80, true).trim() || str(obj(c).role, 80, true).trim());
const sceneFilled = (s: unknown) => !!str(obj(s).name, 100, true).trim();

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
      name: str(obj(c).name, 80, true),
      role: str(obj(c).role, 80, true),
    }));
  const scenes = fitRows(r.scenes, MAX_SCENES, sceneFilled)
    .rows.map((s) => ({
      id: uniqueId(obj(s).id),
      name: str(obj(s).name, 100, true),
    }));

  return {
    gameName: str(r.gameName, 80, true),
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

const revOf = (v: unknown) => {
  const n = obj(v).rev;
  return typeof n === "number" && Number.isSafeInteger(n) && n > 0 ? n : 0;
};

function readStored(ls: Storage): Record<string, unknown> {
  try {
    return obj(JSON.parse(ls.getItem(KEY) ?? "null"));
  } catch {
    return {};
  }
}

export function loadDraft(): Draft | null {
  const ls = storage();
  if (!ls) return null;
  try {
    const parsed = readStored(ls);
    if (!("gdd" in parsed)) return null;
    const gdd = sanitizeGdd(parsed.gdd);
    if (isBlank(gdd)) return null;
    const step = Number.isInteger(parsed.step) ? (parsed.step as number) : 1;
    return { gdd, step: Math.min(MAX_STEP, Math.max(1, step)), rev: revOf(parsed) };
  } catch {
    return null;
  }
}

/** The revision of the saved draft, 0 when there is none. */
export function draftRevision(): number {
  const ls = storage();
  return ls ? revOf(readStored(ls)) : 0;
}

/**
 * Saves the draft unless another tab saved a newer one, or moved on to another
 * document, since `base`. Several tabs share one draft, so a tab that writes
 * blindly would overwrite work done elsewhere. An empty document is written
 * like any other (the user cleared it); only `clearDraft` removes the draft.
 */
export function saveDraft(gdd: GddState, step: number, base: DraftBase): SaveResult {
  const ls = storage();
  if (!ls) return "storage";
  try {
    const storedDoc = ls.getItem(DOC_ID_KEY);
    const storedRev = revOf(readStored(ls));
    if ((storedDoc && storedDoc !== base.docId) || storedRev > base.rev) return "conflict";
    const rev = Math.max(storedRev, base.rev) + 1;
    ls.setItem(KEY, JSON.stringify({ v: 1, gdd, step, rev, savedAt: Date.now() }));
    return rev;
  } catch {
    return "storage";
  }
}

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
  try {
    storage()?.setItem(DOC_ID_KEY, v);
  } catch {
    // A full storage must surface as a failed save, not as "changed in another tab".
    try { storage()?.removeItem(DOC_ID_KEY); } catch { /* ignore */ }
  }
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

/**
 * True for our own file written by a newer app version. Its fields may mean
 * something this version doesn't know, so it is refused rather than guessed at.
 */
export function isNewerGddJson(text: string): boolean {
  try {
    const r = JSON.parse(text) as Record<string, unknown>;
    return !!r && typeof r === "object" && r.app === GDD_JSON_APP && newerVersion(r.version);
  } catch {
    return false;
  }
}

const newerVersion = (v: unknown) => {
  const n = typeof v === "number" || typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) && n > GDD_JSON_VERSION;
};

/** How many texts `sanitizeGdd` shortens. */
function textsOverLimit(raw: unknown): number {
  const r = obj(raw);
  const over = (v: unknown, max: number) => typeof v === "string" && v.length > max;
  const rows = [
    ...fitRows(r.characters, MAX_CHARACTERS, characterFilled).rows.flatMap((c) => [over(obj(c).name, 80), over(obj(c).role, 80)]),
    ...fitRows(r.scenes, MAX_SCENES, sceneFilled).rows.map((s) => over(obj(s).name, 100)),
  ];
  const fields = (["vision", "mechanics", "story", "ui", "goals"] as const).map((k) => over(r[k], 4000));
  return [over(r.gameName, 80), over(r.categoryOther, CATEGORY_OTHER_MAX), ...fields, ...rows].filter(Boolean).length;
}

/** Like `parseGddJson`, and also says how many characters and scenes were over the limit, and how many texts were cut. */
export function readGddJson(text: string): { gdd: GddState; trimmed: number; shortened: number } | null {
  if (typeof text !== "string" || text.length > GDD_JSON_MAX_BYTES) return null;
  try {
    const data: unknown = JSON.parse(text);
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    const r = data as Record<string, unknown>;
    if (r.app === GDD_JSON_APP && newerVersion(r.version)) return null;
    const envelope = r.app === GDD_JSON_APP && "gdd" in r;
    const inner = envelope ? r.gdd : data;
    if (!inner || typeof inner !== "object" || Array.isArray(inner)) return null;
    const gdd = sanitizeGdd(inner);
    // A bare object that carries nothing recognisable (e.g. `{}` or unrelated
    // JSON) is rejected. Our own file of an empty document is still accepted.
    return isBlank(gdd) && !envelope ? null : { gdd, trimmed: rowsOverLimit(inner), shortened: textsOverLimit(inner) };
  } catch {
    return null;
  }
}

export function gddJsonFilename(gdd: GddState): string {
  const base = fileBase(gdd.gameName);
  return `${base || "gdd"}.gddforge.json`;
}
