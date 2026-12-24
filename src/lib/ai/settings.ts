import { PRESETS, PresetId } from "./providers";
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
export const EVENT = "gddforge:ai-settings";

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
/** Keys are plain ASCII; an invisible character picked up while copying would break the request header. */
export const cleanKey = (v: unknown) => str(v, 400).replace(/[^\x21-\x7e]/g, "");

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
    const model = str((p as ProviderConfig).model, 120);
    providers.push({
      id,
      preset,
      enabled: (p as ProviderConfig).enabled === true,
      apiKey: cleanKey((p as ProviderConfig).apiKey),
      baseUrl: str((p as ProviderConfig).baseUrl, 300) || PRESETS[preset].baseUrl,
      model: model && !PRESETS[preset].retiredModels?.includes(model) ? model : PRESETS[preset].model,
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

/** False when the browser refused to store them (full or blocked storage). */
export function saveAiSettings(s: AiSettings): boolean {
  const ls = storage();
  if (!ls) return false;
  let saved = true;
  try {
    ls.setItem(KEY, JSON.stringify(sanitize(s)));
  } catch {
    saved = false;
  }
  try {
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* non-browser */
  }
  return saved;
}

/** Applies a change to what is stored now, not to a copy read earlier, so nothing set meanwhile is lost. */
export function updateAiSettings(change: (now: AiSettings) => AiSettings): boolean {
  return saveAiSettings(change(loadAiSettings()));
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
 * True when the text stays on this computer. Ollama also passes models whose
 * name ends in "cloud" on to its own servers, through the same local address.
 */
export function staysLocal(p: Pick<ProviderConfig, "baseUrl" | "model">): boolean {
  return isLocalUrl(p.baseUrl) && !/[:-]cloud$/i.test(p.model);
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
  return s.providers.filter((p) => isUsable(p) && (!s.localOnly || staysLocal(p)));
}

export function hasAi(): boolean {
  return usableProviders().length > 0;
}

/** Subscribe to settings changes made in another tab. Returns an unsubscribe. */
export function onAiSettingsChangeElsewhere(fn: () => void): () => void {
  const handler = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) fn();
  };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}

/** Subscribe to settings changes in this tab and others. Returns an unsubscribe. */
export function onAiSettingsChange(fn: () => void): () => void {
  const off = onAiSettingsChangeElsewhere(fn);
  window.addEventListener(EVENT, fn);
  return () => {
    off();
    window.removeEventListener(EVENT, fn);
  };
}
