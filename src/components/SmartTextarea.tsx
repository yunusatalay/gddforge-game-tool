import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, RefreshCw, Sparkles } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { CategoryId } from "@/lib/categories";
import { SuggestionField, insertSuggestion, pageOf, rankSuggestions, textHas } from "@/lib/suggestions";
import { Lang, dicts, detectTextLang } from "@/lib/i18n";
import { getSuggestionsSmart } from "@/lib/aiSuggestions";
import { hasAi, loadAiSettings, onAiSettingsChange } from "@/lib/ai/settings";
import { cleanTags } from "@/lib/textClean";
import { InlineAiDraft } from "@/components/InlineAiDraft";
import { onWriteConnected, openQuickConnect } from "@/lib/ai/events";

const MIN_LEN = 3;
const DEBOUNCE_MS = 800;
const PAGE = 5;

interface SmartTextareaProps {
  field: SuggestionField;
  category: CategoryId | "";
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
  rows?: number;
  suggestionsLabel?: string;
  language?: Lang;
  gameName?: string;
  /** The document's other answers; makes suggestions fit what is already written. */
  context?: string;
  /** The genre for AI prompts (the user's own words for "Other"). */
  genre?: string;
  id?: string;
}

/** Whether AI is set up, and whether it may suggest while the user types. */
function useAiPrefs(): { aiOn: boolean; autoAi: boolean } {
  const read = () => {
    const aiOn = hasAi();
    return { aiOn, autoAi: aiOn && loadAiSettings().suggestWhileTyping === true };
  };
  const [prefs, setPrefs] = useState(read);
  useEffect(() => onAiSettingsChange(() => setPrefs(read())), []);
  return prefs;
}

/**
 * Textarea with suggestion chips and an inline AI draft helper. The built-in
 * list (in the UI language) answers instantly; with an AI connected, its ideas
 * are added on top after a short pause. Clicking a chip writes it into the
 * text as plain words, and chips the text already contains are hidden.
 */
export const SmartTextarea = ({
  field,
  category,
  value,
  onChange,
  placeholder,
  maxLength = 4000,
  rows = 8,
  suggestionsLabel,
  language = "en",
  gameName,
  context = "",
  genre,
  id,
}: SmartTextareaProps) => {
  const t = dicts[language];
  const [aiOpen, setAiOpen] = useState(false);
  const [page, setPage] = useState(0);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const { aiOn, autoAi } = useAiPrefs();
  // "Connect AI" from this field: when that dialog connects a key, open the
  // co-writer here. Connecting later from settings does not.
  const wantsAiRef = useRef(false);
  useEffect(() => onWriteConnected(() => {
    if (wantsAiRef.current) setAiOpen(true);
    wantsAiRef.current = false;
  }), []);
  // No AI any more: the co-writer can't answer, so put it away.
  useEffect(() => { if (!aiOn) setAiOpen(false); }, [aiOn]);
  /** The text the user explicitly asked AI ideas for (when not suggesting while typing). */
  const [askedFor, setAskedFor] = useState<string | null>(null);

  const isChatField =
    field === "vision" ||
    field === "mechanics" ||
    field === "story" ||
    field === "ui" ||
    field === "goals";

  // A draft may hold `#[idea]` markup; read it as plain words.
  const plainText = useMemo(() => cleanTags(value), [value]);

  const local = useMemo(
    () => rankSuggestions(field, category, plainText, [], { lang: language, context }),
    [field, category, plainText, language, context],
  );

  const [aiItems, setAiItems] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const reqIdRef = useRef(0);
  const contextRef = useRef(context);
  contextRef.current = context;

  // AI ideas only: without a provider nothing waits, so there is no spinner.
  // While typing (if the user turned that on) they follow the text after a
  // pause; otherwise only when the user asks. A newer text cancels the old request.
  const aiInput = autoAi ? plainText : (askedFor ?? "");
  useEffect(() => {
    if (!aiOn || aiInput.length < MIN_LEN) {
      ++reqIdRef.current; // a reply still in flight is stale
      if (!aiOn || autoAi) setAiItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      const myId = ++reqIdRef.current;
      getSuggestionsSmart({
        input: aiInput,
        field,
        category,
        genre,
        language: detectTextLang(aiInput) ?? language,
        context: contextRef.current,
        signal: ctrl.signal,
      })
        .then((r) => {
          if (myId === reqIdRef.current) setAiItems(r.source === "ai" ? r.items : []);
        })
        .finally(() => {
          if (myId === reqIdRef.current) setLoading(false);
        });
    }, autoAi ? DEBOUNCE_MS : 0);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [aiOn, autoAi, aiInput, field, category, genre, language]);

  // After unmount (step change), late replies are ignored.
  useEffect(() => () => { ++reqIdRef.current; }, []);

  const freshAi = aiItems.filter((s) => !textHas(plainText, s, language));
  const ranked = [...freshAi, ...local.filter((s) => !freshAi.includes(s))];
  const shown = pageOf(ranked, PAGE, page);
  const usingAi = freshAi.length > 0;

  const addSuggestion = (s: string) => {
    const next = insertSuggestion(value, s, language).slice(0, maxLength);
    onChange(next);
    // Keep typing where the idea went in.
    requestAnimationFrame(() => {
      const el = areaRef.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      el.setSelectionRange(next.length, next.length);
    });
  };

  const applyDraft = (text: string, mode: "append" | "replace") => {
    const clean = text.trim();
    if (!clean) return;
    if (mode === "replace") {
      onChange(clean.slice(0, maxLength));
      setAiOpen(false);
      return;
    }
    const sep = value.length === 0 ? "" : /\n\s*$/.test(value) ? "" : "\n\n";
    onChange(`${value}${sep}${clean}`.slice(0, maxLength));
    setAiOpen(false);
  };

  return (
    <div className="space-y-3">
      <Textarea
        ref={areaRef}
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, maxLength))}
        placeholder={placeholder}
        rows={rows}
        className="bg-input border-border resize-y min-h-[180px] text-sm leading-relaxed"
      />

      {(shown.length > 0 || loading) && (
        <div className="space-y-2">
          <div className="flex items-center gap-3 text-[13px] text-muted-foreground font-medium">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {usingAi
                ? language === "tr" ? "AI önerileri" : "AI suggestions"
                : suggestionsLabel || (language === "tr" ? "Öneriler" : "Suggestions")}
            </span>
            {loading && (
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                {language === "tr" ? "AI düşünüyor…" : "AI is thinking…"}
              </span>
            )}
            {aiOn && !autoAi && !loading && plainText.length >= MIN_LEN && askedFor !== plainText && (
              <button
                type="button"
                onClick={() => setAskedFor(plainText)}
                className="inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 cat-accent-text hover:opacity-80 transition-opacity focus-ring"
              >
                ✦ {language === "tr" ? "AI'dan öneri al" : "Ask AI for ideas"}
              </button>
            )}
            {ranked.length > PAGE && (
              <button
                type="button"
                onClick={() => setPage((p) => p + 1)}
                className="ml-auto inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 hover:text-foreground transition-colors focus-ring"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                {t.moreSuggestions}
              </button>
            )}
          </div>

          {shown.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {shown.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => addSuggestion(s)}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-transparent px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground hover:text-foreground focus-ring"
                >
                  <span className="text-foreground/70" aria-hidden="true">{freshAi.includes(s) ? "✦" : "+"}</span>
                  <span>{s}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* AI comes after the user's own text and the built-in ideas: optional help, not the main act. */}
      {isChatField && !aiOpen && (aiOn ? (
        <button
          type="button"
          onClick={() => setAiOpen(true)}
          aria-expanded={false}
          className="group inline-flex items-center gap-1.5 h-9 px-3 -ml-3 rounded-full cat-accent-text text-sm hover:bg-secondary transition-colors focus-ring"
        >
          <Sparkles className="h-3.5 w-3.5 transition-transform group-hover:rotate-12" aria-hidden="true" />
          {t.aiInlineCta}
        </button>
      ) : (
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t.aiConnectHint}</span>
          <button
            type="button"
            onClick={() => { wantsAiRef.current = true; openQuickConnect(); }}
            className="cat-accent-text underline underline-offset-4 hover:opacity-80 rounded-sm focus-ring"
          >
            {t.aiConnectCta}
          </button>
        </p>
      ))}

      {isChatField && (
        <InlineAiDraft
          open={aiOpen}
          onClose={() => setAiOpen(false)}
          field={field}
          category={category}
          genre={genre}
          language={language}
          gameName={gameName}
          currentValue={value}
          onApply={applyDraft}
          strings={{
            title: t.aiInlineTitle,
            hint: t.aiInlineHint,
            inputPh: t.aiInlinePh,
            send: t.aiInlineSend,
            close: t.aiInlineClose,
            insert: t.aiInlineInsert,
            replace: t.aiInlineReplace,
            copy: t.aiInlineCopy,
            copied: t.aiInlineCopied,
            thinking: t.aiInlineThinking,
            offline: t.aiInlineErrOffline,
            rate: t.aiInlineErrRate,
            credits: t.aiInlineErrCredits,
            unknown: t.aiInlineErrUnknown,
            connect: t.aiConnectCta,
          }}
        />
      )}
    </div>
  );
};
