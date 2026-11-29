import { ExternalLink } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { PRESETS, presetLabel } from "@/lib/ai/providers";

/** The three cloud providers a key can come from, easiest first. */
const SOURCES = [
  { id: "gemini", note: { tr: "Önerilen. Ücretsiz, Google hesabıyla bir dakikada.", en: "Recommended. Free, takes a minute with a Google account." } },
  { id: "groq", note: { tr: "Ücretsiz ve çok hızlı.", en: "Free and very fast." } },
  { id: "openrouter", note: { tr: "Birçok model tek anahtarla; bazıları ücretsiz.", en: "Many models with one key; some are free." } },
] as const;

const copy = {
  tr: { get: "Anahtar al", help: "Sayfada oturum aç, yeni bir API anahtarı oluştur ve kopyala." },
  en: { get: "Get a key", help: "Sign in on the page, create a new API key and copy it." },
} as const;

/** Where to get a key: one row per provider, each opening its own key page. */
export const KeySources = ({ lang }: { lang: Lang }) => {
  const c = copy[lang];
  return (
    <div className="space-y-2">
      <ul className="divide-y divide-border rounded-md border border-border">
        {SOURCES.map((s) => (
          <li key={s.id} className="flex items-center gap-3 px-3 py-2.5">
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-foreground">{presetLabel(s.id, lang)}</div>
              <div className="text-xs text-muted-foreground leading-relaxed">{s.note[lang]}</div>
            </div>
            <a
              href={PRESETS[s.id].keyUrl}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-border text-[13px] text-foreground hover:bg-secondary transition-colors focus-ring"
            >
              {c.get} <ExternalLink className="h-3 w-3" />
            </a>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground leading-relaxed">{c.help}</p>
    </div>
  );
};

/** A small numbered circle for "1. get a key, 2. paste it". */
export const StepNo = ({ n }: { n: number }) => (
  <span
    aria-hidden="true"
    className="shrink-0 h-6 w-6 rounded-full border border-border text-xs text-muted-foreground flex items-center justify-center tabular-nums mt-px"
  >
    {n}
  </span>
);
