import { ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Lang } from "@/lib/i18n";
import { PRESETS } from "@/lib/ai/providers";
import { openAiSettings } from "@/lib/ai/events";
import { KeyConnectForm } from "@/components/KeyConnectForm";

const copy = {
  // Opened from a field's "Connect AI" line in the wizard.
  write: {
    tr: {
      title: "Yazarken AI'dan yardım al",
      lead: "AI bağlarsan her bölümü seninle birlikte yazar, taslak önerir, öneri çiplerini metnine göre seçer. En kolayı Google Gemini: ücretsiz bir anahtar bir dakikada alınır. Groq ya da OpenRouter anahtarın varsa onu da yapıştırabilirsin.",
      connect: "Bağla",
      back: "Şimdilik AI'sız devam et",
    },
    en: {
      title: "Get AI help while you write",
      lead: "Connect AI and it writes each section with you, drafts text and picks suggestions that fit what you wrote. Google Gemini is the easiest: a free key takes a minute. A Groq or OpenRouter key works too.",
      connect: "Connect",
      back: "Keep going without AI",
    },
  },
  tr: {
    title: "Sohbet için AI bağla",
    lead: "Sohbet modunda soruları bir AI sorar. En kolayı Google Gemini: ücretsiz bir anahtar bir dakikada alınır. Groq ya da OpenRouter anahtarın varsa onu da yapıştırabilirsin.",
    step1: "Google AI Studio'da oturum aç ve \"Create API key\" ile anahtar oluştur.",
    open: "Anahtar sayfasını aç",
    connect: "Bağla ve başla",
    privacy: "Anahtar yalnızca bu tarayıcıda saklanır ve sadece ait olduğu sağlayıcıya gönderilir. Ücretsiz katmanda Google, gönderilen metni ürünlerini geliştirmek için kullanabilir.",
    other: "Başka sağlayıcı ya da yerel model kullan",
    wizard: "AI'sız devam et: Sihirbaz",
  },
  en: {
    title: "Connect AI to chat",
    lead: "In chat mode an AI asks the questions. Google Gemini is the easiest: a free key takes a minute. A Groq or OpenRouter key works too.",
    step1: "Sign in to Google AI Studio and click \"Create API key\".",
    open: "Open the key page",
    connect: "Connect and start",
    privacy: "The key stays in this browser and is only sent to its provider. On the free tier Google may use what you send to improve its products.",
    other: "Use another provider or a local model",
    wizard: "Continue without AI: Wizard",
  },
} as const;

interface Props {
  lang: Lang;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A working key was saved: go into Chat (or back to writing, for "write"). */
  onConnected: () => void;
  onUseWizard: () => void;
  /** "chat" when Chat mode was picked without AI; "write" from a wizard field. */
  purpose?: "chat" | "write";
}

/** Shortest path from "no AI" to a working Gemini key, shown when Chat is picked without AI. */
export const QuickConnectDialog = ({ lang, open, onOpenChange, onConnected, onUseWizard, purpose = "chat" }: Props) => {
  const base = copy[lang];
  const w = copy.write[lang];
  const c = purpose === "write"
    ? { ...base, title: w.title, lead: w.lead, connect: w.connect, wizard: w.back }
    : base;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border max-w-[480px] p-6 gap-5" closeLabel={lang === "tr" ? "Kapat" : "Close"}>
        <DialogHeader className="space-y-2 text-left">
          <DialogTitle className="font-display text-2xl font-normal normal-case tracking-normal">{c.title}</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground leading-relaxed">{c.lead}</DialogDescription>
        </DialogHeader>

        <ol className="space-y-5">
          <li className="flex gap-3">
            <StepNo n={1} />
            <div className="space-y-2 min-w-0">
              <p className="text-sm text-foreground/90 leading-relaxed">{c.step1}</p>
              <a
                href={PRESETS.gemini.keyUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sm cat-accent-text underline underline-offset-4 hover:opacity-80 focus-ring rounded-sm"
              >
                {c.open} <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </li>
          <li className="flex gap-3">
            <StepNo n={2} />
            <div className="flex-1 min-w-0">
              <KeyConnectForm lang={lang} cta={c.connect} onConnected={onConnected} />
            </div>
          </li>
        </ol>

        <p className="text-xs text-muted-foreground leading-relaxed">{c.privacy}</p>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border pt-4 text-sm">
          <button
            type="button"
            onClick={() => { onOpenChange(false); openAiSettings(); }}
            className="text-muted-foreground hover:text-foreground underline underline-offset-4 focus-ring rounded-sm"
          >
            {c.other}
          </button>
          <button
            type="button"
            onClick={() => { onOpenChange(false); if (purpose === "chat") onUseWizard(); }}
            className="text-muted-foreground hover:text-foreground focus-ring rounded-sm"
          >
            {c.wizard}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const StepNo = ({ n }: { n: number }) => (
  <span
    aria-hidden="true"
    className="shrink-0 h-6 w-6 rounded-full border border-border text-xs text-muted-foreground flex items-center justify-center tabular-nums mt-px"
  >
    {n}
  </span>
);
