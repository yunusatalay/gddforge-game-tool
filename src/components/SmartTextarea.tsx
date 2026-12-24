import { useEffect, useMemo, useRef, useState } from "react";
import { LoaderCircle, RefreshCw, Sparkles } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { CategoryId } from "@/lib/categories";
import { SuggestionField, insertSuggestion, pageOf, rankSuggestions, textHas } from "@/lib/suggestions";
import { Lang, dicts, detectTextLang } from "@/lib/i18n";
import { getSuggestionsSmart } from "@/lib/aiSuggestions";
import { useHasAi, useSuggestWhileTyping } from "@/hooks/use-ai-settings";
import { useLatest } from "@/hooks/use-latest";
import { cleanTags, cleanText } from "@/lib/textClean";
import { InlineAiDraft } from "@/components/InlineAiDraft";
import { onWriteConnected, openAiSettings, openQuickConnect } from "@/lib/ai/events";
import { ToastAction } from "@/components/ui/toast";
import { toast } from "@/hooks/use-toast";
import { warnIfCut } from "@/lib/pasteLimit";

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
  /** Accessible name; the placeholder alone is not a label. */
  ariaLabel?: string;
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
  ariaLabel,
}: SmartTextareaProps) => {
  const t = dicts[language];
  const [aiOpen, setAiOpen] = useState(false);
  const [page, setPage] = useState(0);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const aiOn = useHasAi();
  const autoAi = useSuggestWhileTyping();
  // "Connect AI" from this field: when that dialog connects a key, open the
  // co-writer here. Connecting later from settings does not.
  const wantsAiRef = useRef(false);
  useEffect(() => onWriteConnected(() => {
    if (wantsAiRef.current) setAiOpen(true);
    wantsAiRef.current = false;
  }), []);
  // No AI any more: the co-writer can't answer, so put it away.
  if (!aiOn && aiOpen) setAiOpen(false);
  // Closing the co-writer returns to the button that opened it.
  const ctaRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !aiOpen) ctaRef.current?.focus({ preventScroll: true });
    wasOpen.current = aiOpen;
  }, [aiOpen]);
  /** The text the user explicitly asked AI ideas for (when not suggesting while typing). */
  const [askedFor, setAskedFor] = useState<string | null>(null);
  /** The text the last answer was for (the button is pointless until it changes), and whether asking failed. */
  const [answeredFor, setAnsweredFor] = useState<string | null>(null);
  const [askFailed, setAskFailed] = useState(false);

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

  const contextRef = useLatest(context);
  const valueRef = useLatest(value);
  // "Undo" is only safe while this field is on screen and knows its latest text.
  const undoToast = useRef<ReturnType<typeof toast> | null>(null);
  useEffect(() => () => undoToast.current?.dismiss(), []);

  // AI ideas only: without a provider nothing waits, so there is no spinner.
  // While typing (if the user turned that on) they follow the text after a
  // pause; otherwise only when the user asks. A newer text cancels the old request.
  const aiInput = autoAi ? plainText : (askedFor ?? "");
  const wanted = aiOn && aiInput.length >= MIN_LEN ? aiInput : null;
  const requestKey = wanted === null ? null : JSON.stringify([wanted, autoAi, field, category, genre, language]);
  /** The last AI answer and the request it belongs to; older ideas stay up until a newer answer lands. */
  const [reply, setReply] = useState<{ key: string; items: string[] } | null>(null);
  const loading = requestKey !== null && reply?.key !== requestKey;
  const aiItems = !aiOn || (autoAi && wanted === null) ? [] : (reply?.items ?? []);

  useEffect(() => {
    if (requestKey === null || wanted === null) return;
    let live = true;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      getSuggestionsSmart({
        input: wanted,
        field,
        category,
        genre,
        language: detectTextLang(wanted) ?? language,
        context: contextRef.current,
        asked: !autoAi,
        signal: ctrl.signal,
      })
        .then(
          (r) => (r.source === "ai" ? r.items : []),
          () => null,
        )
        .then((items) => {
          if (!live) return;
          if (items?.length || autoAi) setReply((prev) => ({ key: requestKey, items: items ?? prev?.items ?? [] }));
          if (autoAi) return;
          // Asked and answered: only another click sends the text again, not a change of language, say.
          setAskFailed(!items?.length);
          if (items?.length) setAnsweredFor(wanted);
          setAskedFor(null);
        });
    }, autoAi ? DEBOUNCE_MS : 0);
    return () => {
      live = false;
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [requestKey, wanted, autoAi, field, category, genre, language, contextRef]);

  /** "Ask AI" has something new to send. */
  const idle = !loading && answeredFor !== plainText;

  const freshAi = aiItems.filter((s) => !textHas(plainText, s, language));
  const ranked = [...freshAi, ...local.filter((s) => !freshAi.includes(s))];
  const shown = pageOf(ranked, PAGE, page);
  const usingAi = freshAi.length > 0;

  const addSuggestion = (s: string) => {
    const next = insertSuggestion(value, s, language);
    if (next.length > maxLength) { // half an idea is worse than none
      toast({ title: t.fieldFull(maxLength) });
      return;
    }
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
    const clean = cleanText(text).trim();
    if (!clean) return;
    const sep = value.length === 0 ? "" : /\n\s*$/.test(value) ? "" : "\n\n";
    const next = mode === "replace" ? clean : `${value}${sep}${clean}`;
    if (next.length > maxLength) {
      toast({ title: t.aiDraftTooLong(next.length - maxLength, clean.length <= maxLength), variant: "destructive" });
      return;
    }
    onChange(next);
    setAiOpen(false);
    if (mode === "replace" && value.trim()) {
      const undo = () => { if (valueRef.current === next) onChange(value); };
      undoToast.current = toast({ title: t.aiReplaced, action: <ToastAction altText={t.chatUndoShort} onClick={undo}>{t.chatUndoShort}</ToastAction> });
    }
  };

  return (
    <div className="space-y-3">
      <Textarea
        ref={areaRef}
        id={id}
        aria-label={ariaLabel}
        value={value}
        maxLength={maxLength}
        onPaste={(e) => warnIfCut(e, maxLength, t)}
        onChange={(e) => {
          const el = e.target;
          const clean = cleanText(el.value).slice(0, maxLength);
          if (clean !== el.value) {
            // React would put the cursor at the end after such a change; keep it where the paste ended.
            const at = cleanText(el.value.slice(0, el.selectionStart)).length;
            requestAnimationFrame(() => el.setSelectionRange(at, at));
          }
          onChange(clean);
        }}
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
            {loading && autoAi && (
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" />
                {language === "tr" ? "AI düşünüyor…" : "AI is thinking…"}
              </span>
            )}
            {aiOn && !autoAi && plainText.length >= MIN_LEN && (
              // Stays in place while loading and after the answer, so the keyboard focus isn't lost.
              <button
                type="button"
                aria-disabled={idle ? undefined : true}
                onClick={() => { if (idle) { setAskFailed(false); setAskedFor(plainText); } }}
                className="aria-disabled:opacity-60 aria-disabled:cursor-default inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 cat-accent-text hover:opacity-80 transition-opacity focus-ring"
              >
                {loading ? <LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" /> : "✦"}
                <span>
                  {loading
                    ? language === "tr" ? "AI düşünüyor…" : "AI is thinking…"
                    : language === "tr" ? "AI'dan öneri al" : "Ask AI for ideas"}
                </span>
              </button>
            )}
            <span role="status" className="sr-only">
              {loading ? (language === "tr" ? "AI düşünüyor…" : "AI is thinking…") : ""}
            </span>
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

          {askFailed && aiOn && (
            <p role="alert" className="text-xs text-destructive">
              {t.aiIdeasFailed}{" "}
              <button type="button" onClick={openAiSettings} className="text-foreground underline underline-offset-4 focus-ring rounded-sm">
                {language === "tr" ? "AI ayarları" : "AI settings"}
              </button>
            </p>
          )}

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
          ref={ctaRef}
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
            connect: t.aiConnectCta,
          }}
        />
      )}
    </div>
  );
};
