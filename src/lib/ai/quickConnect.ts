import { PRESETS, PresetId } from "./providers";
import { cleanKey, type AiSettings, type ProviderConfig } from "./settings";

/** Hosted providers whose keys can be recognised by their prefix. */
export type KeyPreset = Extract<PresetId, "gemini" | "groq" | "openrouter">;

/**
 * Which provider a pasted key belongs to: Google keys start with "AQ." (or
 * "AIza" when made before June 2026), Groq keys with "gsk_", OpenRouter keys
 * with "sk-or-". Unknown keys get null.
 */
export function detectPreset(raw: string): KeyPreset | null {
  const k = cleanKey(raw);
  if (k.startsWith("AQ.") || k.startsWith("AIza")) return "gemini";
  if (k.startsWith("gsk_")) return "groq";
  if (k.startsWith("sk-or-")) return "openrouter";
  return null;
}

/** The connection built from a pasted key; an earlier entry for that provider keeps its id and model. */
export function keyConfig(preset: KeyPreset, apiKey: string, settings: AiSettings): ProviderConfig {
  const existing = settings.providers.find((p) => p.preset === preset);
  return {
    id: existing?.id ?? preset,
    preset,
    enabled: true,
    apiKey: cleanKey(apiKey),
    baseUrl: existing?.baseUrl || PRESETS[preset].baseUrl,
    model: existing?.model || PRESETS[preset].model,
  };
}

export const geminiConfig = (apiKey: string, settings: AiSettings) => keyConfig("gemini", apiKey, settings);

/**
 * Settings with that connection saved: it replaces the earlier entry with the
 * same id (keeping its place) or goes first, so it is the one tried first.
 */
export function withProvider(settings: AiSettings, cfg: ProviderConfig): AiSettings {
  const i = settings.providers.findIndex((p) => p.id === cfg.id);
  const providers =
    i >= 0
      ? settings.providers.map((p, j) => (j === i ? cfg : p))
      : [cfg, ...settings.providers];
  return { ...settings, providers };
}

export const withGemini = withProvider;

/** Something key-shaped: long enough and without spaces. The real check is the test request. */
export function looksLikeKey(raw: string): boolean {
  const k = raw.trim();
  return k.length >= 20 && !/\s/.test(k);
}

export type ChatEntry = "go" | "quick-connect" | "settings";

/**
 * What picking Chat does: go straight in when some AI is usable; with
 * "local only" on, a cloud key wouldn't be used, so open the full settings;
 * otherwise offer the quick key setup.
 */
export function chatEntry(settings: AiSettings, usable: boolean): ChatEntry {
  if (usable) return "go";
  if (settings.localOnly) return "settings";
  return "quick-connect";
}
