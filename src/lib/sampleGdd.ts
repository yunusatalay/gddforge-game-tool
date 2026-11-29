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
      gameName: "Yağmur Kuryesi",
      category: "adventure",
      categoryOther: "",
      vision:
        "Hiç durmayan bir yağmurun altındaki bir liman şehrinde, eski bir teslimat robotu olarak paket taşıyorsun. Hız değil özen ödüllendirilir: paketi kuru ve sağlam teslim etmek, şehrin insanlarını tanımak ve kendi geçmişini parça parça hatırlamak. Yağmur sesiyle dolu, sakin, 4–6 saatlik bir macera.",
      mechanics:
        "- Rota planlama: çatılar, kanallar ve tüneller arasında en kuru yolu seç.\n- Paket bakımı: her paketin bir hassasiyeti var (su, sarsıntı, soğuk); taşıma şeklin sonucu değiştirir.\n- Pil ve şemsiye: pil biter, şemsiye yırtılır; durak noktalarında onar ve şarj et.\n- Sohbetler: teslim ettiğin kişilerle konuşmak yeni yollar ve hikâye parçaları açar.",
      story:
        "Kurye robot K-7, hafızası silinmiş hâlde bir hurdalıkta uyanır. Şehrin son kurye ofisi onu işe alır. Her teslimat, K-7'nin aslında yıllar önce bu şehri sel felaketinden korumak için yapılmış bir projenin parçası olduğunu biraz daha ortaya çıkarır. Son bölümde K-7, eski görevini mi yoksa kurduğu yeni bağları mı seçeceğine karar verir.",
      characters: [
        { id: id(), name: "K-7", role: "Oyuncunun yönettiği eski teslimat robotu" },
        { id: id(), name: "Nermin Usta", role: "Kurye ofisinin sahibi, K-7'yi tamir eden mühendis" },
        { id: id(), name: "Pırıl", role: "Paketi hep gecikmeli gelen meraklı bir çocuk" },
      ],
      scenes: [
        { id: id(), name: "Hurdalıkta uyanış" },
        { id: id(), name: "Kanal pazarı" },
        { id: id(), name: "Su altında kalmış eski istasyon" },
        { id: id(), name: "Fener kulesinde son teslimat" },
      ],
      ui:
        "Ekranda neredeyse hiç arayüz yok: pil seviyesi K-7'nin göğsündeki ışıktan, paketin durumu taşıma sesinden anlaşılır. Harita, K-7'nin ekranında açılan sade bir çizgi çizimidir.",
      goals:
        "Her teslimattan sonra oyuncu sakin ve meraklı hissetmeli. Hedef: ilk saatte üç farklı rota türünü öğretmek, oyunu acele ettirmeden bitirilebilir tutmak.",
      tech: { engine: "Unity", platforms: ["PC", "Console"], audience: "Mixed" },
    };
  }
  return {
    gameName: "Rain Courier",
    category: "adventure",
    categoryOther: "",
    vision:
      "In a harbor city where the rain never stops, you carry parcels as an old delivery robot. Care is rewarded, not speed: deliver each parcel dry and whole, get to know the people of the city and piece your own past back together. A calm, rain-soaked adventure of 4–6 hours.",
    mechanics:
      "- Route planning: pick the driest way across roofs, canals and tunnels.\n- Parcel care: every parcel has a weakness (water, shaking, cold); how you carry it changes the outcome.\n- Battery and umbrella: the battery runs down, the umbrella tears; repair and recharge at stops.\n- Conversations: talking to the people you deliver to opens new routes and pieces of the story.",
    story:
      "Courier robot K-7 wakes up in a scrapyard with its memory wiped. The city's last courier office takes it on. Each delivery reveals a little more: K-7 was part of a project built years ago to protect the city from a flood. In the final chapter K-7 chooses between its old mission and the bonds it has made since.",
    characters: [
      { id: id(), name: "K-7", role: "The old delivery robot the player controls" },
      { id: id(), name: "Nora", role: "Owner of the courier office, the engineer who repairs K-7" },
      { id: id(), name: "Pip", role: "A curious kid who is always waiting for a late parcel" },
    ],
    scenes: [
      { id: id(), name: "Waking up in the scrapyard" },
      { id: id(), name: "The canal market" },
      { id: id(), name: "The flooded old station" },
      { id: id(), name: "Last delivery at the lighthouse" },
    ],
    ui:
      "Almost no interface on screen: the battery shows as the light on K-7's chest, and the parcel's state as the sound it makes. The map is a plain line drawing that opens on K-7's display.",
    goals:
      "After every delivery the player should feel calm and curious. Goal: teach three kinds of route in the first hour and keep the game finishable without rushing.",
    tech: { engine: "Unity", platforms: ["PC", "Console"], audience: "Mixed" },
  };
}
