import { useEffect, useState, type ReactNode } from "react";
import type { Lang } from "@/lib/i18n";
import { activeProviderLabel, onAiSettingsChange } from "@/lib/ai/settings";
import { openAiSettings } from "@/lib/ai/events";

interface Props {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Back to the mode picker. The draft is kept. */
  onHome: () => void;
  /** Where the user is ("1/9 Game Info"); shown in the middle on wider screens. */
  center?: ReactNode;
  /** A shorter form of `center` for phones ("1/9"). */
  centerShort?: ReactNode;
  /** 0..1: fills the thin gradient line under the bar. */
  progress?: number;
}

/** The one top bar, the same in every mode: wordmark | where you are | AI and language. */
export const AppBar = ({ lang, setLang, onHome, center, centerShort, progress }: Props) => {
  const tr = lang === "tr";
  return (
    <header className="w-full relative z-10">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-4 h-16 px-4 sm:px-6 lg:px-16 max-w-[1440px] mx-auto">
        <button
          type="button"
          onClick={onHome}
          aria-label={tr ? "GDDForge, ana menüye dön" : "GDDForge, back to main menu"}
          title={tr ? "Ana menü" : "Main menu"}
          className="justify-self-start font-display text-xl leading-none tracking-[-0.01em] text-foreground hover:opacity-80 transition-opacity focus-ring rounded-md"
        >
          GDDForge
        </button>

        <div className="justify-self-center text-sm text-muted-foreground tabular-nums whitespace-nowrap">
          {center && <span className="hidden sm:inline">{center}</span>}
          {(centerShort ?? center) && <span className="sm:hidden">{centerShort ?? center}</span>}
        </div>

        <div className="justify-self-end flex items-center gap-2">
          <AiPill lang={lang} />
          <LangSwitch lang={lang} setLang={setLang} />
        </div>
      </div>

      <div className="h-[2px] w-full bg-border/70 overflow-hidden" aria-hidden="true">
        {progress !== undefined && (
          <div
            className="progress-line h-full rounded-r-full transition-[width] duration-500 ease-smooth"
            style={{ width: `${Math.round(Math.min(1, Math.max(0, progress)) * 1000) / 10}%` }}
          />
        )}
      </div>
    </header>
  );
};

/** Always visible: coral dot + "Connect AI", or a green dot + the provider's name. */
const AiPill = ({ lang }: { lang: Lang }) => {
  const [name, setName] = useState(() => activeProviderLabel(lang));
  useEffect(() => {
    setName(activeProviderLabel(lang));
    return onAiSettingsChange(() => setName(activeProviderLabel(lang)));
  }, [lang]);
  const tr = lang === "tr";
  const text = name ?? (tr ? "AI bağla" : "Connect AI");
  return (
    <button
      type="button"
      onClick={openAiSettings}
      aria-label={tr ? `AI ayarları: ${name ? `${name} bağlı` : "bağlı değil"}` : `AI settings: ${name ? `${name} connected` : "not connected"}`}
      className="inline-flex items-center gap-2 h-9 px-3 sm:px-3.5 rounded-full border border-border text-sm text-ink2 hover:text-foreground hover:border-border-strong transition-colors focus-ring max-w-[11rem]"
    >
      <span aria-hidden="true" className={`h-2 w-2 rounded-full shrink-0 ${name ? "bg-ok" : "bg-coral"}`} />
      <span className="hidden sm:inline truncate">{text}</span>
      <span className="sm:hidden">AI</span>
    </button>
  );
};

const LangSwitch = ({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) => (
  <span
    role="radiogroup"
    aria-label={lang === "tr" ? "Dil" : "Language"}
    className="inline-flex items-center gap-0.5 p-0.5 rounded-full bg-card text-sm"
  >
    {(["tr", "en"] as const).map((l) => (
      <button
        key={l}
        type="button"
        role="radio"
        aria-checked={lang === l}
        onClick={() => setLang(l)}
        className={`px-2.5 sm:px-3 h-8 rounded-full font-medium transition-colors focus-ring ${
          lang === l ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        {l.toUpperCase()}
      </button>
    ))}
  </span>
);
