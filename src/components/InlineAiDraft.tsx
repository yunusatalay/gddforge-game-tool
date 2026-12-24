import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { LoaderCircle, Sparkles, X, Plus, Replace, Copy, Check, ArrowUp } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { CategoryId } from "@/lib/categories";
import { SuggestionField } from "@/lib/suggestions";
import { Lang, detectTextLang, dicts } from "@/lib/i18n";
import type { AiProblem } from "@/lib/ai/client";
import { aiErrorText, inSettings } from "@/lib/ai/errorText";
import {
  ChatError,
  ChatMessage,
  extractDraft,
  streamCoWriter,
  stripDraftFence,
} from "@/lib/aiChat";
import { openAiSettings } from "@/lib/ai/events";

export interface InlineAiStrings {
  title: string;
  hint: string;
  inputPh: string;
  send: string;
  close: string;
  insert: string;
  replace: string;
  copy: string;
  copied: string;
  thinking: string;
  connect: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  field: SuggestionField;
  category: CategoryId | "";
  /** The genre for the AI prompt (the user's own words for "Other"). */
  genre?: string;
  language: Lang;
  gameName?: string;
  currentValue: string;
  onApply: (text: string, mode: "append" | "replace") => void;
  strings: InlineAiStrings;
}

/**
 * Lightweight inline AI assistant card. Lives directly under the textarea,
 * single-turn focused: user types one request, AI streams back a draft,
 * user inserts or replaces. No long chat history, no drawer.
 */
export const InlineAiDraft = ({
  open,
  onClose,
  field,
  category,
  genre,
  language,
  gameName,
  currentValue,
  onApply,
  strings,
}: Props) => {
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [response, setResponse] = useState<string>("");
  const [errKind, setErrKind] = useState<AiProblem | null>(null);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  // Changing step mid-draft stops the request instead of spending tokens on it.
  useEffect(() => () => abortRef.current?.abort(), []);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  // On opening, and again after each answer: the box is disabled meanwhile and loses the cursor.
  useEffect(() => {
    if (open && !streaming && (document.activeElement === document.body || !inputRef.current?.value)) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [open, streaming]);

  const ask = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;
    setStreaming(true);
    setResponse("");
    setErrKind(null);

    const msgs: ChatMessage[] = [{ role: "user", content: trimmed }];
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const effectiveLang = detectTextLang(trimmed) ?? language;

    // Only the newest request may touch the card: a cancelled one that is
    // still winding down must not refill it or clear the next one's spinner.
    const current = () => abortRef.current === ctrl && !ctrl.signal.aborted;
    let acc = "";
    try {
      await streamCoWriter(
        { messages: msgs, field, category, genre, language: effectiveLang, gameName, current: currentValue, signal: ctrl.signal },
        (chunk) => {
          if (!current()) return;
          acc += chunk;
          setResponse(acc);
        },
      );
    } catch (e) {
      if (current() && !(e instanceof DOMException && e.name === "AbortError")) {
        setErrKind(e instanceof ChatError ? e.kind : "unknown");
      }
    } finally {
      if (abortRef.current === ctrl) {
        abortRef.current = null;
        setStreaming(false);
      }
    }
  };

  const reset = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
    setResponse("");
    setErrKind(null);
    setInput("");
  };

  const close = () => {
    reset();
    onClose();
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  const draft = response ? extractDraft(response) : null;
  const prose = response ? (draft ? stripDraftFence(response) : response) : "";

  const errMsg = errKind && aiErrorText(errKind, dicts[language]);
  const showConnect = errKind !== null && inSettings(errKind);

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
        >
          <div className="rounded-md border border-border bg-card/60 p-3 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[13px] text-foreground font-medium">
                <Sparkles className="h-3 w-3" />
                {strings.title}
              </div>
              <button
                onClick={close}
                aria-label={strings.close}
                className="-m-1.5 p-1.5 rounded-sm text-muted-foreground hover:text-foreground transition-colors focus-ring"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {!response && !streaming && (
              <p className="text-xs text-muted-foreground leading-relaxed">{strings.hint}</p>
            )}

            <div className="flex items-end gap-2">
              <Textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={strings.inputPh}
                aria-label={strings.title}
                rows={2}
                disabled={streaming}
                className="bg-input border-border resize-none min-h-[40px] max-h-28 text-sm"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    ask(input);
                  }
                }}
              />
              <Button
                size="icon"
                onClick={() => ask(input)}
                disabled={streaming || !input.trim()}
                aria-label={strings.send}
                className="h-9 w-9 shrink-0 bg-foreground text-background hover:opacity-90"
              >
                {streaming ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <ArrowUp className="h-3.5 w-3.5" />}
              </Button>
            </div>

            <p role="status" className="sr-only">
              {streaming ? strings.thinking : draft ? (language === "tr" ? "Taslak hazır" : "Draft ready") : response ? prose : ""}
            </p>
            {streaming && !response && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <LoaderCircle className="h-3 w-3 animate-spin" />
                {strings.thinking}
              </div>
            )}

            {prose && (
              <div className="text-xs leading-relaxed text-muted-foreground whitespace-pre-wrap border-l border-border pl-3">
                {prose}
              </div>
            )}

            {draft && (
              <div className="rounded-sm border accent-border bg-secondary/40 p-3 space-y-2">
                <div className="text-[13px] text-foreground font-medium">
                  ✦ {language === "tr" ? "Taslak" : "Draft"}
                </div>
                <div className="text-sm whitespace-pre-wrap text-foreground leading-relaxed">
                  {draft}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <Button
                    size="sm"
                    onClick={() => onApply(draft, "append")}
                    className="h-7 px-2.5 text-xs bg-foreground text-background hover:opacity-90"
                  >
                    <Plus className="h-3 w-3" />
                    {strings.insert}
                  </Button>
                  {currentValue.trim().length > 0 && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onApply(draft, "replace")}
                      className="h-7 px-2.5 text-xs border-border"
                    >
                      <Replace className="h-3 w-3" />
                      {strings.replace}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copy(draft)}
                    className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copied ? strings.copied : strings.copy}
                  </Button>
                </div>
              </div>
            )}

            {errMsg && (
              <div className="rounded-sm border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive flex items-center justify-between gap-3">
                <span role="alert">{errMsg}</span>
                {showConnect && (
                  <button
                    type="button"
                    onClick={openAiSettings}
                    className="shrink-0 underline underline-offset-2 font-medium text-foreground hover:opacity-80"
                  >
                    {errKind === "not_configured" ? strings.connect : language === "tr" ? "AI ayarları" : "AI settings"}
                  </button>
                )}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
