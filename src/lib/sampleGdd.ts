import type { GddState } from "./gddTypes";
import type { Lang } from "./i18n";

/**
 * A finished example document ("look at a sample"), so a first visitor sees
 * what the result looks like before writing anything. Fresh ids every call.
 */
export function sampleGdd(lang: Lang): GddState {
  const id = () => crypto.randomUUID();
  if (lang === "tr") {
    return {
      gameName: "Gelgit Kütüphanesi",
      category: "puzzle",
      categoryOther: "",
      vision:
        "Her gece deniz kütüphanenin bir katını alır; hangi kitapların kurtulacağını sen seçersin. Küçük bir adadaki eski kütüphanenin son kütüphanecisisin: gündüz kitapları okur, ayırır ve tepeye taşırsın. Kurtardığın kitaplar ertesi sabahı değiştirir. Neyi saklayacağını seçmek üzerine gergin ama sakin, 5–7 saatlik bir bulmaca oyunu.",
      mechanics:
        "- Taşıma sınırı: günde taşıyabileceğin ağırlık sınırlı; kalın kitaplar daha çok yol demek.\n- Göz atma: bir kitaba göz atmak neyi değiştireceğini gösterir ama gelgitten önceki zamanı yer.\n- Kitaplar dünyayı değiştirir: harita yeni bir yol açar, yemek kitabı köyü doyurur, mektuplar anıları açar.\n- Gelgit saati: her gece su bir kat yükselir; hangi katın gideceği bellidir, ne zaman gideceği değil.",
      story:
        "Mira, adaya yaşlı kütüphaneci Tahsin'in yardımcısı olarak gelir; Tahsin ilk gece ortadan kaybolur. Köylüler kendi kitaplarını kurtarması için Mira'ya gelir. Sayfa kenarlarındaki notlar Tahsin'in adanın batacağını bildiğini ve bunu durdurmanın yolunu tek bir kitaba sakladığını ortaya çıkarır. Sonunda oyuncu adayı mı yoksa son rafı mı kurtaracağına karar verir.",
      characters: [
        { id: id(), name: "Mira", role: "Oyuncunun yönettiği yeni kütüphaneci" },
        { id: id(), name: "Tahsin", role: "İlk gece kaybolan, kenarlara not bırakan yaşlı kütüphaneci" },
        { id: id(), name: "Lale", role: "Haritaları ödünç alan balıkçı kız; tepeye giden yolları bilir" },
      ],
      scenes: [
        { id: id(), name: "İlk gece: zemin kat sular altında" },
        { id: id(), name: "Harita odası" },
        { id: id(), name: "Tepenin altındaki köy" },
        { id: id(), name: "Şafakta son raf" },
      ],
      ui:
        "Köşedeki gelgit saati suyun yükselmesine kaç saat kaldığını gösterir. Köyde birine önemli olan kitaplar hafifçe parlar. Taşınan ağırlık bir çubukla değil, Mira'nın duruşuyla anlaşılır.",
      goals:
        "Her gece zor ama adil bir seçimle bitmeli. Hedef: oyuncu gelgit kuralını ilk 10 dakikada anlamalı, ilk haftayı bir saatten kısa sürede bitirebilmeli.",
      tech: { engine: "Custom", platforms: ["PC", "Mobile"], audience: "Mixed" },
    };
  }
  return {
    gameName: "Low Tide Library",
    category: "puzzle",
    categoryOther: "",
    vision:
      "Every night the sea takes one floor of the library, and you choose which books survive. You are the last librarian of an old library on a small island: by day you read, sort and carry books up the hill. The books you save change the next morning. A tense but quiet puzzle game about choosing what to keep, 5–7 hours long.",
    mechanics:
      "- Carry limit: you can only carry so much each day; thick books mean more trips.\n- Skimming: a quick look shows what a book will change, but it costs time before the tide.\n- Books change the world: a map opens a new path, a cookbook feeds the village, letters unlock memories.\n- Tide clock: every night the water rises one floor; you know which floor goes next, not when.",
    story:
      "Mira comes to the island as assistant to the old librarian, Tobin, who vanishes on the first night. The villagers bring her their own books to save. Notes in the margins reveal that Tobin knew the island would sink and hid the way to stop it in a single book. In the end the player decides whether to save the island or the last shelf.",
    characters: [
      { id: id(), name: "Mira", role: "The new librarian the player controls" },
      { id: id(), name: "Tobin", role: "The old librarian who vanishes on night one, leaving notes in the margins" },
      { id: id(), name: "Lark", role: "A fisher girl who borrows maps and knows the paths up the hill" },
    ],
    scenes: [
      { id: id(), name: "First night: the ground floor floods" },
      { id: id(), name: "The map room" },
      { id: id(), name: "The village below the hill" },
      { id: id(), name: "The last shelf at dawn" },
    ],
    ui:
      "A tide clock in the corner shows how many hours are left before the water rises. Books glow faintly when they matter to someone in the village. The weight you carry shows in Mira's posture, not in a bar.",
    goals:
      "Every night should end with a hard but fair choice. Goal: the player understands the tide rule in the first 10 minutes and can finish the first week in under an hour.",
    tech: { engine: "Custom", platforms: ["PC", "Mobile"], audience: "Mixed" },
  };
}
