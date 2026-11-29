import type { Mode } from "./types";

const MODE_KEY = "gddforge:mode";
// Old name of chat, still read so saved modes carry over.
const LEGACY_CHAT = "brainstorm";

export function loadMode(): Mode {
  if (typeof window === "undefined") return "picker";
  try {
    const v = window.localStorage.getItem(MODE_KEY);
    if (v === "wizard" || v === "chat") return v;
    return v === LEGACY_CHAT ? "chat" : "picker";
  } catch { return "picker"; }
}

export function saveMode(m: Mode) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(MODE_KEY, m); } catch { /* ignore */ }
}

const LAST_KEY = "gddforge:last-work-mode";

/** The last mode the user worked in, for "continue" on the picker. */
export function loadLastWorkMode(): Exclude<Mode, "picker"> {
  if (typeof window === "undefined") return "wizard";
  try {
    const v = window.localStorage.getItem(LAST_KEY);
    return v === "chat" || v === LEGACY_CHAT ? "chat" : "wizard";
  } catch { return "wizard"; }
}

export function saveLastWorkMode(m: Mode) {
  if (m === "picker" || typeof window === "undefined") return;
  try { window.localStorage.setItem(LAST_KEY, m); } catch { /* ignore */ }
}

const PREVIEW_KEY = "gddforge:preview-hidden";

/** Desktop wizard: whether the document preview is hidden. */
export function loadPreviewHidden(): boolean {
  try { return window.localStorage.getItem(PREVIEW_KEY) === "1"; } catch { return false; }
}

export function savePreviewHidden(hidden: boolean) {
  try {
    if (hidden) window.localStorage.setItem(PREVIEW_KEY, "1");
    else window.localStorage.removeItem(PREVIEW_KEY);
  } catch { /* ignore */ }
}
