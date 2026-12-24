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
        "Her gece deniz kütüphanenin bir katını alır; hangi kitapların kurtulacağını sen seçersin. Küçük bir adadaki eski kütüphanenin son kütüphanecisisin: gündüz kitapları okur, ayırır ve tepeye taşırsın. Kurtardığın kitaplar ertesi sabahı değiştirir.\n\nSeçimler küçük ve kişiseldir: bir balıkçının seyir defteri, bir çocuğun ilk resimleri, eski yolların tek haritası. Oyun hangi kitabın doğru olduğunu söylemez; köy neyi sakladığını hatırlar. Neyi saklayacağını seçmek üzerine gergin ama sakin, 5–7 saatlik bir bulmaca oyunu.",
      mechanics:
        "- Taşıma sınırı: günde taşıyabileceğin ağırlık sınırlı; kalın kitaplar daha çok yol demek.\n- Göz atma: bir kitaba göz atmak neyi değiştireceğini gösterir ama gelgitten önceki zamanı yer.\n- Kitaplar dünyayı değiştirir: harita yeni bir yol açar, yemek kitabı köyü doyurur, mektuplar anıları açar.\n- Gelgit saati: her gece su bir kat yükselir; hangi katın gideceği de ne kadar vaktin kaldığı da bellidir.\n- Ödünç verme: köylüler kitap ödünç alır; geri getirdiklerinde bir not, bir iyilik ya da yeni bir dert getirirler.\n- Onarma: ıslanan bir kitap sobanın yanında kurutulabilir, ama aynı anda yalnızca biri.",
      story:
        "Mira, adaya yaşlı kütüphaneci Tahsin'in yardımcısı olarak gelir; Tahsin ilk gece ortadan kaybolur. Köylüler kendi kitaplarını kurtarması için Mira'ya gelir. Sayfa kenarlarındaki notlar Tahsin'in adanın batacağını bildiğini ve bunu durdurmanın yolunu tek bir kitaba sakladığını ortaya çıkarır.\n\nOyun yedi gecede anlatılır. Her gece gelgit çizgisinde biter; her sabah kurtarılan kitapların neyi değiştirdiğini gösterir: onarılmış bir tekne, yeniden açılan bir yol, sonunda yerine ulaşan bir mektup. Ara sahne yoktur; Mira okur, oyuncu da onunla okur. Sonunda oyuncu adayı mı yoksa son rafı mı kurtaracağına karar verir.",
      characters: [
        { id: id(), name: "Mira", role: "Oyuncunun yönettiği yeni kütüphaneci" },
        { id: id(), name: "Tahsin", role: "İlk gece kaybolan, kenarlara not bırakan yaşlı kütüphaneci" },
        { id: id(), name: "Lale", role: "Haritaları ödünç alan balıkçı kız; tepeye giden yolları bilir" },
        { id: id(), name: "Ferit Kaptan", role: "Denizle ilgili kitaplar karşılığında karaya yolcu taşıyan kayıkçı" },
        { id: id(), name: "Nur", role: "Tahsin'in kız kardeşi, deniz feneri bekçisi; tek bir kitabı istiyor" },
      ],
      scenes: [
        { id: id(), name: "İlk gece: zemin kat sular altında" },
        { id: id(), name: "Okuma salonu ve kilitli dolap" },
        { id: id(), name: "Harita odası" },
        { id: id(), name: "Tepenin altındaki köy" },
        { id: id(), name: "Deniz feneri" },
        { id: id(), name: "Şafakta son raf" },
      ],
      ui:
        "- Gelgit saati: köşedeki küçük kadran suyun yükselmesine kaç saat kaldığını gösterir.\n- Parıltı: köyde birine önemli olan kitaplar hafifçe parlar.\n- Ağırlık: taşınan yük bir çubukla değil, Mira'nın duruşu ve adımlarıyla anlaşılır.\n- Kenar notları: göz atılan sayfanın köşesinde Tahsin'in el yazısı belirir; dokununca not deftere kaydedilir.",
      goals:
        "Her gece zor ama adil bir seçimle bitmeli.\n- Oyuncu gelgit kuralını ilk 10 dakikada anlamalı.\n- İlk gece bir saatten kısa sürmeli; tam bir oyun 5–7 saat.\n- İlk sürüm: PC ve mobil, Türkçe ve İngilizce. İlk sürümde yok: çok oyunculu mod, rastgele üretilen kütüphaneler.",
      tech: { engine: "Custom", platforms: ["PC", "Mobile"], audience: "Mixed" },
    };
  }
  return {
    gameName: "Low Tide Library",
    category: "puzzle",
    categoryOther: "",
    vision:
      "Every night the sea takes one floor of the library, and you choose which books survive. You are the last librarian of an old library on a small island: by day you read, sort and carry books up the hill. The books you save change the next morning.\n\nThe choices are small and personal: a fisher's logbook, a child's first drawings, the only map of the old roads. The game never says which book is right; the village remembers what you kept. A tense but quiet puzzle game about choosing what to keep, 5–7 hours long.",
    mechanics:
      "- Carry limit: you can only carry so much each day; thick books mean more trips.\n- Skimming: a quick look shows what a book will change, but it costs time before the tide.\n- Books change the world: a map opens a new path, a cookbook feeds the village, letters unlock memories.\n- Tide clock: every night the water rises one floor; you know which floor goes next and how long you have.\n- Lending: villagers borrow books and bring them back with a note, a favor or a new problem.\n- Mending: a wet book can be dried by the stove, but only one at a time.",
    story:
      "Mira comes to the island as assistant to the old librarian, Tobin, who vanishes on the first night. The villagers bring her their own books to save. Notes in the margins reveal that Tobin knew the island would sink and hid the way to stop it in a single book.\n\nThe game is told over seven nights. Each night ends at the tide line, and each morning shows what the saved books changed: a mended boat, a reopened path, a letter that finally arrives. There are no cutscenes; Mira reads, and the player reads with her. In the end the player decides whether to save the island or the last shelf.",
    characters: [
      { id: id(), name: "Mira", role: "The new librarian the player controls" },
      { id: id(), name: "Tobin", role: "The old librarian who vanishes on night one, leaving notes in the margins" },
      { id: id(), name: "Lark", role: "A fisher girl who borrows maps and knows the paths up the hill" },
      { id: id(), name: "Old Ferris", role: "The ferryman; trades rides to the mainland for books about the sea" },
      { id: id(), name: "Nell", role: "Tobin's sister, keeper of the lighthouse; she wants one book above all" },
    ],
    scenes: [
      { id: id(), name: "First night: the ground floor floods" },
      { id: id(), name: "The reading room and its locked cabinet" },
      { id: id(), name: "The map room" },
      { id: id(), name: "The village below the hill" },
      { id: id(), name: "The lighthouse" },
      { id: id(), name: "The last shelf at dawn" },
    ],
    ui:
      "- Tide clock: a small dial in the corner shows how many hours are left before the water rises.\n- Glow: books glow faintly when they matter to someone in the village.\n- Weight: the load you carry shows in Mira's posture and pace, not in a bar.\n- Margin notes: Tobin's handwriting appears in the corner of a page you skim; tap it to keep the note.",
    goals:
      "Every night should end with a hard but fair choice.\n- The player understands the tide rule in the first 10 minutes.\n- The first night takes under an hour; a full run takes 5–7 hours.\n- First release: PC and mobile, English and Turkish. Not in it: multiplayer, generated libraries.",
    tech: { engine: "Custom", platforms: ["PC", "Mobile"], audience: "Mixed" },
  };
}
