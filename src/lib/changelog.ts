import { Lang } from "./i18n";

export type ChangelogEntry = {
  version: string;
  date: string;
  highlights: { tr: string; en: string }[];
};

/** Newest first. Versions follow SemVer; CHANGELOG.md has the full notes. */
export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "2.1.6",
    date: "2026-12-26",
    highlights: [
      {
        tr: "Pencereler açılınca metnin yanında çıkan çizgiler kalktı; yazı tipleri ve kütüphaneler güncellendi.",
        en: "The lines beside the text when a window opened are gone, and fonts and libraries are up to date.",
      },
    ],
  },
  {
    version: "2.1.5",
    date: "2026-12-24",
    highlights: [
      {
        tr: "PDF'de sekmeden sonra gelen metin artık kaybolmuyor; sığmayan ya da kaydedilemeyen her şey sana söyleniyor.",
        en: "Text after a tab no longer disappears from the PDF, and anything that doesn't fit or can't be saved is reported.",
      },
      {
        tr: "\"Yalnızca bu bilgisayarda çalışan AI\" ayarı her durumda hemen geçerli; AI sorunları nedenleriyle anlatılıyor.",
        en: "\"Only use AI running on this computer\" takes effect at once in every case, and AI problems say what went wrong.",
      },
      {
        tr: "Telefonda bazı pencerelerin kapatılamaması düzeldi; klavye ve ekran okuyucuyla kullanım iyileşti.",
        en: "Dialogs that couldn't be closed on some phones are fixed, and keyboard and screen reader use is better.",
      },
    ],
  },
  {
    version: "2.1.4",
    date: "2026-12-24",
    highlights: [
      {
        tr: "Ücretsiz AI anahtarı bağlamak yeniden çalışıyor: Google'ın yeni anahtarları tanınıyor, Groq ve OpenRouter güncel modelleri kullanıyor.",
        en: "Connecting a free AI key works again: Google's new keys are recognized, and Groq and OpenRouter use current models.",
      },
      {
        tr: "AI yardımcısı yazdığın metni görüyor; \"bunu kısalt\" gibi istekler artık işe yarıyor.",
        en: "The AI co-writer sees the text you wrote, so requests like \"make this shorter\" now work.",
      },
      {
        tr: "Sohbette hızlı bir cevabı durdurmak ya da yeniden denemek, yazdığın metne dokunmuyor.",
        en: "Stopping or retrying a quick reply in Chat leaves the text you were typing alone.",
      },
    ],
  },
  {
    version: "2.1.3",
    date: "2026-12-06",
    highlights: [
      {
        tr: "İndirilen belge yalnızca senin yazdıklarını içeriyor: türün örnek oyunları artık belgeye eklenmiyor.",
        en: "The downloaded document holds only what you wrote: the genre's example games are no longer added to it.",
      },
      {
        tr: "Gizlilik penceresi her kopya için doğru; projeye davranış kuralları eklendi.",
        en: "The privacy dialog is right for every copy, and the project has a code of conduct.",
      },
    ],
  },
  {
    version: "2.1.2",
    date: "2026-12-06",
    highlights: [
      {
        tr: "Dolu bir alana yazınca metnin sonu artık silinmiyor; sohbetteki hızlı cevaplar yazdığını koruyor.",
        en: "Typing into a full field no longer cuts off its end, and chat quick replies keep what you typed.",
      },
      {
        tr: "Beklenmedik bir hatada sayfa boş kalmıyor; güncellemeden sonra indirme için yenileme uyarısı çıkıyor.",
        en: "An unexpected error no longer leaves a blank page, and after an update you're told to reload before downloading.",
      },
      {
        tr: "PDF'de emojiler boş kutu olarak çıkmıyor; macOS'tan yapıştırılan Türkçe harfler dosya adını bozmuyor.",
        en: "Emoji no longer print as boxes in the PDF, and Turkish letters pasted from macOS keep file names intact.",
      },
    ],
  },
  {
    version: "2.1.1",
    date: "2026-12-01",
    highlights: [
      {
        tr: "Açık temada yüzeyler, kenarlıklar ve metin daha net; arka plandaki renk lekeleri daha soluk.",
        en: "The light theme has clearer surfaces, borders and text, and fainter background blooms.",
      },
      {
        tr: "Derleme sırasında kullanılan bir bağımlılık güvenlik düzeltmesiyle güncellendi.",
        en: "A build-time dependency was updated with a security fix.",
      },
    ],
  },
  {
    version: "2.1.0",
    date: "2026-12-01",
    highlights: [
      {
        tr: "Açık tema. Üst çubuktaki güneş/ay düğmesiyle seçene kadar bilgisayarının ayarını izler.",
        en: "A light theme. It follows your computer's setting until you pick one with the sun/moon button in the top bar.",
      },
      {
        tr: "Belge önizlemesinde karakter adları ve etiketler artık kelimenin ortasından bölünmüyor.",
        en: "Character names and labels in the document preview no longer break mid-word.",
      },
    ],
  },
  {
    version: "2.0.1",
    date: "2026-12-01",
    highlights: [
      {
        tr: "Hiçbir AI sağlayıcısına ulaşılamadığında artık \"sınıra takıldı\" yerine ulaşılamadığı ve olası sebepleri yazıyor.",
        en: "When no AI provider can be reached, the app now says so and names the likely causes, instead of \"at its limit\".",
      },
      {
        tr: "Ollama kartı, yayındaki siteden bağlanmak için gereken OLLAMA_ORIGINS ayarını ve tarayıcının yerel ağ izni sorusunu anlatıyor.",
        en: "The Ollama card explains OLLAMA_ORIGINS and the browser's local network prompt, which the hosted site needs.",
      },
    ],
  },
  {
    version: "2.0.0",
    date: "2026-12-01",
    highlights: [
      {
        tr: "GDDForge açık kaynaklıdır ve arka uç sunucusu yoktur: her şey tarayıcında çalışır, taslağın bu tarayıcıda otomatik kaydedilir.",
        en: "GDDForge is open source with no backend: everything runs in your browser, and your draft is saved automatically in it.",
      },
      {
        tr: "İki yazma yolu: 9 adımlı Sihirbaz ya da AI ile sohbet. İstediğin zaman birinden diğerine geçebilirsin.",
        en: "Two ways to write: the 9-step Wizard or a chat with AI. Switch between them whenever you like.",
      },
      {
        tr: "AI isteğe bağlı: kendi ücretsiz anahtarını bağla (Gemini, OpenRouter, Groq) ya da Ollama ile kendi bilgisayarında çalıştır. Anahtarı yapıştırman yeterli, sağlayıcı tanınır ve hemen denenir.",
        en: "AI is optional: connect your own free key (Gemini, OpenRouter, Groq) or run it on your own computer with Ollama. Just paste a key and the provider is recognized and tested right away.",
      },
      {
        tr: "Sohbette AI'nın yaptığı son değişikliği tek tıkla geri alabilirsin.",
        en: "Undo the AI's last change in chat with one click.",
      },
      {
        tr: "Birden çok sağlayıcı bağlayabilirsin: biri sınıra takılırsa sıradaki devreye girer.",
        en: "Connect several providers: if one hits its limit, the next one takes over.",
      },
      {
        tr: "Sağdaki önizleme gerçek bir kâğıt sayfa gibi görünür; masaüstünde gizleyip tek sütunda yazabilirsin.",
        en: "The preview on the right looks like a real paper page; on desktop you can hide it and write in one column.",
      },
      {
        tr: "PDF, DOCX, Markdown ve JSON olarak dışa aktar; JSON'u başka bir cihazda içe aktar.",
        en: "Export to PDF, DOCX, Markdown and JSON, and import the JSON on another device.",
      },
      {
        tr: "Tür listesinde \"Diğer\"i seçip kendi türünü yazabilirsin; başlangıç sayfasından hazır bir örnek belgeye göz atabilirsin.",
        en: "Pick \"Other\" in the genre list to name your own genre, and open a finished sample document from the start page.",
      },
      {
        tr: "Türkçe ve İngilizce arayüz; seçtiğin dil hatırlanır. Yazı tipleri uygulamayla birlikte gelir, sayfa açılırken başka bir hizmete istek gitmez.",
        en: "English and Turkish interface, and your language choice is remembered. Fonts ship with the app, so opening the page sends no request to another service.",
      },
    ],
  },
];

export const CURRENT_VERSION = CHANGELOG[0].version;

export const getChangelog = (lang: Lang) =>
  CHANGELOG.map((e) => ({
    version: e.version,
    date: e.date,
    items: e.highlights.map((h) => h[lang]),
  }));
