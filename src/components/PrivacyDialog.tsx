import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ShieldCheck, FileText, Bot, Ban, Check, Lock } from "lucide-react";
import { Lang } from "@/lib/i18n";
import { GITHUB_URL } from "@/lib/site";

const copy = {
  tr: {
    title: "Verilerin ve gizlilik",
    subtitle: "Kısaca: belgen bu tarayıcıda kalır; AI bağlarsan metin yalnızca bağladığın sağlayıcılara gider.",
    sections: [
      {
        icon: FileText,
        heading: "GDD içeriklerin",
        items: [
          "GDDForge'da oluşturduğun tüm içerikler yalnızca sana aittir.",
          "Hesap yok. Yazdıkların GDDForge'a ait bir sunucuya yüklenmez; AI kullanmadığın sürece tarayıcından çıkmaz.",
          "PDF, DOCX, Markdown ve JSON dosyaları tarayıcında oluşturulur, hiçbir yere yüklenmez.",
        ],
      },
      {
        icon: Bot,
        heading: "AI ve harici hizmetler",
        items: [
          "GDDForge'un hesap sistemi, veritabanı ya da arka uç sunucusu yok. Sayfa dosyalarını bir barındırma hizmeti sunar (gddforge.yunusatalay.com için Cloudflare Pages). Bu hizmet, her sitede olduğu gibi IP adresi ve tarayıcı bilgisi içeren standart istek kayıtlarını görür. Uygulama çerez kullanmaz, analiz ya da izleme aracı içermez.",
          "AI özellikleri isteğe bağlıdır ve yalnızca kendi anahtarını ya da kendi bilgisayarındaki Ollama'yı bağlarsan çalışır. AI kullandığında, isteğe göre belgenin ilgili bölümleri ya da tamamı ve sohbet mesajların tarayıcından doğrudan seçtiğin sağlayıcıya (Google Gemini, OpenRouter, Groq, kendi bilgisayarındaki Ollama ya da senin girdiğin özel bir uç nokta) gider. Bu verinin nasıl işleneceğini o sağlayıcının kendi koşulları belirler; örneğin Gemini'nin ücretsiz katmanında Google, gönderilen metni ürünlerini geliştirmek için kullanabilir.",
          "Öneri isteği yalnızca sen istediğinde gider. AI ayarlarında \"Yazarken AI önerileri getir\" açıksa, yazmaya her ara verdiğinde metnin sağlayıcıya gönderilir.",
          "Birden fazla sağlayıcı bağladıysan, biri yanıt vermezse metnin sıradakine gönderilir. Metnin bilgisayarından hiç çıkmasın istiyorsan AI ayarlarında \"Yalnızca bu bilgisayarda çalışan AI'yı kullan\" seçeneğini aç.",
          "API anahtarın yalnızca bu tarayıcıda, şifrelenmeden saklanır ve yalnızca kendi sağlayıcısına gönderilir. Bu tarayıcı profilini kullanan biri ya da bir tarayıcı eklentisi onu okuyabilir. Ortak bir bilgisayardaysan işin bitince AI ayarlarındaki \"Tüm AI ayarlarını sil\" düğmesini kullan.",
          "Yazı tipleri ve tüm uygulama dosyaları bu siteden yüklenir; sayfayı açtığında başka bir hizmete istek gitmez.",
        ],
      },
    ],
    dontTitle: "GDDForge neler yapmaz?",
    donts: [
      "GDDForge senin verilerini kimseyle paylaşmaz; AI bağlıysa metin yalnızca bağladığın sağlayıcılara gider",
      "GDDForge, GDD içeriklerini hiçbir sunucuda saklamaz",
      "GDDForge senin GDD içeriklerini okumaz ya da analiz etmez",
      "GDDForge senin verilerini AI eğitimi için kullanmaz",
      "GDDForge reklam amaçlı profil oluşturmaz",
    ],
    doTitle: "Tarayıcında neler tutuluyor?",
    dos: [
      "Seçtiğin dil, mod (Sihirbaz ya da Sohbet) ve AI ayarların (API anahtarı dahil) bu tarayıcıda tutulur",
      "AI'dan gelen öneri çipleri, aynı isteği tekrar göndermemek için 7 gün boyunca bu tarayıcıda önbellekte tutulur",
      "Üzerinde çalıştığın GDD taslağı ve sohbet geçmişin yalnızca bu tarayıcıda saklanır; \"Baştan başla\" ile (öneri önbelleği de silinir) ya da tarayıcı verilerini silerek kaldırabilirsin. \"Baştan başla\" AI ayarlarını silmez; hepsini birden kaldırmak için tarayıcı ayarlarından bu sitenin verilerini sil",
      "Küçük arayüz tercihleri de burada tutulur: tema, \"Devam et\" düğmesinin hangi ekranı açacağı, önizlemenin gizli olup olmadığı ve açık sekmeleri aynı taslakta tutan bir taslak kimliği. Bir sağlayıcı geçici olarak durdurulduysa bu bilgi yalnızca sekme kapanana kadar tutulur",
    ],
    source: "GDDForge açık kaynaklıdır (MIT). Kodu görmek ve iletişim için:",
    footerLink: "Gizlilik",
  },
  en: {
    title: "Your data and privacy",
    subtitle: "In short: your document stays in this browser; if you connect AI, text only goes to the providers you connected.",
    sections: [
      {
        icon: FileText,
        heading: "Your GDD content",
        items: [
          "Everything you create in GDDForge belongs only to you.",
          "There are no accounts. Nothing you write goes to a GDDForge server; unless you use AI, it never leaves your browser.",
          "PDF, DOCX, Markdown and JSON files are made in your browser and are not uploaded anywhere.",
        ],
      },
      {
        icon: Bot,
        heading: "AI and external services",
        items: [
          "GDDForge has no accounts, no database and no backend server. The page files come from a web host (Cloudflare Pages for gddforge.yunusatalay.com), which, like any host, sees standard request logs such as IP address and browser. The app sets no cookies and has no analytics or tracking.",
          "AI features are optional and only work if you connect your own key or Ollama on your own computer. When you use AI, the relevant parts of your document (or all of it) and your chat messages go straight from your browser to the provider you picked (Google Gemini, OpenRouter, Groq, Ollama on your own computer, or a custom endpoint you entered). That provider's own terms decide how it is handled; on Gemini's free tier, for example, Google may use what you send to improve its products.",
          "A suggestion request only goes out when you ask. If \"Get AI suggestions while typing\" is on in the AI settings, your text is sent each time you pause typing.",
          "If you connect several providers and one doesn't answer, your text is sent to the next one. To keep your text on your computer, turn on \"Only use AI running on this computer\" in the AI settings.",
          "Your API key is stored unencrypted in this browser only and is only sent to its own provider. Anyone using this browser profile, or a browser extension, can read it. On a shared computer, use \"Delete all AI settings\" in the AI settings when you're done.",
          "Fonts and all app files load from this site; opening the page sends no request to any other service.",
        ],
      },
    ],
    dontTitle: "What GDDForge doesn't do",
    donts: [
      "GDDForge doesn't share your data with anyone; with AI connected, text only goes to the providers you connected",
      "GDDForge never stores your GDD content on a server",
      "GDDForge doesn't read or analyze your GDD content",
      "GDDForge doesn't use your data for AI training",
      "GDDForge doesn't build advertising profiles",
    ],
    doTitle: "What stays in your browser",
    dos: [
      "Your chosen language, the mode you picked (Wizard or Chat) and your AI settings (including the API key) are kept in this browser",
      "AI suggestion chips are cached in this browser for 7 days to avoid repeat requests",
      "The GDD draft you're working on and your chat history stay in this browser only; remove them with \"Start over\" (which also clears the suggestion cache) or by clearing site data. \"Start over\" keeps your AI settings; to remove everything at once, clear this site's data in your browser settings",
      "Small interface preferences are kept here too: the theme, which screen \"Continue\" opens, whether the preview is hidden, and a draft id that keeps open tabs on the same draft. If a provider is paused for a while, that is only kept until the tab closes",
    ],
    source: "GDDForge is open source (MIT). Code and contact:",
    footerLink: "Privacy",
  },
} as const;


const LangToggle = ({ value, onChange }: { value: Lang; onChange: (l: Lang) => void }) => (
  <span
    role="radiogroup"
    aria-label={value === "tr" ? "Dil" : "Language"}
    className="inline-flex items-center rounded-sm border border-border overflow-hidden h-7 shrink-0"
  >
    {(["tr", "en"] as const).map((l, i) => (
      <span key={l} className="flex items-center h-full">
        {i === 1 && <span className="w-px h-full bg-border" />}
        <button
          type="button"
          role="radio"
          aria-checked={value === l}
          onClick={() => onChange(l)}
          className={`px-2.5 h-full text-[13px] transition-colors focus-ring ${
            value === l ? "cat-accent-bg-soft cat-accent-text" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {l.toUpperCase()}
        </button>
      </span>
    ))}
  </span>
);

const PrivacyBody = ({ lang }: { lang: Lang }) => {
  const c = copy[lang];
  return (
    <div className="space-y-5 text-sm normal-case tracking-normal">
      {c.sections.map((s) => {
        const Icon = s.icon;
        return (
          <section key={s.heading} className="space-y-2">
            <h3 className="flex items-center gap-2 font-display text-foreground text-[15px]">
              <Icon className="h-4 w-4 cat-accent-text" />
              {s.heading}
            </h3>
            <ul className="space-y-1 text-foreground/80 leading-relaxed pl-6 list-disc marker:text-border">
              {s.items.map((it, i) => <li key={i}>{it}</li>)}
            </ul>
          </section>
        );
      })}

      <div className="border-t border-border/60" />

      <section className="space-y-2">
        <h3 className="flex items-center gap-2 font-display text-foreground text-[15px]">
          <Ban className="h-4 w-4 text-destructive" />
          {c.dontTitle}
        </h3>
        <ul className="space-y-1.5">
          {c.donts.map((it, i) => (
            <li key={i} className="flex items-start gap-2 text-foreground/80 leading-relaxed">
              <span className="text-destructive mt-0.5 shrink-0">×</span>
              <span>{it}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h3 className="flex items-center gap-2 font-display text-foreground text-[15px]">
          <Check className="h-4 w-4 text-ok" />
          {c.doTitle}
        </h3>
        <ul className="space-y-1.5">
          {c.dos.map((it, i) => (
            <li key={i} className="flex items-start gap-2 text-foreground/80 leading-relaxed">
              <Check className="h-3.5 w-3.5 text-ok mt-1 shrink-0" />
              <span>{it}</span>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-foreground/70 leading-relaxed">
        {c.source}{" "}
        <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-foreground">GitHub</a>
      </p>
    </div>
  );
};

const Header = ({ lang, onLangChange }: { lang: Lang; onLangChange: (l: Lang) => void }) => {
  const c = copy[lang];
  return (
    <DialogHeader className="px-6 pt-6 pb-3">
      <div className="flex items-start justify-between gap-3">
        <DialogTitle className="font-display flex items-center gap-2 text-lg normal-case tracking-tight">
          <ShieldCheck className="h-5 w-5 cat-accent-text" />
          {c.title}
        </DialogTitle>
        <LangToggle value={lang} onChange={onLangChange} />
      </div>
      <p className="text-xs text-muted-foreground normal-case tracking-normal">
        {c.subtitle}
      </p>
    </DialogHeader>
  );
};

/**
 * Footer link: re-opens the policy in read-only mode (no accept button).
 */
export const PrivacyFooterLink = ({ lang, className, children }: { lang: Lang; className?: string; children?: React.ReactNode }) => {
  const [open, setOpen] = useState(false);
  const [viewLang, setViewLang] = useState<Lang>(lang);

  return (
    <>
      <button
        type="button"
        onClick={() => { setViewLang(lang); setOpen(true); }}
        className={className ?? "inline-flex items-center gap-1 hover:text-foreground transition-colors"}
      >
        {children ?? (<><Lock className="h-3 w-3" />{copy[lang].footerLink}</>)}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent aria-describedby={undefined} className="bg-card border-border max-w-[560px] p-0" closeLabel={viewLang === "tr" ? "Kapat" : "Close"}>
          <Header lang={viewLang} onLangChange={setViewLang} />
          <ScrollArea className="max-h-[65vh] px-6 pb-6">
            <PrivacyBody lang={viewLang} />
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  );
};
