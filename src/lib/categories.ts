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
  /** HSL components used by --accent-h/s/l */
  hsl: { h: number; s: number; l: number };
  emoji: string;
  references: string[];
  mechanics: { en: string; tr: string };
}

export const CATEGORIES: Record<CategoryId, CategoryDef> = {
  action: {
    id: "action",
    hsl: { h: 0, s: 84, l: 60 }, // #EF4444
    emoji: "🗡️",
    references: ["Elden Ring", "Dark Souls 3", "Sekiro", "Devil May Cry 5", "God of War"],
    mechanics: {
      en: "Combat combos, dodge/parry timing, stamina management, boss design",
      tr: "Kombo dövüş, kaçınma/savuşturma zamanlaması, dayanıklılık yönetimi, boss tasarımı",
    },
  },
  rpg: {
    id: "rpg",
    hsl: { h: 258, s: 90, l: 66 }, // #8B5CF6
    emoji: "🛡️",
    references: ["The Witcher 3", "Baldur's Gate 3", "Final Fantasy VII Remake", "Dragon's Dogma"],
    mechanics: {
      en: "Character progression, skill trees, branching dialogue, inventory & loot",
      tr: "Karakter ilerlemesi, yetenek ağacı, dallanan diyalog, envanter ve ganimet",
    },
  },
  puzzle: {
    id: "puzzle",
    hsl: { h: 189, s: 94, l: 43 }, // #06B6D4
    emoji: "🧩",
    references: ["Portal 2", "The Witness", "Tetris Effect", "Baba Is You"],
    mechanics: {
      en: "Logic puzzles, spatial reasoning, hint systems, difficulty curve",
      tr: "Mantık bulmacaları, uzamsal akıl yürütme, ipucu sistemi, zorluk eğrisi",
    },
  },
  strategy: {
    id: "strategy",
    hsl: { h: 38, s: 92, l: 50 }, // #F59E0B
    emoji: "♟️",
    references: ["Civilization VI", "StarCraft II", "XCOM 2", "Total War"],
    mechanics: {
      en: "Resource economy, unit balance, fog-of-war, turn/real-time pacing",
      tr: "Kaynak ekonomisi, birim dengesi, savaş sisi, tur/gerçek zaman ritmi",
    },
  },
  casual: {
    id: "casual",
    hsl: { h: 330, s: 81, l: 60 }, // #EC4899
    emoji: "🎲",
    references: ["Candy Crush", "Among Us", "Stardew Valley", "Unpacking"],
    mechanics: {
      en: "Short sessions, intuitive controls, daily rewards, social hooks",
      tr: "Kısa oturum, sezgisel kontrol, günlük ödüller, sosyal kancalar",
    },
  },
  adventure: {
    id: "adventure",
    hsl: { h: 158, s: 84, l: 39 }, // #10B981
    emoji: "🧭",
    references: ["The Legend of Zelda: BOTW", "Uncharted 4", "Tomb Raider", "Firewatch"],
    mechanics: {
      en: "Exploration, environmental storytelling, traversal, narrative pacing",
      tr: "Keşif, çevresel hikâye anlatımı, hareket, anlatı ritmi",
    },
  },
  horror: {
    id: "horror",
    hsl: { h: 0, s: 72, l: 48 }, // blood crimson: readable on dark UI, distinct from action
    emoji: "👻",
    references: ["Resident Evil 4", "Silent Hill 2", "Amnesia", "Dead Space"],
    mechanics: {
      en: "Atmosphere, scarce resources, jump-scare pacing, sanity systems",
      tr: "Atmosfer, kısıtlı kaynak, ani korku (jump scare) ritmi, akıl sağlığı sistemleri",
    },
  },
  simulation: {
    id: "simulation",
    hsl: { h: 217, s: 91, l: 60 }, // #3B82F6
    emoji: "🏗️",
    references: ["The Sims 4", "Cities: Skylines", "Flight Simulator", "Farming Simulator"],
    mechanics: {
      en: "Sandbox systems, economic loops, automation, emergent behavior",
      tr: "Serbest oyun (sandbox) sistemleri, ekonomik döngüler, otomasyon, kendiliğinden gelişen davranışlar",
    },
  },
  indie: {
    id: "indie",
    hsl: { h: 45, s: 96, l: 56 }, // #FBBF24
    emoji: "🎨",
    references: ["Hollow Knight", "Cuphead", "Hades", "Celeste"],
    mechanics: {
      en: "Tight movement, distinctive art direction, roguelite loops, replayability",
      tr: "Hassas ve akıcı hareket, özgün sanat yönetimi, roguelite döngü, tekrar oynanabilirlik",
    },
  },
  other: {
    id: "other",
    hsl: { h: 170, s: 42, l: 58 }, // soft teal-sage
    emoji: "🎮",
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
