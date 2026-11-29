import type { Lang } from "./i18n";

/** The GDD sections that get guiding questions. */
export type GuideSection = "vision" | "mechanics" | "story" | "characters" | "scenes" | "ui" | "goals";

/**
 * Three questions a good GDD section answers. Shown above the field so the
 * writing stays easy but the result is a real design document, and given to
 * the AI co-writer so its drafts cover the same points.
 */
export const SECTION_GUIDES: Record<GuideSection, Record<Lang, readonly [string, string, string]>> = {
  vision: {
    tr: [
      "Oyuncu ne hissedecek, oyunun ana fantezisi ne?",
      "Oyun kime hitap ediyor?",
      "Onu benzerlerinden ayıran şey ne?",
    ],
    en: [
      "What should the player feel, and what is the core fantasy?",
      "Who is the game for?",
      "What sets it apart from similar games?",
    ],
  },
  mechanics: {
    tr: [
      "Oyuncu dakika dakika ne yapıyor (ana döngü)?",
      "Oyuncu nasıl ilerliyor, ne kazanıyor?",
      "Zorluk ve başarısızlık nasıl işliyor?",
    ],
    en: [
      "What does the player do minute to minute (the core loop)?",
      "How does the player progress, and what do they earn?",
      "How do challenge and failure work?",
    ],
  },
  story: {
    tr: [
      "Oyun nerede ve ne zaman geçiyor?",
      "Kahraman ne istiyor, önünde ne duruyor?",
      "Hikâye oyunda nasıl anlatılıyor (ara sahne, diyalog, çevre)?",
    ],
    en: [
      "Where and when is the world set?",
      "What does the hero want, and what stands in the way?",
      "How is the story told in play (cutscenes, dialogue, the world itself)?",
    ],
  },
  characters: {
    tr: [
      "Oyuncu kimi yönetiyor?",
      "Kim yardım ediyor, kim karşı çıkıyor?",
      "Her karakterin oyundaki işlevi ne?",
    ],
    en: [
      "Who does the player control?",
      "Who helps, and who stands against them?",
      "What does each character do in play?",
    ],
  },
  scenes: {
    tr: [
      "Oyuncu hangi mekânları hangi sırayla görüyor?",
      "Her mekânın kendine özgü bir mekaniği ya da havası var mı?",
      "İlk ve son bölüm hangisi?",
    ],
    en: [
      "Which places does the player visit, and in what order?",
      "Does each place have its own mechanic or mood?",
      "Which is the first level, and which the last?",
    ],
  },
  ui: {
    tr: [
      "Oyun sırasında ekranda ne görünüyor (HUD)?",
      "Menüler ve envanter nasıl çalışıyor?",
      "Oyuncu bilmesi gerekenleri nereden öğreniyor?",
    ],
    en: [
      "What is on screen during play (the HUD)?",
      "How do menus and the inventory work?",
      "Where does the player learn what they need to know?",
    ],
  },
  goals: {
    tr: [
      "Oyuncu oyunu bitirdiğinde ne hissetmeli?",
      "Ölçülebilir hedefin ne (süre, satış, puan)?",
      "İlk sürümde ne olacak, ne olmayacak?",
    ],
    en: [
      "How should players feel when they finish?",
      "What is your measurable target (length, sales, rating)?",
      "What is in the first release, and what is not?",
    ],
  },
};

export function sectionGuide(section: GuideSection, lang: Lang): readonly string[] {
  return SECTION_GUIDES[section][lang];
}
