import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Send, RotateCcw, ListChecks, Download, ArrowRight, Undo2, Eye, MessageCircle } from "lucide-react";
import { exportGdd } from "@/lib/exportActions";
import { ExportMenu } from "@/components/ExportMenu";
import { Lang, dicts } from "@/lib/i18n";
import { GddState } from "@/lib/gddTypes";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import {
  ChatMsg,
  ChatModeError,
  ChatUndo,
  Section,
  sendChatTurn,
  applyUpdates,
  changedSections,
  needsReview,
  loadChat,
  onChatSavedElsewhere,
  saveChat,
} from "@/lib/chatMode";
import type { AiProblem } from "@/lib/ai/client";
import { aiErrorText, inSettings } from "@/lib/ai/errorText";
import { openAiSettings } from "@/lib/ai/events";
import { useActiveProviderLabel } from "@/hooks/use-ai-settings";
import { useLatest } from "@/hooks/use-latest";
import { warnIfCut } from "@/lib/pasteLimit";

interface Props {
  gdd: GddState;
  /** The document this conversation belongs to. */
  docId: string;
  setGdd: React.Dispatch<React.SetStateAction<GddState>>;
  lang: Lang;
  onPolishInWizard: () => void;
  onRestart: () => void;
  /** Phones: open the document preview sheet. */
  onPreview: () => void;
}

/** How many AI turns can be undone, one by one. */
const MAX_UNDO = 10;

export const ChatMode = ({
  gdd, docId, setGdd, lang, onPolishInWizard, onRestart, onPreview,
}: Props) => {
  const t = dicts[lang];
  // The conversation survives a reload or a trip to the wizard. The greeting
  // and error notes are not part of it: they are drawn from the UI language.
  const [saved] = useState(() => loadChat(docId));
  const [pdfBusy, setPdfBusy] = useState(false);
  // A turn cut short by leaving or reloading has no reply: its message goes back into the box.
  const [loaded] = useState(() => {
    const all = withoutUiNotes(saved?.messages ?? []);
    const last = all[all.length - 1];
    return last?.role === "user" ? { messages: all.slice(0, -1), input: last.content } : { messages: all, input: "" };
  });
  const [messages, setMessages] = useState<ChatMsg[]>(loaded.messages);
  const [input, setInput] = useState(loaded.input);
  const [thinking, setThinking] = useState(false);
  const [done, setDone] = useState(saved?.done ?? false);
  /** The last turn failed: what went wrong; the text is back in the input box. */
  const [error, setError] = useState<AiProblem | null>(null);
  /** The quick reply that failed; "Try again" sends it again, not the text in the box. */
  const [failedQuick, setFailedQuick] = useState<string | null>(null);
  /** Each AI turn that changed the document, newest last. The newest is saved with the chat. */
  const [undoStack, setUndoStack] = useState<ChatUndo[]>(() => (saved?.undo ? [saved.undo] : []));
  /** The turn in flight: what to put back if the user stops it. */
  const pendingRef = useRef<{ history: ChatMsg[]; text: string; quick: boolean } | null>(null);
  const gddRef = useLatest(gdd);
  const turnRef = useRef<AbortController | null>(null);

  const lastChange = undoStack[undoStack.length - 1];
  // What was just loaded, or came from another tab, is already stored: saving it
  // again would make the other tab "follow" and lose its undo steps.
  const fromElsewhere = useRef(true);
  useEffect(() => {
    if (fromElsewhere.current) { fromElsewhere.current = false; return; }
    saveChat({ messages, done, undo: lastChange }, docId);
  }, [messages, done, docId, lastChange]);
  // Two tabs on one chat: follow the other one while idle, so neither overwrites it.
  useEffect(() => onChatSavedElsewhere(() => {
    const next = loadChat(docId);
    if (!next || turnRef.current) return;
    fromElsewhere.current = true;
    setMessages(withoutUiNotes(next.messages));
    setDone(next.done);
    setUndoStack(next.undo ? [next.undo] : []);
  }), [docId]);
  // Undo only puts back what the AI changed while the document is still as it
  // left it; after edits elsewhere it would throw those edits away.
  const canUndo = !!lastChange && changedSections(lastChange.after, gdd).length === 0;

  // Leaving Chat mid-turn cancels it, so a reply that nobody will see
  // can't change the document behind the user's back.
  useEffect(() => () => turnRef.current?.abort(), []);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);


  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, thinking, error]);

  // After every turn, once the box is enabled again.
  useEffect(() => {
    if (!thinking) (inputRef.current ?? doneRef.current)?.focus();
  }, [done, thinking]);

  // Quick replies (skip, clarify, finish) leave the user's half-typed text in the box.
  const handleSend = async (raw: string, quick = false) => {
    const text = raw.trim();
    if (!text || thinking) return;
    const userMsg: ChatMsg = { role: "user", content: text };
    const history = messages;
    setMessages([...history, userMsg]);
    if (!quick) setInput("");
    setError(null);
    setFailedQuick(null);
    setThinking(true);
    const ctrl = new AbortController();
    turnRef.current = ctrl;
    pendingRef.current = { history, text, quick };
    try {
      const res = await sendChatTurn({
        messages: [...history, userMsg],
        gdd: gddRef.current,
        language: lang,
        signal: ctrl.signal,
      });
      if (ctrl.signal.aborted) return;
      if (Object.keys(res.updates).length > 0) {
        const before = gddRef.current;
        const after = applyUpdates(before, res.updates);
        const changed = changedSections(before, after);
        if (changed.length > 0) {
          const change = { before, after, changed, review: needsReview(before, changed, text) };
          setUndoStack((s) => [...s, change].slice(-MAX_UNDO));
          setGdd(after);
        }
      }
      setMessages((m) => [...m, { role: "assistant", content: res.reply || "…" }]);
      if (res.done) setDone(true);
    } catch (e) {
      if (ctrl.signal.aborted) return;
      const kind = e instanceof ChatModeError ? e.kind : "unknown";
      // The failed message comes off the chat and back into the box, so the
      // history never holds an error or two user turns in a row.
      setMessages(history);
      if (quick) setFailedQuick(text);
      else setInput(text);
      setError(kind);
      if (kind === "not_configured") openAiSettings();
    } finally {
      if (turnRef.current === ctrl) {
        turnRef.current = null;
        pendingRef.current = null;
      }
      if (!ctrl.signal.aborted) setThinking(false);
    }
  };

  /** Stops a turn that takes too long; the message goes back into the box. */
  const stopTurn = () => {
    const pending = pendingRef.current;
    turnRef.current?.abort();
    turnRef.current = null;
    pendingRef.current = null;
    setThinking(false);
    if (pending) {
      setMessages(pending.history);
      if (!pending.quick) setInput(pending.text);
    }
  };

  const undoLastChange = () => {
    if (!canUndo) return;
    setGdd(lastChange.before);
    setUndoStack((s) => s.slice(0, -1));
    toast({ title: t.chatUndone });
    inputRef.current?.focus();
  };
  const sectionName = (k: Section) =>
    k === "gameName" ? t.step1GameName : k === "category" ? t.step1Category : t.docSection[k];

  // Named in the privacy line under the input; follows changes in the AI settings.
  const provider = useActiveProviderLabel(lang);

  return (
    <div className="flex flex-col h-full">
      <h1 className="sr-only">{t.modeChatTitle}</h1>
      {/* Header: download, and (on phones) a way to see the document. Progress is in the top bar. */}
      <div className="px-4 sm:px-6 lg:px-4 pt-6 flex items-center justify-end gap-2">
        <ExportMenu
          gdd={gdd}
          lang={lang}
          label={lang === "tr" ? "İndir" : "Download"}
          formats={["pdf", "docx", "md", "json"]}
          align="right"
        />
        <button
          type="button"
          onClick={onPreview}
          className="lg:hidden inline-flex items-center gap-1.5 h-10 px-4 rounded-full border border-border text-sm text-muted-foreground hover:text-foreground transition-colors focus-ring"
        >
          <Eye className="h-3.5 w-3.5" />
          {lang === "tr" ? "Önizle" : "Preview"}
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} role="log" aria-label={t.modeChatTitle} tabIndex={0} className="flex-1 focus-ring overflow-y-auto px-4 sm:px-6 lg:px-4 py-6 space-y-3">
        <div className="flex justify-start">
          <div className="max-w-[85%] sm:max-w-120 rounded-[20px] px-4 py-3 text-[15px] leading-relaxed bg-secondary text-ink2">
            {t.chatGreeting}
          </div>
        </div>
        <AnimatePresence initial={false}>
          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] sm:max-w-120 rounded-[20px] px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap wrap-anywhere ${
                  m.role === "user"
                    ? "bg-coral-soft text-foreground"
                    : "bg-secondary text-ink2"
                }`}
              >
                {m.content}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {thinking && (
          <div className="flex justify-start">
            <div className="rounded-[20px] bg-secondary px-4 py-3 text-xs text-muted-foreground inline-flex items-center gap-2">
              <span className="inline-flex gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse" />
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse [animation-delay:120ms]" />
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse [animation-delay:240ms]" />
              </span>
              {t.chatThinking}
              <button
                type="button"
                onClick={stopTurn}
                className="ml-1 underline underline-offset-2 text-foreground hover:opacity-80 focus-ring rounded-sm"
              >
                {t.chatStop}
              </button>
            </div>
          </div>
        )}

        {error && !thinking && (
          <div role="alert" className="rounded-[20px] border border-destructive/40 bg-destructive/10 px-3.5 py-3 text-sm space-y-2">
            <p className="text-foreground/90">{aiErrorText(error, t)}</p>
            <div className="flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => (failedQuick ? handleSend(failedQuick, true) : handleSend(input))}
                disabled={!failedQuick && !input.trim()}
                className="text-sm font-medium text-foreground underline underline-offset-4 focus-ring rounded-sm disabled:opacity-40"
              >
                {lang === "tr" ? "Tekrar dene" : "Try again"}
              </button>
              {inSettings(error) && (
                <button
                  type="button"
                  onClick={openAiSettings}
                  className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4 focus-ring rounded-sm"
                >
                  {lang === "tr" ? "AI ayarları" : "AI settings"}
                </button>
              )}
            </div>
          </div>
        )}

        {done && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 rounded-[20px] border border-border bg-card/60 p-6 space-y-4"
          >
            <div className="space-y-1">
              <h2 ref={doneRef} tabIndex={-1} className="font-display text-2xl outline-hidden">{t.chatDoneTitle}</h2>
              <p className="text-sm text-muted-foreground">{t.chatDoneSubtitle}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                aria-disabled={pdfBusy || undefined}
                onClick={() => {
                  if (pdfBusy) return;
                  setPdfBusy(true);
                  exportGdd("pdf", gdd, lang)
                    .catch(() => toast({ title: t.errorMsg, variant: "destructive" }))
                    .finally(() => setPdfBusy(false));
                }}
                className="h-10 btn-cat-primary text-sm font-medium"
              >
                <Download className="h-4 w-4" />
                {t.downloadPdf}
              </Button>
              <ExportMenu gdd={gdd} lang={lang} label={lang === "tr" ? "Diğer biçimler" : "More formats"} formats={["docx", "md", "json"]} />
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
              <button
                type="button"
                onClick={() => setDone(false)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground focus-ring rounded-sm py-1"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                {lang === "tr" ? "Sohbete devam et" : "Keep chatting"}
              </button>
              <button
                onClick={onPolishInWizard}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground hover:gap-2.5 transition-all focus-ring rounded-sm py-1"
              >
                <ListChecks className="h-3.5 w-3.5" />
                {t.chatPolishInWizard}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={onRestart}
                className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors focus-ring rounded-sm py-1"
              >
                <RotateCcw className="h-3 w-3" />
                {t.chatStartOver}
              </button>
            </div>
          </motion.div>
        )}
      </div>

      {canUndo && !thinking && (
        lastChange.review ? (
          <div className="px-4 sm:px-6 lg:px-4 py-2">
            <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[20px] border border-border bg-card/60 px-4 py-2.5 text-[13px]">
              <span className="text-muted-foreground wrap-anywhere min-w-0">
                {t.chatChanged(lastChange.changed.length, lastChange.changed.map(sectionName).join(", "))}
              </span>
              <button
                type="button"
                onClick={undoLastChange}
                className="inline-flex items-center gap-1.5 font-medium text-foreground underline underline-offset-4 focus-ring rounded-sm py-1"
              >
                <Undo2 className="h-3.5 w-3.5" />
                {t.chatUndoShort}
              </button>
            </div>
          </div>
        ) : (
          <div className="px-4 sm:px-6 lg:px-4 py-2">
            <button
              type="button"
              onClick={undoLastChange}
              className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors focus-ring rounded-sm py-1"
            >
              <Undo2 className="h-3.5 w-3.5" />
              {t.chatUndo}
            </button>
          </div>
        )
      )}

      {/* Composer */}
      {!done && (
        <div className="px-4 sm:px-6 lg:px-4 pt-2 pb-6 space-y-2">
          <Textarea
            ref={inputRef}
            value={input}
            maxLength={2000}
            onPaste={(e) => warnIfCut(e, 2000, t)}
            onChange={(e) => setInput(e.target.value.slice(0, 2000))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleSend(input);
              }
            }}
            placeholder={t.chatPlaceholder}
            aria-label={t.chatPlaceholder}
            rows={2}
            disabled={thinking}
            className="bg-background/80 border-border hover:border-muted-foreground/60 rounded-[20px] px-4 py-3 text-[15px] resize-none min-h-[60px] transition-colors"
          />
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-0.5">
              <button
                type="button"
                disabled={thinking}
                onClick={() => handleSend(t.chatSkipMsg, true)}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-full focus-ring disabled:opacity-40"
              >
                {t.chatSkip}
              </button>
              <span aria-hidden="true" className="text-muted-foreground/60">·</span>
              <button
                type="button"
                disabled={thinking}
                onClick={() => handleSend(t.chatClarifyMsg, true)}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-full focus-ring disabled:opacity-40"
              >
                {t.chatClarify}
              </button>
              <span aria-hidden="true" className="text-muted-foreground/60">·</span>
              <button
                type="button"
                disabled={thinking}
                onClick={() => handleSend(t.chatFinishMsg, true)}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-full focus-ring disabled:opacity-40"
              >
                {t.chatFinish}
              </button>
            </div>
            <Button
              onClick={() => handleSend(input)}
              disabled={thinking || !input.trim()}
              className="h-11 px-6 btn-cat-primary text-[15px] font-medium"
            >
              {t.chatSend}
              <Send className="h-3.5 w-3.5" />
            </Button>
          </div>
          {provider && <p className="px-2 text-[13px] text-muted-foreground leading-relaxed">{t.chatPrivacy(provider)}</p>}
        </div>
      )}
    </div>
  );
};

/** Greetings and error notes are UI text, not conversation, so they are never kept as messages. */
const UI_NOTES = new Set(Object.values(dicts).flatMap((d) => [d.chatGreeting, d.aiErrOffline, d.aiErrLimit, d.aiErrUnreachable, d.aiErrUnknown]));
function withoutUiNotes(msgs: ChatMsg[]): ChatMsg[] {
  return msgs.filter((m) => !(m.role === "assistant" && UI_NOTES.has(m.content)));
}
