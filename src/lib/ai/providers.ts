/**
 * Provider presets for the bring-your-own-key AI layer.
 *
 * Every preset speaks the OpenAI chat-completions protocol, and every hosted
 * one was checked to answer browser CORS preflights (Gemini, OpenRouter and
 * Groq all allow any origin with `authorization, content-type`). Ollama runs
 * on the user's machine and only accepts other origins when started with
 * OLLAMA_ORIGINS set (see README).
 */

export type PresetId = "gemini" | "openrouter" | "groq" | "ollama" | "custom";

export interface ProviderPreset {
  id: PresetId;
  /** A plain string for brand names; a per-language pair when the label has words in it. */
  label: string | { tr: string; en: string };
  baseUrl: string;
  /** Default model id; the user can change it in settings. */
  model: string;
  needsKey: boolean;
  /** Where to get a key (or, for Ollama, how to install it). */
  keyUrl?: string;
  /** Default ids the provider has since shut down; saved settings move to `model`. */
  retiredModels?: readonly string[];
  /** Sent as `reasoning_effort` when set, to keep thinking cheap. */
  reasoningEffort?: string;
  /** The models that take `reasoning_effort`; all of them when not set. */
  reasoningModels?: RegExp;
  /** Extra request headers some providers ask for. */
  headers?: Record<string, string>;
  hint: { tr: string; en: string };
}

export const PRESETS: Record<PresetId, ProviderPreset> = {
  gemini: {
    id: "gemini",
    label: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-flash-latest",
    needsKey: true,
    keyUrl: "https://aistudio.google.com/apikey",
    reasoningEffort: "low",
    hint: {
      tr: "Ücretsiz katmanı var. Ücretsiz katmanda Google, gönderilen metni ürünlerini geliştirmek için kullanabilir.",
      en: "Has a free tier. On the free tier Google may use what you send to improve its products.",
    },
  },
  openrouter: {
    id: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    // OpenRouter's own router over whatever is free today, so no single
    // model's retirement breaks the default.
    model: "openrouter/free",
    retiredModels: ["meta-llama/llama-3.3-70b-instruct:free"],
    needsKey: true,
    keyUrl: "https://openrouter.ai/keys",
    headers: { "X-Title": "GDDForge" },
    hint: {
      tr: "Birçok modele tek anahtarla erişim. \"openrouter/free\" uygun bir ücretsiz modeli kendisi seçer; ücretsiz modellerin günlük sınırı düşüktür.",
      en: "One key for many models. \"openrouter/free\" picks a suitable free model for you; free models have low daily limits.",
    },
  },
  groq: {
    id: "groq",
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "openai/gpt-oss-120b",
    retiredModels: ["llama-3.3-70b-versatile"],
    reasoningEffort: "low",
    reasoningModels: /gpt-oss/,
    needsKey: true,
    keyUrl: "https://console.groq.com/keys",
    hint: {
      tr: "Çok hızlı, ücretsiz katmanı var. Dakikalık sınırlara takılabilir.",
      en: "Very fast, with a free tier. Per-minute limits can kick in.",
    },
  },
  ollama: {
    id: "ollama",
    label: { tr: "Ollama (yerel)", en: "Ollama (local)" },
    baseUrl: "http://localhost:11434/v1",
    model: "llama3.2",
    needsKey: false,
    keyUrl: "https://ollama.com/download",
    hint: {
      tr: "Model kendi bilgisayarında çalışır; metnin dışarı gitmez (adı \"cloud\" ile biten modeller hariç). Yayındaki siteden bağlanmak için Ollama'yı OLLAMA_ORIGINS ile başlat.",
      en: "Runs on your own computer; your text stays there (except with models whose name ends in \"cloud\"). To connect from the hosted site, start Ollama with OLLAMA_ORIGINS set.",
    },
  },
  custom: {
    id: "custom",
    label: { tr: "Özel (OpenAI uyumlu)", en: "Custom (OpenAI-compatible)" },
    baseUrl: "",
    model: "",
    needsKey: false,
    hint: {
      tr: "OpenAI uyumlu herhangi bir uç nokta. Tarayıcıdan gelen isteklere (CORS) izin vermesi gerekir. Yayındaki site güvenlik politikası gereği yalnızca listedeki sağlayıcılara bağlanır; özel uç nokta için uygulamayı kendin barındır (README).",
      en: "Any OpenAI-compatible endpoint. It has to allow browser requests (CORS). The hosted site's security policy only allows the listed providers; to use a custom endpoint, self-host the app (see README).",
    },
  },
};

/** The display label for a preset in the given UI language. */
export const presetLabel = (id: PresetId, lang: "tr" | "en"): string => {
  const l = PRESETS[id].label;
  return typeof l === "string" ? l : l[lang];
};

export const PRESET_ORDER: PresetId[] = ["gemini", "openrouter", "groq", "ollama", "custom"];
