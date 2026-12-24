import { CategoryId } from "./categories";

export type Lang = "tr" | "en";

const LANG_KEY = "gddforge:lang";

/** The language the user picked before, else the browser's. */
export const detectLang = (): Lang => {
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    if (saved === "tr" || saved === "en") return saved;
  } catch { /* no storage */ }
  if (typeof navigator === "undefined") return "en";
  return navigator.language?.toLowerCase().startsWith("tr") ? "tr" : "en";
};

export const saveLang = (lang: Lang): void => {
  try { window.localStorage.setItem(LANG_KEY, lang); } catch { /* no storage */ }
};

/**
 * Detect the language of user-typed text. Returns null if input is too short
 * to make a confident guess, so callers can fall back to the UI locale.
 */
export const detectTextLang = (text: string): Lang | null => {
  const t = (text || "").trim();
  if (t.length < 3) return null;
  // Turkish-specific characters are a strong signal
  if (/[ğüşıöçĞÜŞİÖÇ]/.test(t)) return "tr";
  // Common Turkish stopwords
  const tokens = t.toLowerCase().split(/[^a-zçğıöşü]+/i).filter(Boolean);
  if (tokens.length === 0) return null;
  const trWords = new Set([
    "ve", "bir", "için", "ile", "bu", "şu", "de", "da", "mi", "mı", "mu", "mü",
    "çok", "daha", "ama", "ya", "ki", "ne", "var", "yok", "olan", "olarak",
    "gibi", "kadar", "ben", "sen", "biz", "siz", "onlar", "bana", "sana",
  ]);
  const enWords = new Set([
    "the", "and", "for", "with", "that", "this", "from", "have", "are", "was",
    "you", "your", "but", "not", "all", "can", "will", "should", "would", "they",
  ]);
  let tr = 0;
  let en = 0;
  for (const w of tokens) {
    if (trWords.has(w)) tr++;
    if (enWords.has(w)) en++;
  }
  if (tr === 0 && en === 0) return null;
  return tr > en ? "tr" : "en";
};

type Dict = {
  tagline: string;
  back: string;
  next: string;
  restart: string;
  required: string;
  skip: string;
  skipHint: string;
  untitled: string;
  techLabels: Record<string, string>;
  moreSuggestions: string;
  saved: string;
  saveFailedTitle: string;
  saveFailedDesc: string;
  saveFailedDownload: string;
  staleGoneTitle: string;
  staleGoneDesc: string;
  staleGoneLoad: string;
  pasteCut: (rows: number, texts: number) => string;
  savedTitle: string;
  importNewerTitle: string;
  importNewerDesc: string;
  aiCspBlockedReason: string;
  sharedOriginTitle: (domain: string) => string;
  sharedOriginBody: string;
  sharedOriginOk: string;
  sharedOriginClose: string;
  staleTitle: string;
  staleDesc: string;
  staleLoadLatest: string;
  staleKeepMine: string;
  shortcutNext: string;
  listHint: string;
  step1Question: string;
  step8Question: string;
  confirmReplace: string;

  // steps
  step1Title: string;
  step1GameName: string;
  step1GameNamePh: string;
  step1Category: string;
  step1Lead: string;
  step1OtherLabel: string;
  step1OtherPh: string;
  genreNone: string;
  /** "Devam: Vizyon" */
  continueTo: string;
  genreExamples: string;

  step2Title: string;
  step2Q: string;
  step2Ph: string;

  step3Title: string;
  step3Q: string;
  step3Ph: string;
  mechanicsHint: string;

  step4Title: string;
  step4Q: string;
  step4Ph: string;

  step5Title: string;
  step5Q: string;
  charName: string;
  charRole: string;
  addCharacter: string;
  remove: string;

  step6Title: string;
  step6Q: string;
  scenePh: string;
  addScene: string;

  step7Title: string;
  step7Q: string;
  step7Ph: string;

  step8Title: string;
  step8Goals: string;
  step8GoalsPh: string;
  engine: string;
  platform: string;
  audience: string;

  step9Title: string;
  downloadPdf: string;
  chatUndo: string;
  chatUndone: string;
  chatChanged: (count: number, sections: string) => string;
  chatUndoShort: string;

  // category labels
  categories: Record<CategoryId, string>;

  // sidebar
  errorMsg: string;
  suggestionsTitle: string;

  // Inline AI helper
  aiInlineCta: string;
  aiInlineTitle: string;
  aiInlineHint: string;
  aiInlinePh: string;
  aiInlineSend: string;
  aiInlineClose: string;
  aiInlineInsert: string;
  aiInlineReplace: string;
  aiInlineCopy: string;
  aiInlineCopied: string;
  aiInlineThinking: string;
  aiConnectCta: string;
  guideTitle: string;
  aiConnectHint: string;

  // Layout
  previewTitle: string;

  // tips per step
  tips: string[];

  // output document
  docCover: string;
  /** Small line above the title in the live document. */
  docKind: string;
  docNoteWizard: string;
  docNoteChat: string;
  docCreated: string;
  docSection: {
    info: string;
    vision: string;
    mechanics: string;
    story: string;
    characters: string;
    scenes: string;
    ui: string;
    goals: string;
    tech: string;
  };
  docContents: string;
  pdfFontFallbackTitle: string;
  pdfFontFallbackDesc: string;
  pdfMissingTitle: string;
  pdfMissingDesc: (chars: string) => string;
  exportOffline: string;
  staleBuildTitle: string;
  staleBuildDesc: string;
  crashTitle: string;
  crashDesc: string;
  crashReload: string;
  docFooter: string;
  notProvided: string;

  // Mode picker + Chat
  /** Start screen heading in three parts; the middle one gets the gradient. */
  modePickerTitleA: string;
  modePickerTitleMark: string;
  modePickerTitleB: string;
  modePickerSubtitle: string;
  modePickerSteps: readonly string[];
  modeWizardTitle: string;
  modeWizardDesc: string;
  modeWizardCta: string;
  modeChatTitle: string;
  modeChatDesc: string;
  modeChatCta: string;
  modeWizardBadge: string;
  modeChatBadge: string;
  chatPrivacy: (provider: string) => string;

  chatGreeting: string;
  chatPlaceholder: string;
  chatSend: string;
  chatSkip: string;
  chatClarify: string;
  chatFinish: string;
  chatThinking: string;
  chatStop: string;
  chatDoneTitle: string;
  chatDoneSubtitle: string;
  chatPolishInWizard: string;
  chatStartOver: string;
  chatSkipMsg: string;
  chatClarifyMsg: string;
  chatFinishMsg: string;
  aiErrUnreachable: string;
  aiErrRejected: string;
  aiErrOffline: string;
  aiErrNotConnected: string;
  aiErrLimit: string;
  aiErrTooLong: string;
  aiErrCutOff: string;
  aiErrServer: string;
  aiErrTimeout: string;
  aiErrUnknown: string;
  aiIdeasFailed: string;
  /** `replaceFits`: the draft alone would fit in place of the current text. */
  aiDraftTooLong: (over: number, replaceFits: boolean) => string;
  fieldFull: (max: number) => string;
  aiNotSaved: string;
  aiErrLocalModel: string;
  aiReplaced: string;
  textCut: (max: number) => string;
  nameMissing: string;
  genreMissing: string;
  startMissing: string;
};

const tr: Dict = {
  tagline: "Oyun fikrinden tasarım belgesine.",
  back: "Geri",
  next: "İleri",
  restart: "Baştan başla",
  required: "Bu alan gerekli.",
  skip: "Atla",
  skipHint: "Bu adımı boş geçebilirsin; sonra geri dönersin.",
  untitled: "Adsız oyun",
  techLabels: {
    Unity: "Unity",
    Unreal: "Unreal",
    Custom: "Özel motor",
    Other: "Diğer",
    PC: "PC",
    Console: "Konsol",
    Mobile: "Mobil",
    Web: "Web",
    Hardcore: "Deneyimli (hardcore)",
    Casual: "Gündelik (casual)",
    Mixed: "Karma",
  },
  moreSuggestions: "Başka öner",
  saved: "Otomatik kaydedildi",
  saveFailedTitle: "Taslak bu tarayıcıya kaydedilemedi",
  saveFailedDesc: "Depolama dolu ya da engelli olabilir (örneğin gizli pencere). Çalışmanı kaybetmemek için sayfayı kapatmadan JSON olarak indir.",
  saveFailedDownload: "JSON olarak indir",
  staleGoneTitle: "Kayıtlı belge başka bir yerde silindi",
  staleGoneDesc: "Bu sekmedeki belge artık tek kopya. Saklamak için kaydet; ya da boş bir belgeyle devam et.",
  staleGoneLoad: "Boş belgeye geç",
  pasteCut: (rows, texts) => [rows && `${rows} satır sığmadığı için alınmadı`, texts && `${texts} metin kısaltıldı`].filter(Boolean).join(", ") + ".",
  savedTitle: "Bu tarayıcıya otomatik kaydedildi",
  importNewerTitle: "Bu dosya GDDForge'un daha yeni bir sürümünden",
  importNewerDesc: "Bu sürüm onu güvenle okuyamaz. Sayfayı yenileyip yine içe aktar.",
  aiCspBlockedReason: "bu sitenin güvenlik politikası bu adrese izin vermiyor",
  sharedOriginTitle: (domain) => `Bu kopya paylaşılan bir ${domain} adresinde çalışıyor`,
  sharedOriginBody: "Aynı hesabın ya da grubun diğer Pages siteleri de bu adresi paylaşır ve bu tarayıcıda saklanan taslağını ve AI anahtarlarını okuyabilir. Yalnızca güvendiğin bir hesabın kopyasına anahtar gir; kendi kopyan için ayrı bir alan adı daha güvenlidir.",
  sharedOriginOk: "Anladım",
  sharedOriginClose: "Kapat",
  staleTitle: "Bu belge başka bir sekmede değişti",
  staleDesc: "Bu sekmedeki son değişikliklerin kaydedilmedi. Diğer sekmedeki yeni sürümü açabilir ya da bu sekmedekini onun yerine kaydedebilirsin.",
  staleLoadLatest: "Yeni sürümü aç",
  staleKeepMine: "Bu sekmedekini kaydet",
  shortcutNext: "Ctrl+Enter ile ileri",
  listHint: "Enter yeni satır açar; birden çok satır yapıştırabilirsin.",
  step1Question: "Oyununun adı ve türü",
  step8Question: "Neyi hedefliyorsun, nasıl yapacaksın?",
  confirmReplace: "Evet, değiştir",

  step1Title: "Başlangıç",
  step1GameName: "Oyun adı",
  step1GameNamePh: "Örn. Çatı Postacısı",
  step1Category: "Tür",
  step1Lead: "Kafanda net değilse bir çalışma adı yeter. İkisini de sonra değiştirebilirsin.",
  step1OtherLabel: "Kendi türünü yaz",
  step1OtherPh: "Örn. ritim platform",
  genreNone: "Henüz seçilmedi",
  continueTo: "Devam",
  genreExamples: "Bu türden örnekler",

  step2Title: "Vizyon",
  step2Q: "Oyununun ana vizyonu nedir?",
  step2Ph: "Oyununun temel konsepti ve hedef oyuncu kitlesi hakkında yaz...",

  step3Title: "Mekanikler",
  step3Q: "Oyununun temel mekanikleri nelerdir?",
  step3Ph: "Dövüş sistemi, bulmaca çözme, kaynak yönetimi vb.",
  mechanicsHint: "Türe göre öneri",

  step4Title: "Hikâye",
  step4Q: "Oyununun hikâyesi ne?",
  step4Ph: "Ana olay örgüsü, dünya, çatışma...",

  step5Title: "Karakterler",
  step5Q: "Ana karakterleri tanımla (1–5)",
  charName: "Karakter adı",
  charRole: "Rolü",
  addCharacter: "Karakter ekle",
  remove: "Sil",

  step6Title: "Sahneler",
  step6Q: "Oyununun ana sahneleri ya da bölümleri nelerdir? (1–\u206010)",
  scenePh: "Sahne / bölüm adı",
  addScene: "Sahne ekle",

  step7Title: "Arayüz",
  step7Q: "Oyununun arayüz elemanları nelerdir?",
  step7Ph: "Menü, HUD, envanter, ayarlar vb.",

  step8Title: "Hedefler",
  step8Goals: "Oyununun başarı kriterleri nelerdir?",
  step8GoalsPh: "Oyuncuyu elde tutma, hikâyeyi tamamlama, tasarım hedefleri...",
  engine: "Oyun motoru",
  platform: "Platform",
  audience: "Hedef kitle",

  step9Title: "İnceleme",
  downloadPdf: "PDF indir",
  chatUndo: "Son AI değişikliğini geri al",
  chatUndone: "Son AI değişikliği geri alındı",
  chatChanged: (count, sections) => `AI ${count} bölümü değiştirdi: ${sections}.`,
  chatUndoShort: "Geri al",

  categories: {
    action: "Aksiyon",
    rpg: "RPG",
    puzzle: "Bulmaca",
    strategy: "Strateji",
    casual: "Gündelik",
    adventure: "Macera",
    horror: "Korku",
    simulation: "Simülasyon",
    indie: "Indie",
    other: "Diğer",
  },

  errorMsg: "Bir şeyler ters gitti. Lütfen tekrar dene.",
  suggestionsTitle: "Öneriler",

  aiInlineCta: "AI ile yaz",
  aiInlineTitle: "AI yardımcısı",
  aiInlineHint: "Bir cümleyle ne istediğini söyle, sana bir taslak hazırlayayım.",
  aiInlinePh: "Örn. souls-like atmosferli bir vizyon taslağı yaz…",
  aiInlineSend: "Gönder",
  aiInlineClose: "Kapat",
  aiInlineInsert: "Ekle",
  aiInlineReplace: "Değiştir",
  aiInlineCopy: "Kopyala",
  aiInlineCopied: "Kopyalandı",
  aiInlineThinking: "AI düşünüyor…",
  aiConnectCta: "AI bağla",
  guideTitle: "Şunları yanıtlamaya çalış",
  aiConnectHint: "AI bağlarsan bu bölümü seninle birlikte yazabilir.",

  previewTitle: "Canlı önizleme",

  tips: [
    "Oyun adın akılda kalıcı, türün oyununa uygun olsun.",
    "Kısa, net ve ilham verici yaz. Bir cümleyle özetlemeye çalış.",
    "Mekanikler oyunu oyun yapan şeylerdir: ne yapıyor, neyi farklı yapıyor?",
    "Önce çatışma ve duygu gelir; karakter ve mekân sonra.",
    "Her karaktere açık bir rol ve motivasyon ver.",
    "Sahneleri oynanış akışına göre sırala, isim verirken kısa ol.",
    "Arayüz öğelerini, oyuncunun onları ne sıklıkla göreceğini düşünerek yaz.",
    "Hedeflerini ölçülebilir yap: “eğlenceli” yetmez.",
    "PDF, DOCX, Markdown ya da JSON olarak indir, ekibinle paylaş.",
  ],

  docCover: "Oyun Tasarım Belgesi",
  docKind: "Oyun tasarım belgesi · taslak",
  docNoteWizard: "Son adımda gözden geçirip PDF, DOCX, Markdown ya da JSON olarak indirirsin.",
  docNoteChat: "Bitirince Sihirbaz'a geçip her bölümü elle düzenleyebilirsin.",
  docCreated: "Oluşturulma Tarihi",
  docSection: {
    info: "Oyun Bilgisi",
    vision: "Vizyon",
    mechanics: "Temel Mekanikler",
    story: "Hikâye",
    characters: "Karakterler",
    scenes: "Sahneler",
    ui: "Arayüz",
    goals: "Hedefler",
    tech: "Teknik Özellikler",
  },
  docContents: "İçindekiler",
  pdfFontFallbackTitle: "PDF yedek yazı tipiyle oluşturuldu",
  pdfFontFallbackDesc: "Yazı tipi yüklenemedi; ı, ş, ğ harfleri i, s, g olarak yazıldı. Bağlantını kontrol edip yeniden indir ya da DOCX olarak al.",
  pdfMissingTitle: "PDF'de bazı karakterler yok",
  pdfMissingDesc: (chars) => `PDF yazı tipinde bulunmayanlar çıkarıldı: ${chars}. Eksiksiz bir kopya için DOCX ya da Markdown indir.`,
  exportOffline: "Bu biçim ilk indirmede internet ister. Bağlantın gelince tekrar dene; Markdown ve JSON şimdi de iner.",
  staleBuildTitle: "GDDForge güncellendi",
  staleBuildDesc: "İndirmek için sayfayı yenile. Taslağın kayıtlı.",
  crashTitle: "Bir şey bozuldu",
  crashDesc: "Sayfa beklenmedik bir hatayla durdu. Taslağın tarayıcında kayıtlı; yenileyince kaldığın yerden devam edersin.",
  crashReload: "Sayfayı yenile",
  docFooter: "GDDForge ile oluşturuldu",
  notProvided: "Belirtilmedi",

  modePickerTitleA: "Oyun fikrini düzenli bir ",
  modePickerTitleMark: "tasarım belgesine",
  modePickerTitleB: " dönüştür",
  modePickerSubtitle: "Sana kısa sorular soruyor, cevaplarından oyununun fikrini, mekaniklerini ve hikâyesini tek yerde toplayan bir belge kuruyor. Sonunda PDF ya da Word olarak indiriyorsun.",
  modePickerSteps: ["Soruları cevapla", "Belgenin dolduğunu izle", "PDF ya da Word olarak indir"],
  modeWizardTitle: "Adım adım",
  modeWizardDesc: "Dokuz kısa adım. Ne yapmak istediğini biliyorsan en hızlı yol.",
  modeWizardCta: "Sihirbazla başla",
  modeChatTitle: "Sohbet ederek",
  modeChatDesc: "Fikrini anlat, AI sorular sorsun. Cevapların belgeye işlenir.",
  modeChatCta: "Sohbete başla",
  modeWizardBadge: "AI olmadan da çalışır",
  modeChatBadge: "AI bağlaman gerekir: ücretsiz bir anahtar yeterli",
  chatPrivacy: (provider) => `Mesajların ve belgen doğrudan ${provider} sağlayıcısına gider; o yanıt vermezse sıradaki bağlı sağlayıcıya. Arada GDDForge sunucusu yok.`,

  chatGreeting: "Selam! Aklındaki oyun fikrini anlat: konsept, tür, ruh hali, ne aklına geliyorsa. Birlikte detaylandıralım.",
  chatPlaceholder: "Cevabını yaz…",
  chatSend: "Gönder",
  chatSkip: "Soruyu atla",
  chatClarify: "Açıkla",
  chatFinish: "Şimdi bitir",
  chatThinking: "AI düşünüyor…",
  chatStop: "Durdur",
  chatDoneTitle: "GDD'n şekillendi",
  chatDoneSubtitle: "Belgeni indir, Sihirbaz'da son rötuşları yap ya da sohbete devam et.",
  chatPolishInWizard: "Sihirbaz'da düzenle",
  chatStartOver: "Baştan başla",
  chatSkipMsg: "Bu soruyu atlayalım, bir sonrakine geçelim.",
  chatClarifyMsg: "Bunu biraz açıklayabilir misin?",
  chatFinishMsg: "Bu kadarı yeter, lütfen elimizdekileri toparla ve bitir.",
  aiErrUnreachable: "AI sağlayıcısına ulaşılamadı. Ollama kullanıyorsan açık olduğundan, OLLAMA_ORIGINS ile başlatıldığından ve tarayıcıda bu cihazdaki uygulamalara (ya da yerel ağa) erişim izni verdiğinden emin ol.",
  aiErrRejected: "AI sağlayıcısı isteği reddetti: anahtar geçerli değil ya da seçili model hesabında kullanılamıyor. AI ayarlarında \"Bağlantıyı dene\" nedenini gösterir.",
  aiErrOffline: "Çevrimdışı görünüyorsun. Bağlantın geri geldiğinde tekrar dene.",
  aiErrNotConnected: "AI bağlı değil. Gemini, Groq ya da OpenRouter'dan ücretsiz bir anahtarla bağlayabilirsin.",
  aiErrLimit: "AI kullanım sınırına ulaşıldı. Dakikalık sınır birazdan, günlük sınır ertesi gün açılır; ayarlardan bir sağlayıcı daha da ekleyebilirsin.",
  aiErrTooLong: "Belgen ve mesajların bu modelin sınırına sığmıyor. AI ayarlarından daha uzun metin kabul eden bir model ya da başka bir sağlayıcı seç.",
  aiErrCutOff: "Cevap uzunluk sınırına takılıp yarıda kaldı. Daha kısa bir şey iste ya da işi parçalara böl.",
  aiErrServer: "AI sağlayıcısında geçici bir sorun var. Birazdan tekrar dene.",
  aiErrTimeout: "AI zamanında cevap vermedi. Tekrar dene ya da AI ayarlarından daha hızlı bir model seç.",
  aiErrUnknown: "Bir şeyler ters gitti. Lütfen tekrar dene.",
  aiIdeasFailed: "AI'dan öneri alınamadı.",
  aiDraftTooLong: (over, replaceFits) => `Taslak alana sığmıyor: ${over} karakter fazla. ${replaceFits ? "Önce metnini kısalt ya da Değiştir'i kullan." : "AI'dan daha kısa bir taslak iste."}`,
  fieldFull: (max) => `Öneri sığmıyor: bu alan en fazla ${max} karakter alır.`,
  aiErrLocalModel: "Bu bilgisayardaki AI'da seçili model yok. Ollama'da `ollama pull` ile indir ya da AI ayarlarından indirdiğin bir modeli seç.",
  aiReplaced: "Metin taslakla değiştirildi",
  textCut: (max) => `Metnin sonu sığmadı ve alınmadı: burası en fazla ${max} karakter alır.`,
  nameMissing: "Oyunun için bir ad yaz.",
  genreMissing: "Bir tür seç.",
  startMissing: "Devam etmek için ad ve tür gerekli.",
  aiNotSaved: "AI ayarları kaydedilemedi: tarayıcının depolaması dolu ya da engelli.",
};

const en: Dict = {
  tagline: "From game idea to design document.",
  back: "Back",
  next: "Next",
  restart: "Start over",
  required: "This field is required.",
  skip: "Skip",
  skipHint: "You can skip this step and come back later.",
  untitled: "Untitled game",
  techLabels: {
    Unity: "Unity",
    Unreal: "Unreal",
    Custom: "Custom engine",
    Other: "Other",
    PC: "PC",
    Console: "Console",
    Mobile: "Mobile",
    Web: "Web",
    Hardcore: "Hardcore",
    Casual: "Casual",
    Mixed: "Mixed",
  },
  moreSuggestions: "Show others",
  saved: "Saved automatically",
  saveFailedTitle: "Couldn't save the draft in this browser",
  saveFailedDesc: "Storage may be full or blocked (a private window, for example). To keep your work, download it as JSON before closing the page.",
  saveFailedDownload: "Download as JSON",
  staleGoneTitle: "The saved document was deleted elsewhere",
  staleGoneDesc: "This tab now has the only copy. Save it to keep it, or go on with an empty document.",
  staleGoneLoad: "Go to an empty document",
  pasteCut: (rows, texts) => [rows && `${rows} ${rows === 1 ? "row" : "rows"} didn't fit and ${rows === 1 ? "was" : "were"} left out`, texts && `${texts} ${texts === 1 ? "text was" : "texts were"} shortened`].filter(Boolean).join(", ") + ".",
  savedTitle: "Saved automatically in this browser",
  importNewerTitle: "This file is from a newer GDDForge",
  importNewerDesc: "This version can't read it safely. Reload the page and import it again.",
  aiCspBlockedReason: "this site's security policy doesn't allow this address",
  sharedOriginTitle: (domain) => `This copy runs on a shared ${domain} address`,
  sharedOriginBody: "Other Pages sites of the same account or group share this address and can read the draft and AI keys stored in this browser. Only enter keys on a copy from an account you trust; for your own copy, a domain of its own is safer.",
  sharedOriginOk: "Got it",
  sharedOriginClose: "Close",
  staleTitle: "This document changed in another tab",
  staleDesc: "Your latest changes in this tab are not saved. You can open the newer version from the other tab, or save this tab's version over it.",
  staleLoadLatest: "Open the newer version",
  staleKeepMine: "Save this tab's version",
  shortcutNext: "Ctrl+Enter to continue",
  listHint: "Enter adds a row; you can paste several lines at once.",
  step1Question: "Your game's name and genre",
  step8Question: "What are you aiming for, and how will you build it?",
  confirmReplace: "Yes, replace",

  step1Title: "Start",
  step1GameName: "Game name",
  step1GameNamePh: "e.g. Rooftop Postman",
  step1Category: "Genre",
  step1Lead: "A working title is enough if you're not sure yet. You can change both later.",
  step1OtherLabel: "Name your genre",
  step1OtherPh: "e.g. rhythm platformer",
  genreNone: "Not chosen yet",
  continueTo: "Next",
  genreExamples: "Examples of the genre",

  step2Title: "Vision",
  step2Q: "What is the core vision of your game?",
  step2Ph: "Write about the core concept and target audience...",

  step3Title: "Mechanics",
  step3Q: "What are the core mechanics?",
  step3Ph: "Combat system, puzzle solving, resource management, etc.",
  mechanicsHint: "Genre hint",

  step4Title: "Story",
  step4Q: "What is the story of your game?",
  step4Ph: "Main plot, setting, conflict...",

  step5Title: "Characters",
  step5Q: "Define the main characters (1–5)",
  charName: "Character name",
  charRole: "Role",
  addCharacter: "Add character",
  remove: "Remove",

  step6Title: "Scenes",
  step6Q: "What are the main scenes or levels? (1–\u206010)",
  scenePh: "Scene / level name",
  addScene: "Add scene",

  step7Title: "Interface",
  step7Q: "What UI elements does the game have?",
  step7Ph: "Menu, HUD, inventory, settings, etc.",

  step8Title: "Goals",
  step8Goals: "What are the success criteria?",
  step8GoalsPh: "Player retention, narrative completion, design goals...",
  engine: "Engine",
  platform: "Platform",
  audience: "Target audience",

  step9Title: "Review",
  downloadPdf: "Download PDF",
  chatUndo: "Undo last AI change",
  chatUndone: "Last AI change undone",
  chatChanged: (count, sections) => `AI changed ${count} ${count === 1 ? "section" : "sections"}: ${sections}.`,
  chatUndoShort: "Undo",

  categories: {
    action: "Action",
    rpg: "RPG",
    puzzle: "Puzzle",
    strategy: "Strategy",
    casual: "Casual",
    adventure: "Adventure",
    horror: "Horror",
    simulation: "Simulation",
    indie: "Indie",
    other: "Other",
  },

  errorMsg: "Something went wrong. Please try again.",
  suggestionsTitle: "Suggestions",

  aiInlineCta: "Write with AI",
  aiInlineTitle: "AI assistant",
  aiInlineHint: "Tell me in one line what you want and I'll draft something for you.",
  aiInlinePh: "e.g. write a vision draft with a souls-like atmosphere…",
  aiInlineSend: "Send",
  aiInlineClose: "Close",
  aiInlineInsert: "Insert",
  aiInlineReplace: "Replace",
  aiInlineCopy: "Copy",
  aiInlineCopied: "Copied",
  aiInlineThinking: "AI is thinking…",
  aiConnectCta: "Connect AI",
  guideTitle: "Try to answer",
  aiConnectHint: "Connect AI and it can write this section with you.",

  previewTitle: "Live preview",

  tips: [
    "Pick a memorable name and a genre that fits.",
    "Be short, clear and inspiring. Try a one-line summary.",
    "Mechanics make the game: what does it do, what does it do differently?",
    "Conflict and emotion first; characters and places second.",
    "Give each character a clear role and motivation.",
    "Order scenes by gameplay flow; keep names short.",
    "Think about how often the player will see each UI element.",
    "Make goals measurable: “fun” is not enough.",
    "Download it as PDF, DOCX, Markdown or JSON and share it with your team.",
  ],

  docCover: "Game Design Document",
  docKind: "Game design document · draft",
  docNoteWizard: "At the last step you review it and download it as PDF, DOCX, Markdown or JSON.",
  docNoteChat: "When you finish, switch to the Wizard to edit any section by hand.",
  docCreated: "Created",
  docSection: {
    info: "Game Info",
    vision: "Vision",
    mechanics: "Core Mechanics",
    story: "Story",
    characters: "Characters",
    scenes: "Scenes",
    ui: "Interface",
    goals: "Goals",
    tech: "Technical Specifications",
  },
  docContents: "Contents",
  pdfFontFallbackTitle: "The PDF used a fallback font",
  pdfFontFallbackDesc: "The font didn't load, so the letters ı, ş and ğ were written as i, s and g. Check your connection and download again, or export as DOCX.",
  pdfMissingTitle: "Some characters are missing from the PDF",
  pdfMissingDesc: (chars) => `Left out because the PDF font doesn't have them: ${chars}. For a complete copy, download DOCX or Markdown.`,
  exportOffline: "This format needs the internet for its first download. Try again when you're online; Markdown and JSON work now.",
  staleBuildTitle: "GDDForge was updated",
  staleBuildDesc: "Reload the page to download. Your draft is saved.",
  crashTitle: "Something broke",
  crashDesc: "The page stopped on an unexpected error. Your draft is saved in this browser; reload to pick up where you left off.",
  crashReload: "Reload the page",
  docFooter: "Made with GDDForge",
  notProvided: "Not provided",

  modePickerTitleA: "Turn your game idea into a clear ",
  modePickerTitleMark: "design document",
  modePickerTitleB: "",
  modePickerSubtitle: "It asks you short questions and builds one document from your answers, holding your game's idea, mechanics and story. When you're done, download it as PDF or Word.",
  modePickerSteps: ["Answer the questions", "Watch the document fill in", "Download as PDF or Word"],
  modeWizardTitle: "Step by step",
  modeWizardDesc: "Nine short steps. The fastest way if you know what you want to make.",
  modeWizardCta: "Start the wizard",
  modeChatTitle: "By chatting",
  modeChatDesc: "Describe your idea and let the AI ask questions. Your answers go into the document.",
  modeChatCta: "Start chatting",
  modeWizardBadge: "Works without AI",
  modeChatBadge: "Needs an AI connection: a free key is enough",
  chatPrivacy: (provider) => `Your messages and document go straight to ${provider}, or to your next connected provider if it doesn't answer. No GDDForge server sits in between.`,

  chatGreeting: "Hey! Tell me about your game idea: concept, genre, mood, whatever's in your head. We'll shape it together.",
  chatPlaceholder: "Type your answer…",
  chatSend: "Send",
  chatSkip: "Skip question",
  chatClarify: "Clarify",
  chatFinish: "Finish now",
  chatThinking: "AI is thinking…",
  chatStop: "Stop",
  chatDoneTitle: "Your GDD has taken shape",
  chatDoneSubtitle: "Download your document, polish it in the Wizard, or keep chatting.",
  chatPolishInWizard: "Polish in the Wizard",
  chatStartOver: "Start over",
  chatSkipMsg: "Let's skip this one and move on.",
  chatClarifyMsg: "Could you explain that a bit more?",
  chatFinishMsg: "That's enough. Please wrap up what we have and finish.",
  aiErrUnreachable: "Couldn't reach your AI provider. If you use Ollama, check that it's running, was started with OLLAMA_ORIGINS, and that the browser is allowed to access apps on this device (or your local network).",
  aiErrRejected: "The AI provider refused the request: the key isn't valid, or your account can't use the chosen model. \"Test connection\" in the AI settings shows why.",
  aiErrOffline: "You appear to be offline. Try again when you're back online.",
  aiErrNotConnected: "AI isn't connected. You can connect it with a free key from Gemini, Groq or OpenRouter.",
  aiErrLimit: "The AI usage limit is reached. A per-minute limit clears shortly, a daily one the next day; you can also add another provider in settings.",
  aiErrTooLong: "Your document and messages don't fit this model's limit. In the AI settings, pick a model that takes longer text, or another provider.",
  aiErrCutOff: "The answer hit its length limit and stopped in the middle. Ask for something shorter, or do it in parts.",
  aiErrServer: "The AI provider has a temporary problem. Try again shortly.",
  aiErrTimeout: "The AI didn't answer in time. Try again, or pick a faster model in the AI settings.",
  aiErrUnknown: "Something went wrong. Please try again.",
  aiIdeasFailed: "Couldn't get ideas from the AI.",
  aiDraftTooLong: (over, replaceFits) => `The draft doesn't fit: it is ${over} characters too long. ${replaceFits ? "Shorten your text first, or use Replace." : "Ask the AI for a shorter draft."}`,
  fieldFull: (max) => `The idea doesn't fit: this field takes up to ${max} characters.`,
  aiErrLocalModel: "The AI on this computer doesn't have the chosen model. Download it in Ollama with `ollama pull`, or pick one you have in the AI settings.",
  aiReplaced: "Text replaced with the draft",
  textCut: (max) => `The end of the text didn't fit and was left out: this takes up to ${max} characters.`,
  nameMissing: "Give your game a name.",
  genreMissing: "Pick a genre.",
  startMissing: "A name and a genre are needed to go on.",
  aiNotSaved: "Couldn't save the AI settings: the browser's storage is full or blocked.",
};

export const dicts: Record<Lang, Dict> = { tr, en };
export type T = Dict;

/** Display label for a stored engine/platform/audience value; falls back to the raw value. */
export const techLabel = (t: Dict, value: string): string => t.techLabels[value] ?? value;
