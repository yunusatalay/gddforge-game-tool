import { useEffect, useRef, useState } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Lang } from "@/lib/i18n";
import { presetLabel } from "@/lib/ai/providers";
import { ProviderConfig, loadAiSettings, updateAiSettings } from "@/lib/ai/settings";
import { testProvider } from "@/lib/ai/client";
import { detectPreset, keyConfig, looksLikeKey, withProvider } from "@/lib/ai/quickConnect";

const copy = {
  tr: {
    label: "Anahtarı buraya yapıştır",
    ph: "AQ.…, gsk_… ya da sk-or-…",
    connect: "Bağla",
    testing: "Deneniyor…",
    detected: (name: string) => `${name} anahtarı`,
    unknown: "Bu anahtarın hangi sağlayıcıya ait olduğunu anlayamadım. Gelişmiş ayarlardan sağlayıcıyı seçip ekle.",
    errors: {
      auth: "Anahtar kabul edilmedi. Tamamını kopyaladığından emin ol.",
      model: "Sağlayıcı varsayılan modeli artık sunmuyor. Gelişmiş ayarlardan sağlayıcıyı ekleyip başka bir model seç.",
      quota: "Bu anahtarın kotası dolmuş. Biraz sonra tekrar dene.",
      rate_limited: "Çok sık istek gönderildi. Birkaç saniye sonra tekrar dene.",
      policy: "Hesabının gizlilik ayarları ücretsiz modellere izin vermiyor. openrouter.ai/settings/privacy sayfasından ücretsiz modelleri aç.",
      server: "Sağlayıcıda geçici bir sorun var. Birazdan tekrar dene.",
      timeout: "Sağlayıcı zamanında cevap vermedi. Tekrar dene.",
      offline: "İnternet bağlantın yok gibi görünüyor.",
      network: "Sağlayıcıya ulaşılamadı. Bağlantını kontrol et.",
    } as Record<string, string>,
    errorOther: "Bağlantı kurulamadı. Birazdan tekrar dene.",
    notSaved: "Anahtar çalışıyor ama tarayıcı kaydetmedi: depolama dolu ya da engelli.",
  },
  en: {
    label: "Paste your key here",
    ph: "AQ.…, gsk_… or sk-or-…",
    connect: "Connect",
    testing: "Testing…",
    detected: (name: string) => `${name} key`,
    unknown: "I couldn't tell which provider this key is for. Pick the provider under Advanced and add it there.",
    errors: {
      auth: "The key was rejected. Make sure you copied all of it.",
      model: "The provider no longer offers the default model. Add the provider under Advanced and pick another model.",
      quota: "This key's quota is used up. Try again later.",
      rate_limited: "Too many requests. Try again in a few seconds.",
      policy: "Your account's privacy settings don't allow free models. Turn them on at openrouter.ai/settings/privacy.",
      server: "The provider has a temporary problem. Try again shortly.",
      timeout: "The provider didn't answer in time. Try again.",
      offline: "You seem to be offline.",
      network: "Couldn't reach the provider. Check your connection.",
    } as Record<string, string>,
    errorOther: "Couldn't connect. Try again shortly.",
    notSaved: "The key works, but the browser didn't save it: storage is full or blocked.",
  },
} as const;

interface Props {
  lang: Lang;
  /** Button text; defaults to "Connect". */
  cta?: string;
  /** Called after the key answered a test request and was saved. */
  onConnected: (cfg: ProviderConfig) => void;
}

/**
 * One paste field: the provider is recognised from the key, the key is
 * tested (right away on paste), and saved only if it works.
 */
export const KeyConnectForm = ({ lang, cta, onConnected }: Props) => {
  const c = copy[lang];
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const preset = detectPreset(key);
  // Closing the dialog during the test means "never mind": nothing is saved or opened later.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const connect = async (raw = key) => {
    if (busy || !looksLikeKey(raw)) return;
    const p = detectPreset(raw);
    if (!p) { setError(c.unknown); return; }
    setBusy(true);
    setError("");
    const cfg = keyConfig(p, raw, loadAiSettings());
    const res = await testProvider(cfg);
    if (!mounted.current) return;
    setBusy(false);
    if (!res.ok) { setError(c.errors[res.message] ?? c.errorOther); return; }
    if (!updateAiSettings((now) => withProvider(now, cfg))) { setError(c.notSaved); return; }
    setKey("");
    onConnected(cfg);
  };

  return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); connect(); }}>
      <label htmlFor="ai-key" className="flex items-baseline justify-between gap-3 text-sm text-foreground/90">
        {c.label}
        {preset && <span className="text-xs text-muted-foreground">{c.detected(presetLabel(preset, lang))}</span>}
      </label>
      <Input
        id="ai-key"
        type="password"
        value={key}
        onChange={(e) => { setKey(e.target.value); setError(""); }}
        onPaste={(e) => {
          const pasted = e.clipboardData.getData("text");
          if (looksLikeKey(pasted)) {
            e.preventDefault();
            setKey(pasted.trim());
            void connect(pasted);
          }
        }}
        placeholder={c.ph}
        spellCheck={false}
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "ai-key-error" : undefined}
        className="h-10 bg-input font-mono text-sm"
      />
      {error && <p id="ai-key-error" role="alert" className="text-sm text-destructive">{error}</p>}
      <Button
        type="submit"
        disabled={!looksLikeKey(key) || busy}
        className="btn-cat-primary w-full h-10 text-sm font-medium"
      >
        {busy && <LoaderCircle className="h-4 w-4 animate-spin" />}
        {busy ? c.testing : cta ?? c.connect}
        {!busy && <ArrowRight className="h-4 w-4" />}
      </Button>
    </form>
  );
};
