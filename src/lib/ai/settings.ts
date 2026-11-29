import { PRESETS, PresetId, presetLabel } from "./providers";
import { cspAllows } from "./csp";

/**
 * User's AI connections, kept only in this browser's localStorage. Keys never
 * leave the browser except in the Authorization header sent to the provider
 * the user configured.
 */

export interface ProviderConfig {
  /** Stable id for this connection (one per preset). */
  id: string;
  preset: PresetId;
  enabled: boolean;
  apiKey: string;
  baseUrl: string;
  model: string;
}

export interface AiSettings {
  /** Tried in this order; the first healthy one answers. */
  providers: ProviderConfig[];
  /**
   * Only use connections on this computer (Ollama, a local endpoint). Failover
   * then never sends text to a cloud provider, even if the local one is down.
   */
  localOnly?: boolean;
  /**
   * Ask the AI for suggestion chips on every pause while typing. Off by
   * default: it sends the text often and spends free quota; the wizard has an
   * explicit "AI ideas" button instead.
   */
  suggestWhileTyping?: boolean;
}

const KEY = "gddforge:ai:v1";
const EVENT = "gddforge:ai-settings";

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function sanitize(raw: unknown): AiSettings {
  const list = Array.isArray((raw as AiSettings)?.providers) ? (raw as AiSettings).providers : [];
  const seen = new Set<string>();
  const providers: ProviderConfig[] = [];
  for (const p of list.slice(0, 10)) {
    if (!p || typeof p !== "object") continue;
    const preset = (p as ProviderConfig).preset;
    if (!Object.prototype.hasOwnProperty.call(PRESETS, preset)) continue;
    const id = str((p as ProviderConfig).id, 40) || preset;
    if (seen.has(id)) continue;
    seen.add(id);
    providers.push({
      id,
      preset,
      enabled: (p as ProviderConfig).enabled === true,
      apiKey: str((p as ProviderConfig).apiKey, 400),
      baseUrl: str((p as ProviderConfig).baseUrl, 300) || PRESETS[preset].baseUrl,
      model: str((p as ProviderConfig).model, 120) || PRESETS[preset].model,
    });
  }
  return {
    providers,
    localOnly: (raw as AiSettings)?.localOnly === true,
    suggestWhileTyping: (raw as AiSettings)?.suggestWhileTyping === true,
  };
}

export function loadAiSettings(): AiSettings {
  const ls = storage();
  if (!ls) return { providers: [] };
  try {
    return sanitize(JSON.parse(ls.getItem(KEY) || "null"));
  } catch {
    return { providers: [] };
  }
}

export function saveAiSettings(s: AiSettings): void {
  const ls = storage();
  if (!ls) return;
  try {
    ls.setItem(KEY, JSON.stringify(sanitize(s)));
  } catch {
    /* quota or private mode */
  }
  try {
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* non-browser */
  }
}

export function clearAiSettings(): void {
  const ls = storage();
  try {
    ls?.removeItem(KEY);
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* ignore */
  }
}

// Only names the production CSP can list. "[::1]" is left out because CSP
// can't express IPv6 literals; the settings ask for localhost instead.
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"]);

/** True when the URL points at this computer. */
export function isLocalUrl(raw: string): boolean {
  try {
    return LOCAL_HOSTS.has(new URL(raw).hostname);
  } catch {
    return false;
  }
}

/**
 * Only https, or plain http to this machine (Ollama), so a key never crosses
 * the network unencrypted. No credentials inside the URL.
 */
export function isSafeBaseUrl(raw: string): boolean {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.username || u.password) return false;
  if (u.protocol === "https:") return true;
  return u.protocol === "http:" && LOCAL_HOSTS.has(u.hostname);
}

/** A connection is usable when it is on and has what its preset needs. */
export function isUsable(p: ProviderConfig): boolean {
  if (!p.enabled || !p.baseUrl || !p.model) return false;
  if (PRESETS[p.preset].needsKey && !p.apiKey) return false;
  return isSafeBaseUrl(p.baseUrl) && cspAllows(p.baseUrl);
}

export function usableProviders(s: AiSettings = loadAiSettings()): ProviderConfig[] {
  return s.providers.filter((p) => isUsable(p) && (!s.localOnly || isLocalUrl(p.baseUrl)));
}

export function hasAi(): boolean {
  return usableProviders().length > 0;
}

/** Subscribe to settings changes in this tab and others. Returns an unsubscribe. */
export function onAiSettingsChange(fn: () => void): () => void {
  const storageHandler = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) fn();
  };
  window.addEventListener(EVENT, fn);
  window.addEventListener("storage", storageHandler);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener("storage", storageHandler);
  };
}

/** The name of the connection that answers first, or null when no AI is set up. */
export function activeProviderLabel(lang: "tr" | "en"): string | null {
  const p = loadAiSettings().providers.find(isUsable);
  return p ? presetLabel(p.preset, lang) : null;
}
