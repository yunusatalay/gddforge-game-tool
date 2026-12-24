import { useState, type ReactNode } from "react";
import { Link2, Link2Off, Moon, Sun } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { useActiveProviderLabel } from "@/hooks/use-ai-settings";
import { openAiSettings } from "@/lib/ai/events";
import { currentTheme, setTheme } from "@/lib/theme";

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

/** The one top bar, the same in every mode: wordmark | where you are | AI, theme and language. */
export const AppBar = ({ lang, setLang, onHome, center, centerShort, progress }: Props) => {
  const tr = lang === "tr";
  return (
    <header className="w-full relative z-10">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 h-16 px-3 min-[360px]:px-4 sm:px-6 lg:px-16 max-w-[1440px] mx-auto">
        <button
          type="button"
          onClick={onHome}
          aria-label={tr ? "GDDForge, ana menüye dön" : "GDDForge, back to main menu"}
          title={tr ? "Ana menü" : "Main menu"}
          className="justify-self-start font-display text-base min-[360px]:text-xl leading-none tracking-[-0.01em] text-foreground hover:opacity-80 transition-opacity focus-ring rounded-md"
        >
          GDDForge
        </button>

        <div className="justify-self-center text-sm text-muted-foreground tabular-nums whitespace-nowrap">
          {center && <span className="hidden sm:inline">{center}</span>}
          {(centerShort ?? center) && <span className="sm:hidden">{centerShort ?? center}</span>}
        </div>

        <div className="justify-self-end flex items-center gap-1 min-[360px]:gap-2">
          <AiPill lang={lang} />
          <ThemeToggle lang={lang} />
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

/** Always visible: a broken link + "Connect AI", or a joined green link + the provider's name. */
const AiPill = ({ lang }: { lang: Lang }) => {
  const name = useActiveProviderLabel(lang);
  const tr = lang === "tr";
  const text = name ?? (tr ? "AI bağla" : "Connect AI");
  return (
    <button
      type="button"
      onClick={openAiSettings}
      // Starts with the visible words, so voice control finds the button by them.
      aria-label={tr ? `${text}${name ? " bağlı" : ""}, AI ayarları` : `${text}${name ? " connected" : ""}, AI settings`}
      className="inline-flex items-center gap-2 h-9 px-3 sm:px-3.5 rounded-full border border-border text-sm text-ink2 hover:text-foreground hover:border-border-strong transition-colors focus-ring max-w-44"
    >
      {name
        ? <Link2 aria-hidden="true" className="h-4 w-4 shrink-0 text-ok" />
        : <Link2Off aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />}
      <span className="hidden sm:inline truncate">{text}</span>
      <span className="hidden min-[360px]:inline sm:hidden">AI</span>
    </button>
  );
};

/** Shows what a click switches to: a moon in light mode, a sun in dark mode. */
const ThemeToggle = ({ lang }: { lang: Lang }) => {
  const [theme, set] = useState(currentTheme);
  const next = theme === "light" ? "dark" : "light";
  const tr = lang === "tr";
  const label = next === "light" ? (tr ? "Açık temaya geç" : "Switch to light theme") : tr ? "Koyu temaya geç" : "Switch to dark theme";
  return (
    <button
      type="button"
      onClick={() => {
        setTheme(next);
        set(next);
      }}
      aria-label={label}
      title={label}
      className="inline-flex items-center justify-center h-9 w-9 rounded-full border border-border text-ink2 hover:text-foreground hover:border-border-strong transition-colors focus-ring"
    >
      {next === "light" ? <Sun aria-hidden="true" className="h-4 w-4" /> : <Moon aria-hidden="true" className="h-4 w-4" />}
    </button>
  );
};

const LangSwitch = ({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) => (
  <span
    role="group"
    aria-label={lang === "tr" ? "Dil" : "Language"}
    className="inline-flex items-center gap-0.5 p-0.5 rounded-full bg-muted text-sm"
  >
    {(["tr", "en"] as const).map((l) => (
      <button
        key={l}
        type="button"
        aria-pressed={lang === l}
        onClick={() => setLang(l)}
        className={`px-2 min-[360px]:px-2.5 sm:px-3 h-8 rounded-full font-medium transition-colors focus-ring ${
          lang === l ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        {l.toUpperCase()}
      </button>
    ))}
  </span>
);
