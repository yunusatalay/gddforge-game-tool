import { useEffect, useState } from "react";
import { useLatest } from "@/hooks/use-latest";
import { ArrowDown, ArrowUp, Check, ChevronDown, ExternalLink, Eye, EyeOff, LoaderCircle, Plug, Sparkles, Trash, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Lang, dicts } from "@/lib/i18n";
import { PRESETS, PRESET_ORDER, PresetId, presetLabel } from "@/lib/ai/providers";
import { AiSettings, ProviderConfig, clearAiSettings, isSafeBaseUrl, isUsable, loadAiSettings, onAiSettingsChangeElsewhere, staysLocal, updateAiSettings, usableProviders } from "@/lib/ai/settings";
import { allowedByCsp } from "@/lib/ai/csp";
import { KeyConnectForm } from "@/components/KeyConnectForm";
import { KeySources, StepNo } from "@/components/KeySources";
import { SharedOriginNotice } from "@/components/SharedOriginNotice";
import { toast } from "@/hooks/use-toast";
import { TestResult, clearCooldown, getCooldown, listModels, testProvider } from "@/lib/ai/client";
import { onOpenAiSettings } from "@/lib/ai/events";

const copy = {
  tr: {
    title: "AI bağlantısı",
    subtitle:
      "Sihirbaz ve tüm dışa aktarmalar AI olmadan çalışır. Sohbet modu ve AI önerileri için kendi anahtarını ya da yerel bir modeli bağla. Anahtar yalnızca bu tarayıcıda saklanır ve sadece ait olduğu sağlayıcıya gönderilir.",
    order: "Sırayla denenir: biri sınıra takılırsa ya da yanıt vermezse metnin sıradaki sağlayıcıya gönderilir. Hiçbiri çalışmazsa sihirbaz yerleşik önerilerle devam eder; sohbet modu ise AI olmadan çalışmaz.",
    step1: "Bu sağlayıcılardan birinden ücretsiz bir anahtar al",
    step2: "Anahtarı yapıştır. Hangi sağlayıcıya ait olduğu kendiliğinden anlaşılır ve hemen denenir.",
    connected: "Bağlandı",
    active: "Ekli",
    noModels: "Model listesi alınamadı. Bağlantıyı dene.",
    advanced: "Gelişmiş: bağlı sağlayıcılar, sıra, model, kendi uç noktan",
    ollamaTitle: "Anahtarsız, kendi bilgisayarında: Ollama",
    addOllama: "Ollama'yı ekle",
    ollamaText: "Ollama bir AI modelini kendi bilgisayarında çalıştırır: metnin bilgisayarından çıkmaz. Güçlü bir bilgisayar ister, cevaplar daha yavaş olabilir. Ollama'yı kur, bir model indir (örn. ollama pull llama3.2), bu siteden bağlanmak için OLLAMA_ORIGINS ile başlat (README'de anlatılıyor), sonra buradan ekle. Tarayıcı bu cihazdaki uygulamalara ya da yerel ağa erişim izni sorarsa izin ver.",
    clearConfirm: "Bütün sağlayıcılar ve anahtarlar bu tarayıcıdan silinsin mi?",
    clearYes: "Evet, sil",
    cancel: "Vazgeç",
    localOnly: "Yalnızca bu bilgisayarda çalışan AI'yı kullan",
    localOnlyHint: "Açıkken metnin hiçbir bulut sağlayıcısına gitmez; yalnızca Ollama gibi localhost adresleri kullanılır. Ollama'nın buluta giden modelleri (adı \"cloud\" ile bitenler) atlanır. Yerel model kapalıysa yerleşik öneriler gösterilir.",
    autoSuggest: "Yazarken AI önerileri getir",
    autoSuggestHint: "Açıkken, yazmaya ara verdiğinde metnin öneri için sağlayıcıya gönderilir. Bu, ücretsiz kotayı daha hızlı harcar. Kapalıyken öneri yalnızca \"AI'dan öneri al\" düğmesine bastığında istenir.",
    savedNotUsed: (name: string) => `${name} anahtarı kaydedildi ama kullanılmıyor`,
    savedNotUsedHint: "\"Yalnızca bu bilgisayarda çalışan AI'yı kullan\" açık. Bu anahtarı kullanmak için onu kapat.",
    skipped: "Atlanıyor: yalnızca yerel AI açık",
    unsafeUrl: "Adres https ile başlamalı ve içinde kullanıcı adı ya da şifre olmamalı. Bu bilgisayardaki bir model için http://localhost ya da http://127.0.0.1 kullan ([::1] desteklenmez).",
    cspBlocked: "Bu site, güvenlik politikası gereği bu adrese bağlanamaz. Bu uç noktayı kullanmak için GDDForge'u kendin barındır ve adresi src/lib/ai/csp.ts dosyasına ekle.",
    add: "Sağlayıcı ekle",
    key: "API anahtarı",
    keyPh: "Anahtarı yapıştır",
    getKey: "Anahtar al",
    getOllama: "Ollama'yı indir",
    baseUrl: "Uç nokta (base URL)",
    model: "Model",
    loadModels: "Modelleri getir",
    test: "Bağlantıyı dene",
    testing: "Deneniyor…",
    ok: "Çalışıyor",
    remove: "Kaldır",
    up: "Yukarı taşı",
    down: "Aşağı taşı",
    show: "Göster",
    hide: "Gizle",
    empty: "Henüz eklenmiş bir sağlayıcı yok. Yukarıya bir anahtar yapıştırabilir ya da aşağıdan birini (örneğin yerel Ollama) ekleyebilirsin.",
    clearAll: "Tüm AI ayarlarını sil",
    cooling: "Beklemede",
    reasons: {
      rate_limited: "sınıra takıldı, kısa bir süre bekliyor",
      quota: "günlük kota doldu",
      auth: "anahtar reddedildi",
      model: "model bulunamadı",
      local_model: "model bu bilgisayarda yok (ollama pull ile indir)",
      policy: "hesabının gizlilik ayarları bu modele izin vermiyor (openrouter.ai/settings/privacy)",
      server: "sağlayıcıda hata",
      timeout: "zamanında cevap vermedi",
      refused: "istek kabul edilmedi",
      too_long: "istek bu model için fazla uzun",
      network: "ulaşılamadı (ağ, CORS ya da yerel sunucu kapalı)",
      not_configured: "eksik ayar",
      exhausted: "yanıt alınamadı",
      bad_response: "geçersiz yanıt",
      offline: "çevrimdışısın",
      aborted: "iptal edildi",
      unsafe_url: "güvensiz adres",
    } as Record<string, string>,
  },
  en: {
    title: "AI connection",
    subtitle:
      "The Wizard and every export work without AI. For Chat mode and AI suggestions, connect your own key or a local model. The key stays in this browser and is only sent to its own provider.",
    order: "Tried in order: if one hits a limit or doesn't answer, your text is sent to the next provider. If none work, the Wizard falls back to built-in suggestions; Chat mode doesn't work without AI.",
    step1: "Get a free key from one of these providers",
    step2: "Paste the key. The provider is recognized from the key and it's tested right away.",
    connected: "Connected",
    active: "Added",
    noModels: "Couldn't get the model list. Test the connection.",
    advanced: "Advanced: connected providers, order, model, your own endpoint",
    ollamaTitle: "No key, on your own computer: Ollama",
    addOllama: "Add Ollama",
    ollamaText: "Ollama runs an AI model on your own computer: your text never leaves it. It needs a capable machine and answers can be slower. Install Ollama, download a model (e.g. ollama pull llama3.2), start it with OLLAMA_ORIGINS set so this site can reach it (see the README), then add it here. If the browser asks to access other apps on this device or your local network, allow it.",
    clearConfirm: "Delete every provider and key from this browser?",
    clearYes: "Yes, delete",
    cancel: "Cancel",
    localOnly: "Only use AI running on this computer",
    localOnlyHint: "When on, your text never goes to a cloud provider; only localhost endpoints such as Ollama are used. Ollama models that run in its cloud (names ending in \"cloud\") are skipped. If the local model is off, built-in suggestions are shown.",
    autoSuggest: "Get AI suggestions while typing",
    autoSuggestHint: "When on, your text is sent to the provider for suggestions whenever you pause typing. This uses free quota faster. When off, suggestions are only requested when you press \"Ask AI for ideas\".",
    savedNotUsed: (name: string) => `${name} key saved, but not in use`,
    savedNotUsedHint: "\"Only use AI running on this computer\" is on. Turn it off to use this key.",
    skipped: "Skipped: local-only AI is on",
    unsafeUrl: "The address must start with https and must not contain a user name or password. For a model on this computer, use http://localhost or http://127.0.0.1 ([::1] isn't supported).",
    cspBlocked: "This site's security policy doesn't allow connecting to this address. To use this endpoint, host GDDForge yourself and add the address to src/lib/ai/csp.ts.",
    add: "Add provider",
    key: "API key",
    keyPh: "Paste your key",
    getKey: "Get a key",
    getOllama: "Download Ollama",
    baseUrl: "Endpoint (base URL)",
    model: "Model",
    loadModels: "Load models",
    test: "Test connection",
    testing: "Testing…",
    ok: "Working",
    remove: "Remove",
    up: "Move up",
    down: "Move down",
    show: "Show",
    hide: "Hide",
    empty: "No provider added yet. Paste a key above, or add one below (for example a local Ollama).",
    clearAll: "Delete all AI settings",
    cooling: "Cooling down",
    reasons: {
      rate_limited: "hit a rate limit, waiting briefly",
      quota: "daily quota used up",
      auth: "key rejected",
      model: "model not found",
      local_model: "model not on this computer (download it with ollama pull)",
      policy: "your account's privacy settings don't allow this model (openrouter.ai/settings/privacy)",
      server: "provider error",
      timeout: "no answer in time",
      refused: "request not accepted",
      too_long: "request too long for this model",
      network: "unreachable (network, CORS, or local server off)",
      not_configured: "incomplete settings",
      exhausted: "no response",
      bad_response: "invalid response",
      offline: "you're offline",
      aborted: "cancelled",
      unsafe_url: "unsafe address",
    } as Record<string, string>,
  },
} as const;

function newConfig(preset: PresetId, taken: Set<string>): ProviderConfig {
  let id: string = preset;
  for (let i = 2; taken.has(id); i++) id = `${preset}-${i}`;
  return {
    id,
    preset,
    enabled: true,
    apiKey: "",
    baseUrl: PRESETS[preset].baseUrl,
    model: PRESETS[preset].model,
  };
}

const ProviderCard = ({
  cfg, lang, index, total, localOnly, onChange, onTested, onMove, onRemove,
}: {
  cfg: ProviderConfig;
  lang: Lang;
  localOnly: boolean;
  index: number;
  total: number;
  onChange: (patch: Partial<ProviderConfig>) => void;
  /** A test may have ended a pause that the list at the top shows. */
  onTested: () => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}) => {
  const c = copy[lang];
  const preset = PRESETS[cfg.preset];
  const label = presetLabel(cfg.preset, lang);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const [models, setModels] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [noModels, setNoModels] = useState(false);
  const latest = useLatest(cfg);
  const cooldown = getCooldown(cfg.id);
  const editableUrl = cfg.preset === "custom" || cfg.preset === "ollama";
  const listId = `models-${cfg.id}`;

  const set = (patch: Partial<ProviderConfig>) => {
    setResult(null);
    // A fixed key, model or URL deserves a fresh try, not the old pause.
    if ("apiKey" in patch || "model" in patch || "baseUrl" in patch) clearCooldown(cfg.id);
    onChange(patch);
  };

  const runTest = async () => {
    if (testing) return;
    setTesting(true);
    setResult(null);
    const res = await testProvider(cfg);
    setTesting(false);
    onTested();
    // Edited while testing: the answer is about settings that are no longer there.
    const now = latest.current;
    if (now.apiKey === cfg.apiKey && now.model === cfg.model && now.baseUrl === cfg.baseUrl) setResult(res);
  };

  const fetchModels = async () => {
    setLoadingModels(true);
    const list = await listModels(cfg);
    setModels(list);
    setNoModels(list.length === 0);
    setLoadingModels(false);
    // With no model chosen yet, pick the first one offered so the card is usable.
    if (!latest.current.model && list.length > 0) set({ model: list[0] });
  };

  return (
    <li id={`ai-${cfg.id}`} className="rounded-md border border-border bg-card/60 p-3 space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-bold text-muted-foreground w-4 text-center">{index + 1}</span>
        <span className="font-display font-bold text-sm flex-1 min-w-0 truncate">{label}</span>
        <button type="button" aria-label={c.up} disabled={index === 0} onClick={() => onMove(-1)}
          className="p-1.5 rounded-sm focus-ring text-muted-foreground hover:text-foreground disabled:opacity-30">
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button type="button" aria-label={c.down} disabled={index === total - 1} onClick={() => onMove(1)}
          className="p-1.5 rounded-sm focus-ring text-muted-foreground hover:text-foreground disabled:opacity-30">
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <Switch checked={cfg.enabled} onCheckedChange={(v) => set({ enabled: v })} aria-label={label} />
        <button type="button" aria-label={c.remove} onClick={onRemove}
          className="p-1.5 rounded-sm focus-ring text-muted-foreground hover:text-destructive">
          <Trash className="h-3.5 w-3.5" />
        </button>
      </div>

      <p className="text-[11px] text-muted-foreground leading-relaxed">{preset.hint[lang]}</p>
      {localOnly && cfg.enabled && !staysLocal(cfg) && (
        <p className="text-[11px] text-coral">{c.skipped}</p>
      )}

      {editableUrl && (
        <label className="block space-y-1">
          <span className="text-[13px] text-muted-foreground">{c.baseUrl}</span>
          <Input
            value={cfg.baseUrl}
            placeholder="https://…/v1"
            onChange={(e) => set({ baseUrl: e.target.value })}
            className="h-8 text-xs bg-input"
            spellCheck={false}
            autoComplete="off"
          />
          {cfg.baseUrl && !isSafeBaseUrl(cfg.baseUrl) ? (
            <span className="block text-[11px] text-destructive">{c.unsafeUrl}</span>
          ) : cfg.baseUrl && import.meta.env.PROD && !allowedByCsp(cfg.baseUrl, window.location.origin) ? (
            <span className="block text-[11px] text-coral">{c.cspBlocked}</span>
          ) : null}
        </label>
      )}

      {(preset.needsKey || cfg.preset === "custom") && (
        <label className="block space-y-1">
          <span className="flex items-center justify-between text-[13px] text-muted-foreground">
            {c.key}
            {preset.keyUrl && (
              <a href={preset.keyUrl} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1 normal-case tracking-normal text-[11px] cat-accent-text hover:underline">
                {c.getKey} <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </span>
          <div className="flex gap-1.5">
            <Input
              type={showKey ? "text" : "password"}
              value={cfg.apiKey}
              placeholder={c.keyPh}
              onChange={(e) => set({ apiKey: e.target.value })}
              className="h-8 text-xs bg-input font-mono"
              spellCheck={false}
              autoComplete="off"
            />
            <button type="button" aria-label={showKey ? c.hide : c.show} onClick={() => setShowKey((v) => !v)}
              className="h-8 w-8 shrink-0 inline-flex items-center justify-center border border-border rounded-sm text-muted-foreground hover:text-foreground">
              {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
        </label>
      )}

      {cfg.preset === "ollama" && preset.keyUrl && (
        <a href={preset.keyUrl} target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-1 text-[11px] cat-accent-text hover:underline">
          {c.getOllama} <ExternalLink className="h-3 w-3" />
        </a>
      )}

      <div className="space-y-1">
        <div className="flex items-center justify-between text-[13px] text-muted-foreground">
          <label htmlFor={`${listId}-input`}>{c.model}</label>
          <button type="button" onClick={fetchModels} disabled={loadingModels || !isUsable({ ...cfg, enabled: true, model: cfg.model || "-" })}
            className="normal-case tracking-normal text-[11px] cat-accent-text hover:underline disabled:opacity-40 disabled:no-underline">
            {loadingModels ? "…" : c.loadModels}
          </button>
        </div>
        <Input
          id={`${listId}-input`}
          value={cfg.model}
          placeholder={preset.model}
          list={listId}
          onChange={(e) => set({ model: e.target.value })}
          className="h-8 text-xs bg-input font-mono"
          spellCheck={false}
          autoComplete="off"
        />
        <datalist id={listId}>
          {models.map((m) => <option key={m} value={m} />)}
        </datalist>
        {noModels && <p role="status" className="text-[11px] text-coral">{c.noModels}</p>}
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <button type="button" onClick={runTest} aria-disabled={testing || undefined} disabled={!isUsable({ ...cfg, enabled: true })}
          className="h-8 px-3 inline-flex items-center gap-1.5 rounded-sm border border-border text-[11px] font-medium hover:bg-secondary disabled:opacity-40">
          {testing ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Plug className="h-3.5 w-3.5" />}
          {testing ? c.testing : c.test}
        </button>
        {result?.ok && (
          <span className="inline-flex items-center gap-1 text-[11px] text-ok">
            <Check className="h-3.5 w-3.5" /> {c.ok}
          </span>
        )}
        {result && !result.ok && (
          <span className="inline-flex items-center gap-1 text-[11px] text-destructive">
            <X className="h-3.5 w-3.5" /> {testReason(result.message, lang)}
          </span>
        )}
        {!result && cooldown && (
          <span className="text-[11px] text-muted-foreground">
            {c.cooling}: {c.reasons[cooldown.reason] ?? cooldown.reason}
          </span>
        )}
      </div>
    </li>
  );
};

function testReason(message: string, lang: Lang): string {
  const t = dicts[lang];
  if (message === "csp_blocked") return t.aiCspBlockedReason;
  return copy[lang].reasons[message] ?? message;
}

export const AiSettingsDialog = ({ lang }: { lang: Lang }) => {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<AiSettings>(loadAiSettings);
  const c = copy[lang];

  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => onOpenAiSettings(() => {
    const next = loadAiSettings();
    setSettings(next);
    // Key-only users see the simple view; local models, custom setups and
    // connections in trouble open Advanced, where the test button is.
    setAdvancedOpen(next.localOnly === true || next.providers.some((p) => p.preset === "ollama" || p.preset === "custom" || getCooldown(p.id)));
    setConfirmClear(false);
    setOpen(true);
  }), []);

  // Follow changes from other tabs, and apply each edit here to what is stored
  // now: an old copy must not switch "local only" back or restore a deleted key.
  useEffect(() => onAiSettingsChangeElsewhere(() => setSettings(loadAiSettings())), []);
  const update = (change: (s: AiSettings) => AiSettings) => {
    setSettings(change);
    if (updateAiSettings(change)) return;
    // Show what is really in force: a switch must not claim a privacy it doesn't give.
    setSettings(loadAiSettings());
    toast({ title: dicts[lang].aiNotSaved, variant: "destructive" });
  };
  const setProvider = (id: string, patch: Partial<ProviderConfig>) =>
    update((s) => ({ ...s, providers: s.providers.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const addProvider = (preset: PresetId) => {
    const { id } = newConfig(preset, new Set(settings.providers.map((p) => p.id)));
    update((s) => ({ ...s, providers: [...s.providers, newConfig(preset, new Set(s.providers.map((p) => p.id)))] }));
    // The new card may open below what is visible.
    setTimeout(() => document.getElementById(`ai-${id}`)?.scrollIntoView({ block: "nearest" }), 50);
  };

  const providers = settings.providers;
  const usable = usableProviders(settings);

  const move = (id: string, dir: -1 | 1) =>
    update((s) => {
      const next = [...s.providers];
      const i = next.findIndex((p) => p.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= next.length) return s;
      [next[i], next[j]] = [next[j], next[i]];
      return { ...s, providers: next };
    });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="bg-card border-border max-w-[560px] p-0" closeLabel={lang === "tr" ? "Kapat" : "Close"}>
        <DialogHeader className="px-6 pt-6 pb-2 space-y-2">
          <DialogTitle className="font-display flex items-center gap-2 text-lg normal-case tracking-tight">
            <Sparkles className="h-5 w-5 cat-accent-text" />
            {c.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground normal-case tracking-normal leading-relaxed">
            {c.subtitle}
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[70vh] px-6">
          <div className="space-y-5 pb-6">
            <SharedOriginNotice lang={lang} inline />
            {usable.length > 0 && (
              <ul className="space-y-1 text-sm text-foreground/90">
                {usable.map((p) => {
                  const cd = getCooldown(p.id);
                  return (
                    <li key={p.id} className="flex items-baseline gap-2">
                      <span aria-hidden="true" className={`h-2 w-2 shrink-0 -translate-y-px rounded-full ${cd ? "bg-coral" : "bg-ok"}`} />
                      <span>{c.active}: {presetLabel(p.preset, lang)}{cd && ` (${c.reasons[cd.reason] ?? cd.reason})`}</span>
                    </li>
                  );
                })}
              </ul>
            )}

            <ol className="space-y-5">
              <li className="flex gap-3">
                <StepNo n={1} />
                <div className="flex-1 min-w-0 space-y-2">
                  <p className="text-sm text-foreground/90">{c.step1}</p>
                  <KeySources lang={lang} />
                </div>
              </li>
              <li className="flex gap-3">
                <StepNo n={2} />
                <div className="flex-1 min-w-0 space-y-2">
                  <p className="text-sm text-foreground/90">{c.step2}</p>
                  <KeyConnectForm
                    lang={lang}
                    onConnected={(cfg) => {
                      const next = loadAiSettings();
                      setSettings(next);
                      if (next.localOnly) {
                        // Saved, but not in use: stay here and show the switch that decides it.
                        setAdvancedOpen(true);
                        toast({ title: c.savedNotUsed(presetLabel(cfg.preset, lang)), description: c.savedNotUsedHint });
                        return;
                      }
                      setOpen(false);
                      toast({ title: `${c.connected}: ${presetLabel(cfg.preset, lang)}` });
                    }}
                  />
                </div>
              </li>
            </ol>

            <section className="rounded-[20px] bg-secondary/60 px-4 py-3 space-y-2">
              <h3 className="text-sm font-medium text-foreground tracking-normal font-sans">{c.ollamaTitle}</h3>
              <p className="text-[13px] text-muted-foreground leading-relaxed">{c.ollamaText}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!providers.some((p) => p.preset === "ollama")) addProvider("ollama");
                    setAdvancedOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-border text-[13px] text-foreground hover:bg-card transition-colors focus-ring"
                >
                  <Plug className="h-3.5 w-3.5" /> {c.addOllama}
                </button>
                <a
                  href={PRESETS.ollama.keyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground underline underline-offset-4 focus-ring rounded-sm"
                >
                  {c.getOllama} <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </section>

            <section className="border-t border-border pt-4 space-y-4">
              <button
                type="button"
                aria-expanded={advancedOpen}
                onClick={() => setAdvancedOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground focus-ring rounded-sm py-1 text-left"
              >
                <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${advancedOpen ? "rotate-180" : ""}`} />
                {c.advanced}
              </button>

              {advancedOpen && (
                <div className="space-y-4">
                  {providers.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{c.empty}</p>
                  ) : (
                    <>
                      <p className="text-xs text-muted-foreground leading-relaxed">{c.order}</p>
                      <label className="flex items-start gap-3 rounded-md border border-border p-3 cursor-pointer">
                        <Switch
                          checked={settings.localOnly === true}
                          onCheckedChange={(v) => update((s) => ({ ...s, localOnly: v }))}
                          className="mt-0.5"
                        />
                        <span className="space-y-1">
                          <span className="block text-sm font-medium">{c.localOnly}</span>
                          <span className="block text-xs text-muted-foreground leading-relaxed">{c.localOnlyHint}</span>
                        </span>
                      </label>
                      <label className="flex items-start gap-3 rounded-md border border-border p-3 cursor-pointer">
                        <Switch
                          checked={settings.suggestWhileTyping === true}
                          onCheckedChange={(v) => update((s) => ({ ...s, suggestWhileTyping: v }))}
                          className="mt-0.5"
                        />
                        <span className="space-y-1">
                          <span className="block text-sm font-medium">{c.autoSuggest}</span>
                          <span className="block text-xs text-muted-foreground leading-relaxed">{c.autoSuggestHint}</span>
                        </span>
                      </label>
                      <ul className="space-y-3">
                        {providers.map((p, i) => (
                          <ProviderCard
                            key={p.id}
                            cfg={p}
                            lang={lang}
                            index={i}
                            total={providers.length}
                            localOnly={settings.localOnly === true}
                            onChange={(patch) => setProvider(p.id, patch)}
                            onTested={() => setSettings((s) => ({ ...s }))}
                            onMove={(dir) => move(p.id, dir)}
                            onRemove={() => update((s) => ({ ...s, providers: s.providers.filter((x) => x.id !== p.id) }))}
                          />
                        ))}
                      </ul>
                    </>
                  )}

                  <div className="space-y-2">
                    <div className="label-quiet">{c.add}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {PRESET_ORDER.map((id) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => addProvider(id)}
                          className="h-9 px-3 rounded-sm border border-border text-sm hover:bg-secondary focus-ring"
                        >
                          + {presetLabel(id, lang)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {providers.length > 0 && (
                    confirmClear ? (
                      <div role="alert" className="rounded-md border border-destructive/40 p-3 space-y-2">
                        <p className="text-sm">{c.clearConfirm}</p>
                        <div className="flex gap-4">
                          <button
                            type="button"
                            onClick={() => { clearAiSettings(); setSettings({ providers: [], localOnly: false }); setConfirmClear(false); }}
                            className="text-sm font-medium text-destructive underline underline-offset-4 focus-ring rounded-sm"
                          >
                            {c.clearYes}
                          </button>
                          <button type="button" onClick={() => setConfirmClear(false)} className="text-sm text-muted-foreground hover:text-foreground focus-ring rounded-sm">
                            {c.cancel}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClear(true)}
                        className="text-sm text-muted-foreground hover:text-destructive underline underline-offset-4 focus-ring rounded-sm"
                      >
                        {c.clearAll}
                      </button>
                    )
                  )}
                </div>
              )}
            </section>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
