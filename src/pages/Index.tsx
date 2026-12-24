import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Lightbulb } from "lucide-react";
import { Lang, dicts, detectLang, saveLang } from "@/lib/i18n";
import { GddState, initialGdd } from "@/lib/gddTypes";
import { isBlank } from "@/lib/gddStorage";
import { clearChat } from "@/lib/chatMode";
import { clearSuggestionCache } from "@/lib/aiSuggestions";
import { toast } from "@/hooks/use-toast";
import { useLatest } from "@/hooks/use-latest";
import { useDraft } from "@/hooks/use-draft";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { AppBar } from "@/components/AppBar";
import { QuickConnectDialog } from "@/components/QuickConnectDialog";
import { GddPreview } from "@/components/GddPreview";
import { ModePicker } from "@/components/ModePicker";
import { ChatMode } from "@/components/ChatMode";
import { AiSettingsDialog } from "@/components/AiSettingsDialog";
import { hasAi, loadAiSettings } from "@/lib/ai/settings";
import { notifyWriteConnected, onOpenQuickConnect, openAiSettings } from "@/lib/ai/events";
import { chatEntry } from "@/lib/ai/quickConnect";
import { Navigation } from "@/components/wizard/Navigation";
import { StepRenderer } from "@/components/wizard/StepRenderer";
import { loadLastWorkMode, loadMode, loadPreviewHidden, saveLastWorkMode, saveMode, savePreviewHidden } from "@/components/wizard/mode";
import { validateStep } from "@/components/wizard/validation";
import { Mode, STEP_KEYS, TOTAL_STEPS } from "@/components/wizard/types";
import { SharedOriginNotice } from "@/components/SharedOriginNotice";
import { StaleDraftNotice } from "@/components/StaleDraftNotice";
import { SaveFailedNotice } from "@/components/SaveFailedNotice";
import { exportGdd } from "@/lib/exportActions";
import { sampleGdd } from "@/lib/sampleGdd";

const Index = () => {
  const [lang, setLang] = useState<Lang>(detectLang());
  // A saved Chat session needs an AI; if the AI settings are gone, start at the menu.
  const [mode, setMode] = useState<Mode>(() => {
    const m = loadMode();
    return m === "chat" && !hasAi() ? "picker" : m;
  });
  // The in-progress draft saved in this browser, autosaved as it changes.
  const draft = useDraft();
  const { gdd, setGdd, step, setStep, saved } = draft;
  // The step whose missing answers are flagged; moving to another step clears it.
  const [errorStep, setErrorStep] = useState<number | null>(null);
  const showError = errorStep === step;
  const [previewOpen, setPreviewOpen] = useState(false); // mobile only
  const [restartOpen, setRestartOpen] = useState(false);
  const [quickConnectOpen, setQuickConnectOpen] = useState(false);
  const [quickConnectFor, setQuickConnectFor] = useState<"chat" | "write">("chat");
  // A wizard field asked for AI help without a connection.
  // With "local only" on a cloud key would not be used, so that opens the settings.
  useEffect(() => onOpenQuickConnect(() => {
    if (chatEntry(loadAiSettings(), hasAi()) === "settings") return openAiSettings();
    setQuickConnectFor("write");
    setQuickConnectOpen(true);
  }), []);
  const [pendingImport, setPendingImport] = useState<GddState | null>(null);
  // The sample opens in its own read-only panel and never touches the saved draft.
  const [sampleOpen, setSampleOpen] = useState(false);
  const sample = useMemo(() => sampleGdd(lang), [lang]);
  const [previewHidden, setPreviewHidden] = useState(loadPreviewHidden);
  useEffect(() => savePreviewHidden(previewHidden), [previewHidden]);
  const t = dicts[lang];

  useEffect(() => { saveMode(mode); saveLastWorkMode(mode); }, [mode]);

  // A new step: back to the top, and the cursor in its first field. Without
  // one, or on touch screens, where that would pop the keyboard open
  // uninvited, the heading gets the focus, so screen readers read the step.
  const stepRootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLElement>(null);
  const firstStepRender = useRef(true);
  useEffect(() => {
    const pageLoad = firstStepRender.current;
    firstStepRender.current = false;
    if (mode !== "wizard") return;
    scrollRef.current?.scrollTo({ top: 0 });
    if (pageLoad) return;
    const root = stepRootRef.current;
    const field = window.matchMedia("(pointer: fine)").matches
      ? root?.querySelector<HTMLElement>("input:not([type=hidden]):not([disabled]), textarea, [role=radio][tabindex='0']")
      : null;
    (field ?? root?.querySelector<HTMLElement>("h1"))?.focus({ preventScroll: true });
  }, [step, mode]);

  // Sync <html lang="…"> with active language for screen readers / SEO
  useEffect(() => {
    document.documentElement.lang = lang;
    saveLang(lang);
  }, [lang]);

  const stepValid = useMemo(() => validateStep(step, gdd), [step, gdd]);

  // Step 1 (name and category) is required; every later step can be skipped
  // after a warning, so a game without a story, say, isn't blocked.
  // Later steps skip in one click: the button itself reads "Skip" when empty.
  const goNext = () => {
    if (step === 1 && !stepValid) {
      setErrorStep(1);
      return;
    }
    setErrorStep(null);
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  };

  // Ctrl/Cmd+Enter moves on from anywhere in the wizard.
  const goNextRef = useLatest(goNext);
  useEffect(() => {
    if (mode !== "wizard") return;
    const onKey = (e: KeyboardEvent) => {
      // Already used by a field, such as the co-writer's box sending its request.
      if (e.defaultPrevented) return;
      if (e.key !== "Enter" || !(e.ctrlKey || e.metaKey) || e.isComposing) return;
      if (document.querySelector("[role=dialog]")) return;
      e.preventDefault();
      goNextRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, goNextRef]);
  const goBack = () => {
    setErrorStep(null);
    setStep((s) => Math.max(1, s - 1));
  };
  // Any step can be opened from the dots, but only once the name and category exist.
  const jumpTo = (n: number) => {
    if (n > 1 && !validateStep(1, gdd)) {
      setStep(1);
      setErrorStep(1);
      return;
    }
    setErrorStep(null);
    setStep(n);
  };

  const performRestart = () => {
    draft.startOver({
      ...initialGdd,
      characters: [{ id: crypto.randomUUID(), name: "", role: "" }],
      scenes: [{ id: crypto.randomUUID(), name: "" }],
    });
    clearSuggestionCache();
    clearChat();
    setErrorStep(null);
    setMode("picker");
  };
  const restart = () => setRestartOpen(true);

  // The logo and "main menu" go back to the picker; the draft stays.
  const goHome = () => { setPreviewOpen(false); setMode("picker"); };

  // Chat needs an AI: ask for one up front instead of after a failed message.
  const pickChat = () => {
    const entry = chatEntry(loadAiSettings(), hasAi());
    if (entry === "go") setMode("chat");
    else if (entry === "settings") openAiSettings();
    else { setQuickConnectFor("chat"); setQuickConnectOpen(true); }
  };

  const update = <K extends keyof GddState>(key: K, value: GddState[K]) =>
    setGdd((g) => ({ ...g, [key]: value }));

  const loadImported = (imported: GddState) => {
    clearChat();
    draft.replace(imported);
    setErrorStep(null);
    setMode("wizard");
    toast({
      title: lang === "tr" ? "Belge içe aktarıldı" : "Document imported",
      description: imported.gameName || undefined,
    });
  };

  // Replacing a document that has content asks first.
  const importGdd = (imported: GddState) => {
    if (isBlank(gdd)) loadImported(imported);
    else setPendingImport(imported);
  };
  const openSample = () => setSampleOpen(true);

  const stepLabel = t[STEP_KEYS[step - 1]];
  // Sections 1..8 hold content; step 9 is the review.
  const filledCount = useMemo(
    () => STEP_KEYS.slice(0, TOTAL_STEPS - 1).filter((_, i) => validateStep(i + 1, gdd)).length,
    [gdd],
  );
  const bar =
    mode === "wizard"
      ? {
          center: <><span className="text-foreground font-medium mr-1.5">{step}/{TOTAL_STEPS}</span>{stepLabel}</>,
          centerShort: <span className="text-foreground font-medium">{step}/{TOTAL_STEPS}</span>,
          progress: step / TOTAL_STEPS,
        }
      : mode === "chat"
        ? {
            center: <><span className="text-foreground font-medium mr-1.5">{filledCount}/{TOTAL_STEPS - 1}</span>{lang === "tr" ? "bölüm dolu" : "sections filled"}</>,
            centerShort: <span className="text-foreground font-medium">{filledCount}/{TOTAL_STEPS - 1}</span>,
            progress: filledCount / (TOTAL_STEPS - 1),
          }
        : {};
  // Clicking a section in the document opens that step in the wizard.
  const jumpFromDoc = (n: number) => { setPreviewOpen(false); setMode("wizard"); jumpTo(n); };

  return (
    <div className="relative flex flex-col h-dvh w-full text-foreground overflow-clip">
      {/* Skip to main content for keyboard users */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-100 focus:px-3 focus:py-1.5 focus:bg-foreground focus:text-background focus:rounded-sm focus:text-xs focus:font-medium"
      >
        {lang === "tr" ? "İçeriğe atla" : "Skip to content"}
      </a>

      <SharedOriginNotice lang={lang} />
      {draft.stale && <StaleDraftNotice t={t} onLoadLatest={draft.loadLatest} onKeepMine={draft.keepMine} />}

      <AppBar lang={lang} setLang={setLang} onHome={goHome} {...bar} />
      {draft.saveFailed && <SaveFailedNotice t={t} onDownload={() => void exportGdd("json", gdd, lang)} />}

      <main id="main" className="relative z-10 flex-1 flex min-h-0 w-full">
        {mode === "picker" ? (
          // Full width, so the scrollbar (when one is needed) sits at the window edge.
          <section className="w-full flex flex-col overflow-y-auto">
            <div className="flex-1 px-4 sm:px-6 lg:px-16 pt-6 lg:pt-8 pb-4 max-w-6xl mx-auto w-full flex flex-col">
              <ModePicker
                lang={lang}
                onPickWizard={() => { if (isBlank(gdd)) setStep(1); setMode("wizard"); }}
                onPickChat={pickChat}
                draft={isBlank(gdd) ? null : { name: gdd.gameName.trim(), mode: loadLastWorkMode(), step }}
                onContinue={() => (loadLastWorkMode() === "chat" ? pickChat() : setMode("wizard"))}
                onNew={restart}
                onImport={importGdd}
                onSample={openSample}
              />
            </div>
          </section>
        ) : mode === "chat" ? (
          <div className="flex flex-1 min-h-0 w-full max-w-[1440px] mx-auto">
            <section className="w-full lg:w-1/2 flex flex-col overflow-hidden lg:pl-12 lg:pr-4">
              <ChatMode
                key={draft.docId}
                docId={draft.docId}
                gdd={gdd}
                onPreview={() => setPreviewOpen(true)}
                setGdd={setGdd}
                lang={lang}
                onPolishInWizard={() => { setMode("wizard"); setStep(1); }}
                onRestart={restart}
              />
            </section>
            <section className="hidden lg:flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 min-h-0 overflow-hidden">
                <GddPreview gdd={gdd} step={0} lang={lang} onJump={jumpFromDoc} />
              </div>
            </section>
          </div>
        ) : (
          <div className="flex flex-1 min-h-0 w-full max-w-[1440px] mx-auto">
            {/* Left: ink interaction column */}
            <section ref={scrollRef} className={`w-full flex flex-col overflow-y-auto ${previewHidden ? "" : "lg:w-1/2"}`}>
              <div className={`flex-1 px-4 sm:px-6 py-8 lg:py-12 w-full ${previewHidden ? "max-w-[720px] mx-auto" : "lg:pl-16 lg:pr-8"}`}>
                {/* Enter-only fade: the next step shows at once, no exit wait. */}
                <motion.div
                    key={step}
                    ref={stepRootRef}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <StepRenderer
                      step={step}
                      gdd={gdd}
                      update={update}
                      setGdd={setGdd}
                      t={t}
                      lang={lang}
                      showError={showError && step === 1}
                      restart={restart}
                    />
                    {step < TOTAL_STEPS && t.tips[step - 1] && (
                      <p className="mt-10 flex gap-2 text-[13px] text-muted-foreground leading-relaxed">
                        <Lightbulb className="h-3.5 w-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{t.tips[step - 1]}</span>
                      </p>
                    )}
                  </motion.div>
              </div>

              <Navigation
                step={step}
                total={TOTAL_STEPS}
                onBack={goBack}
                onNext={goNext}
                onPreview={() => setPreviewOpen(true)}
                previewOpen={previewOpen}
                previewHidden={previewHidden}
                onTogglePreview={() => setPreviewHidden((v) => !v)}
                stepValid={stepValid}
                error={showError && step === 1 ? (!gdd.gameName.trim() && !gdd.category ? t.startMissing : !gdd.gameName.trim() ? t.nameMissing : t.genreMissing) : undefined}
                saved={saved}
                nextLabel={step < TOTAL_STEPS ? t[STEP_KEYS[step]] : undefined}
                t={t}
                lang={lang}
              />
            </section>

            {/* Right: paper preview (desktop), can be hidden for a single writing column */}
            {!previewHidden && (
              <section className="hidden lg:flex flex-1 flex-col overflow-hidden">
                <div className="flex-1 min-h-0 overflow-hidden">
                  <GddPreview gdd={gdd} step={step} lang={lang} onJump={jumpFromDoc} />
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      <AiSettingsDialog lang={lang} />
      <QuickConnectDialog
        lang={lang}
        open={quickConnectOpen}
        onOpenChange={setQuickConnectOpen}
        purpose={quickConnectFor}
        onConnected={() => { setQuickConnectOpen(false); if (quickConnectFor === "chat") setMode("chat"); else notifyWriteConnected(); }}
        onUseWizard={() => { setMode("wizard"); setStep(1); }}
      />

      {/* Mobile preview sheet (trigger lives in Navigation) */}
      <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
        <SheetContent
          side="right"
          aria-describedby={undefined}
          closeLabel={lang === "tr" ? "Kapat" : "Close"}
          className="w-full sm:w-[480px] p-0 bg-background border-l border-border flex flex-col"
        >
          <SheetTitle className="sr-only">{t.previewTitle}</SheetTitle>
          {/* Below the close button, so it doesn't sit on the page's corner. */}
          <div className="mt-11 flex-1 min-h-0 overflow-hidden">
            <GddPreview gdd={gdd} step={mode === "wizard" ? step : 0} lang={lang} onJump={jumpFromDoc} inSheet />
          </div>
        </SheetContent>
      </Sheet>

      {/* Sample document: read only, separate from the user's draft */}
      <Sheet open={sampleOpen} onOpenChange={setSampleOpen}>
        <SheetContent
          side="right"
          aria-describedby={undefined}
          closeLabel={lang === "tr" ? "Kapat" : "Close"}
          className="w-full sm:w-[600px] sm:max-w-[90vw] p-0 bg-background border-l border-border flex flex-col"
        >
          <div className="px-6 pt-5 pb-3 pr-14 border-b border-border">
            <SheetTitle className="text-base font-medium">{lang === "tr" ? "Örnek belge" : "Sample document"}</SheetTitle>
            <p className="text-sm text-muted-foreground">
              {lang === "tr"
                ? "Bitmiş bir belge böyle görünür. Yalnızca bakmak için; senin belgene dokunmaz."
                : "This is what a finished document looks like. It's only for reading and doesn't touch your own."}
            </p>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">
            <GddPreview gdd={sample} step={0} lang={lang} readOnly inSheet />
          </div>
        </SheetContent>
      </Sheet>

      {/* Import confirmation */}
      <AlertDialog open={pendingImport !== null} onOpenChange={(o) => { if (!o) setPendingImport(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {lang === "tr" ? "Mevcut belgenin yerine yüklensin mi?" : "Replace your current document?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {lang === "tr"
                ? "İçe aktarılan belge şu anki belgenin ve sohbetinin yerini alır. İstersen önce şu anki belgeni JSON olarak kaydet."
                : "The imported document replaces your current one and its chat. You may want to save the current one as JSON first."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{lang === "tr" ? "Vazgeç" : "Cancel"}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { if (pendingImport) loadImported(pendingImport); setPendingImport(null); }}
            >
              {t.confirmReplace}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Restart confirmation */}
      <AlertDialog open={restartOpen} onOpenChange={setRestartOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {lang === "tr" ? "Baştan başlamak istediğine emin misin?" : "Start over from scratch?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {lang === "tr"
                ? "Bütün adımlarda girdiğin veriler ve sohbet geçmişin silinecek; AI ayarların kalır. Bu işlem geri alınamaz."
                : "Everything you entered and your chat history will be cleared; your AI settings stay. This can't be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{lang === "tr" ? "Vazgeç" : "Cancel"}</AlertDialogCancel>
            <AlertDialogAction
              onClick={performRestart}
              className="bg-destructive text-destructive-foreground hover:opacity-90"
            >
              {lang === "tr" ? "Evet, sıfırla" : "Yes, reset"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Index;
