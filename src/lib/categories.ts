export type CategoryId =
  | "action"
  | "rpg"
  | "puzzle"
  | "strategy"
  | "casual"
  | "adventure"
  | "horror"
  | "simulation"
  | "indie"
  | "other";

export interface CategoryDef {
  id: CategoryId;
  references: string[];
  mechanics: { en: string; tr: string };
}

export const CATEGORIES: Record<CategoryId, CategoryDef> = {
  action: {
    id: "action",
    references: ["Elden Ring", "Dark Souls 3", "Sekiro", "Devil May Cry 5", "God of War"],
    mechanics: {
      en: "Combat combos, dodge/parry timing, stamina management, boss design",
      tr: "Kombo dövüş, kaçınma/savuşturma zamanlaması, dayanıklılık yönetimi, boss tasarımı",
    },
  },
  rpg: {
    id: "rpg",
    references: ["The Witcher 3", "Baldur's Gate 3", "Final Fantasy VII Remake", "Dragon's Dogma"],
    mechanics: {
      en: "Character progression, skill trees, branching dialogue, inventory & loot",
      tr: "Karakter ilerlemesi, yetenek ağacı, dallanan diyalog, envanter ve ganimet",
    },
  },
  puzzle: {
    id: "puzzle",
    references: ["Portal 2", "The Witness", "Tetris Effect", "Baba Is You"],
    mechanics: {
      en: "Logic puzzles, spatial reasoning, hint systems, difficulty curve",
      tr: "Mantık bulmacaları, uzamsal akıl yürütme, ipucu sistemi, zorluk eğrisi",
    },
  },
  strategy: {
    id: "strategy",
    references: ["Civilization VI", "StarCraft II", "XCOM 2", "Total War"],
    mechanics: {
      en: "Resource economy, unit balance, fog-of-war, turn/real-time pacing",
      tr: "Kaynak ekonomisi, birim dengesi, savaş sisi, tur/gerçek zaman ritmi",
    },
  },
  casual: {
    id: "casual",
    references: ["Candy Crush", "Among Us", "Stardew Valley", "Unpacking"],
    mechanics: {
      en: "Short sessions, intuitive controls, daily rewards, social hooks",
      tr: "Kısa oturum, sezgisel kontrol, günlük ödüller, sosyal kancalar",
    },
  },
  adventure: {
    id: "adventure",
    references: ["The Legend of Zelda: BOTW", "Uncharted 4", "Tomb Raider", "Firewatch"],
    mechanics: {
      en: "Exploration, environmental storytelling, traversal, narrative pacing",
      tr: "Keşif, çevresel hikâye anlatımı, hareket, anlatı ritmi",
    },
  },
  horror: {
    id: "horror",
    references: ["Resident Evil 4", "Silent Hill 2", "Amnesia", "Dead Space"],
    mechanics: {
      en: "Atmosphere, scarce resources, jump-scare pacing, sanity systems",
      tr: "Atmosfer, kısıtlı kaynak, ani korku (jump scare) ritmi, akıl sağlığı sistemleri",
    },
  },
  simulation: {
    id: "simulation",
    references: ["The Sims 4", "Cities: Skylines", "Flight Simulator", "Farming Simulator"],
    mechanics: {
      en: "Sandbox systems, economic loops, automation, emergent behavior",
      tr: "Serbest oyun (sandbox) sistemleri, ekonomik döngüler, otomasyon, kendiliğinden gelişen davranışlar",
    },
  },
  indie: {
    id: "indie",
    references: ["Hollow Knight", "Cuphead", "Hades", "Celeste"],
    mechanics: {
      en: "Tight movement, distinctive art direction, roguelite loops, replayability",
      tr: "Hassas ve akıcı hareket, özgün sanat yönetimi, roguelite döngü, tekrar oynanabilirlik",
    },
  },
  other: {
    id: "other",
    references: [],
    mechanics: {
      en: "Define your unique gameplay loop and what makes it special.",
      tr: "Kendi özgün oynanış döngünü ve onu özel kılan şeyi tanımla.",
    },
  },
};

export const CATEGORY_ORDER: CategoryId[] = [
  "action",
  "rpg",
  "puzzle",
  "strategy",
  "casual",
  "adventure",
  "horror",
  "simulation",
  "indie",
  "other",
];
