import { useState } from "react";
import { X } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { onSharedGithubOrigin } from "@/lib/sharedOrigin";

const DISMISSED_KEY = "gddforge:shared-origin-notice";

function dismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

const copy = {
  tr: {
    title: "Bu kopya paylaşılan bir github.io adresinde çalışıyor",
    body:
      "Aynı hesabın diğer GitHub Pages siteleri de bu adresi paylaşır ve bu tarayıcıda saklanan taslağını ve AI anahtarlarını okuyabilir. Yalnızca güvendiğin bir hesabın kopyasına anahtar gir; kendi kopyan için özel alan adı ya da ayrı bir organizasyon daha güvenlidir.",
    ok: "Anladım",
    close: "Kapat",
  },
  en: {
    title: "This copy runs on a shared github.io address",
    body:
      "Other GitHub Pages sites of the same account share this address and can read the draft and AI keys stored in this browser. Only enter keys on a copy from an account you trust; for your own copy, a custom domain or a separate organisation is safer.",
    ok: "Got it",
    close: "Close",
  },
};

/** One-time notice on github.io; dismissing it is remembered in this browser. */
export function SharedOriginNotice({ lang, hostname = window.location.hostname }: { lang: Lang; hostname?: string }) {
  const [open, setOpen] = useState(() => onSharedGithubOrigin(hostname) && !dismissed());
  if (!open) return null;
  const c = copy[lang];
  const close = () => {
    try {
      window.localStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      /* can't remember it; it shows again next visit */
    }
    setOpen(false);
  };
  return (
    <div
      role="note"
      aria-labelledby="shared-origin-title"
      className="fixed bottom-4 left-1/2 z-50 w-[min(36rem,calc(100%-2rem))] -translate-x-1/2 rounded-md border border-border bg-background p-4 shadow-lg"
    >
      <button
        type="button"
        onClick={close}
        aria-label={c.close}
        className="absolute right-2 top-2 rounded-sm p-1 text-muted-foreground hover:text-foreground focus-ring"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
      <p id="shared-origin-title" className="pr-6 text-sm font-medium">
        {c.title}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{c.body}</p>
      <button
        type="button"
        onClick={close}
        className="mt-3 rounded-sm bg-foreground px-3 py-1.5 text-xs font-medium text-background hover:opacity-90 focus-ring"
      >
        {c.ok}
      </button>
    </div>
  );
}
