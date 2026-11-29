import type { CategoryId } from "./categories";
import type { Lang } from "./i18n";
import { SUGGESTIONS_TR } from "./suggestionsTr";

export type SuggestionField = "vision" | "mechanics" | "story" | "ui" | "goals";

/**
 * Suggestion database keyed by field, then by CategoryId (+ a shared "all" bucket
 * that surfaces for every category). Expanded so offline fallback feels rich.
 */
export const SUGGESTIONS: Record<SuggestionField, Partial<Record<CategoryId | "all", string[]>>> = {
  vision: {
    all: [
      "replayability", "emotional impact", "accessible to newcomers", "memorable moments",
      "satisfying core loop", "distinctive identity", "fair challenge", "rewarding mastery",
    ],
    action: [
      "combat-focused", "fast-paced", "skill ceiling", "boss spectacle", "high tension",
      "fluid movement", "weighty impact", "stylish finishers", "arena duels", "cinematic kills",
      "adrenaline rush", "twitch reflexes", "power fantasy", "hard but fair", "kinetic flow",
    ],
    rpg: [
      "character progression", "branching narrative", "deep lore", "player choice", "party dynamics",
      "build crafting", "moral weight", "world reactivity", "companion bonds", "epic scale",
      "hidden secrets", "faction politics", "personal story", "open exploration", "legacy choices",
    ],
    puzzle: [
      "aha moments", "elegant rules", "mind-bending", "minimalist design", "calm pacing",
      "lateral thinking", "rule discovery", "satisfying clicks", "no time pressure", "zen flow",
      "logical depth", "emergent solutions", "single mechanic", "gradual mastery",
    ],
    strategy: [
      "deep tactics", "asymmetric factions", "long-term planning", "macro vs micro",
      "meaningful choices", "comeback potential", "high replayability", "emergent strategies",
      "balanced rock-paper-scissors", "resource scarcity", "diplomatic depth", "fog of war tension",
    ],
    casual: [
      "pick-up-and-play", "5-minute sessions", "satisfying loop", "social hooks",
      "low-commitment", "instant fun", "daily ritual", "cute aesthetic", "warm vibes",
      "thumb-friendly", "no tutorial needed", "shareable wins",
    ],
    adventure: [
      "world exploration", "environmental storytelling", "wonder & discovery", "cinematic moments",
      "rich atmosphere", "rewarding curiosity", "hidden places", "iconic landmarks",
      "personal journey", "myth and legend", "sense of scale", "quiet awe",
    ],
    horror: [
      "dread atmosphere", "vulnerability", "psychological tension", "isolation",
      "creeping unease", "unknown threats", "fragile protagonist", "ambient terror",
      "scarce resources", "unreliable reality", "body horror", "slow burn fear",
    ],
    simulation: [
      "sandbox freedom", "emergent stories", "systemic depth", "creative expression",
      "tinker-friendly", "long-term goals", "no fail state", "cozy productivity",
      "mod-friendly", "endless customization", "watch-and-tweak", "living world",
    ],
    indie: [
      "distinctive art", "personal narrative", "tight scope", "experimental loop",
      "auteur voice", "handcrafted feel", "short and dense", "single bold idea",
      "festival darling", "cult appeal", "genre subversion",
    ],
  },
  mechanics: {
    all: [
      "progression system", "feedback loops", "difficulty curve", "tutorial pacing",
      "save system", "accessibility toggles", "haptic feedback", "tight controls",
    ],
    action: [
      "dodge", "parry", "combo system", "stamina", "lock-on", "i-frames", "weapon variety",
      "counter attack", "perfect block", "aerial combos", "execution moves", "wall jump",
      "dash cancel", "rage mode", "bullet time", "elemental damage",
    ],
    rpg: [
      "skill tree", "loot tables", "dialogue choices", "inventory", "leveling", "crafting", "quest log",
      "reputation system", "class system", "talent points", "gear sets", "enchanting",
      "companion AI", "romance options", "fast travel", "side quests", "world map",
    ],
    puzzle: [
      "hint system", "undo/rewind", "level select", "physics rules", "rule introduction",
      "color matching", "pattern recognition", "spatial rotation", "block sliding",
      "gravity flip", "time loop", "mirror logic", "chain reactions", "no fail mode",
    ],
    strategy: [
      "fog of war", "resource economy", "tech tree", "unit counters", "turn limit",
      "supply lines", "diplomacy", "espionage", "terrain bonuses", "morale system",
      "production queue", "scouting", "alliance mechanics", "victory conditions",
    ],
    casual: [
      "daily challenges", "match-3", "energy meter", "leaderboards", "streak rewards",
      "tap mechanics", "swipe controls", "merge mechanic", "idle progression",
      "cosmetic unlocks", "friend gifts", "seasonal events",
    ],
    adventure: [
      "traversal", "puzzle gating", "collectibles", "fast travel", "companion AI",
      "climbing", "swimming", "grappling hook", "photo mode", "dialogue system",
      "stealth segments", "vehicle sections", "lore notes",
    ],
    horror: [
      "sanity meter", "limited inventory", "save scarcity", "hide & evade", "flashlight",
      "stamina sprint", "lock picking", "puzzle locks", "ammo scarcity", "noise system",
      "scripted scares", "dynamic AI director", "alternate endings",
    ],
    simulation: [
      "automation", "supply chains", "needs system", "weather cycles", "modding hooks",
      "day/night cycle", "economy simulation", "relationship system", "skill grinding",
      "blueprint sharing", "terraforming", "procedural generation", "trading",
    ],
    indie: [
      "roguelite run", "permadeath", "meta progression", "tight movement",
      "one-button controls", "asymmetric multiplayer", "shared screen", "twin-stick",
      "rhythm timing", "deck building", "narrative branching",
    ],
  },
  story: {
    all: [
      "protagonist arc", "central conflict", "thematic question", "mentor figure",
      "rival character", "moral ambiguity", "twist ending", "ensemble cast",
    ],
    action: [
      "revenge plot", "warrior's journey", "fall of an empire", "duel of fates",
      "underdog rise", "blood feud", "last stand", "tournament arc", "rescue mission",
      "betrayal by ally", "ancient enemy returns", "hero's redemption",
    ],
    rpg: [
      "chosen one trope", "moral dilemmas", "fractured kingdom", "ancient prophecy", "redemption arc",
      "lost heir", "dark lord rising", "world ending threat", "political intrigue",
      "found family", "forbidden love", "race against time", "memory loss hook",
    ],
    puzzle: [
      "abstract narrative", "diary fragments", "non-linear reveal", "silent protagonist",
      "dream logic", "unreliable narrator", "memory puzzle", "letter exchange",
      "scientist's notebook", "ghost story", "child's perspective",
    ],
    strategy: [
      "rise of a nation", "war of succession", "discovery era", "alliance betrayal",
      "founding myth", "civil war", "colonization tension", "religious schism",
      "trade empire", "cold war", "uneasy peace",
    ],
    casual: [
      "light-hearted", "cozy slice-of-life", "rom-com beats", "found family",
      "small town mystery", "summer vacation", "starting over", "running a shop",
      "pet companions", "festival season",
    ],
    adventure: [
      "coming of age", "lost civilization", "treasure hunt", "myth retelling",
      "first contact", "journey home", "exiled hero", "forbidden island",
      "sky kingdom", "underwater realm", "parallel world",
    ],
    horror: [
      "haunted location", "occult ritual", "missing loved one", "amnesia hook", "creeping corruption",
      "cursed object", "sleep paralysis", "doppelganger", "cosmic indifference",
      "small-town secret", "abandoned facility", "demonic pact",
    ],
    simulation: [
      "build a legacy", "family saga", "career climb", "settler origin",
      "rags to riches", "rebuilding ruins", "starting a farm", "running a city",
      "exploring a planet", "ancestral home",
    ],
    indie: [
      "personal memoir", "metaphorical journey", "surreal dreamscape",
      "grief processing", "queer love story", "immigrant experience",
      "mental health allegory", "anti-war fable", "anti-capitalist satire",
    ],
  },
  ui: {
    all: [
      "main menu", "pause menu", "settings", "tutorial overlay", "accessibility options",
      "colorblind modes", "subtitle controls", "input remapping", "save slot screen",
    ],
    action: [
      "health bar", "stamina bar", "combo counter", "damage numbers", "crosshair",
      "ammo counter", "ability cooldowns", "lock-on reticle", "hit markers", "kill feed",
      "boss health bar", "low-health vignette", "weapon wheel",
    ],
    rpg: [
      "inventory grid", "skill tree screen", "dialogue wheel", "quest tracker", "minimap",
      "character sheet", "world map", "journal", "compendium", "equipment paper-doll",
      "reputation panel", "crafting bench UI", "merchant screen",
    ],
    puzzle: [
      "level grid", "step counter", "undo button", "hint icon", "level select map",
      "progress stars", "timer (optional)", "color legend", "rule reminder tooltip",
    ],
    strategy: [
      "resource HUD", "minimap", "command panel", "tech tree screen", "build menu",
      "unit roster", "diplomacy screen", "production queue", "event log", "victory tracker",
    ],
    casual: [
      "energy meter", "daily reward popup", "shop screen", "leaderboard",
      "friends list", "gift inbox", "level select", "booster bar", "streak counter",
    ],
    adventure: [
      "compass", "objective marker", "photo mode", "journal", "lore codex",
      "fast travel map", "collectible tracker", "dialogue subtitles", "interaction prompts",
    ],
    horror: [
      "heartbeat indicator", "flashlight battery", "sanity overlay", "no HUD mode",
      "breath visualization", "wound indicator", "noise meter", "diary screen",
    ],
    simulation: [
      "build menu", "stats panel", "calendar", "notification feed", "tooltip-rich UI",
      "charts", "needs icons", "speed controls", "filter overlays", "blueprint mode",
    ],
    indie: [
      "diegetic UI", "minimal HUD", "hand-drawn icons", "no menus", "single-screen UI",
      "text-only interface", "ambient narration",
    ],
  },
  goals: {
    all: [
      "wishlist count", "review score 80+", "press coverage", "community size",
      "Discord members", "streamer pickup", "word of mouth", "post-launch updates",
    ],
    action: [
      "completion rate 40%+", "boss-defeat retention", "skill mastery curve",
      "speedrun community", "no-hit runs", "DLC attach rate", "average session 30min+",
    ],
    rpg: [
      "main story finish 30%+", "average playtime 25h+", "build diversity",
      "NG+ engagement", "mod adoption", "lore videos shared", "DLC attach rate",
    ],
    puzzle: [
      "puzzle solve rate", "session length 15min+", "spoiler-free hint usage",
      "level editor adoption", "community puzzles", "daily challenge streaks",
    ],
    strategy: [
      "match length 30–60min", "faction win-rate balance", "competitive ladder",
      "mod scene", "spectator interest", "tournament viability",
    ],
    casual: [
      "D1 retention 40%+", "D7 retention 20%+", "ARPDAU target", "viral coefficient",
      "install conversion 25%+", "ad watch rate", "IAP conversion",
    ],
    adventure: [
      "map completion 70%+", "narrative completion", "screenshot shares",
      "photo mode usage", "lore engagement", "achievement hunters",
    ],
    horror: [
      "scare moments per hour", "review sentiment", "no-rage-quit rate",
      "streamer reactions", "Let's Play coverage", "sequel demand",
    ],
    simulation: [
      "average session 45min+", "mod support adoption", "creator showcases",
      "long tail sales", "expansion adoption", "creative mode usage",
    ],
    indie: [
      "festival selection", "cult following", "speedrun community",
      "press darling", "awards consideration", "design talks",
    ],
  },
};

const lower = (s: string, lang: Lang) => s.toLocaleLowerCase(lang === "tr" ? "tr-TR" : "en-US");

const words = (s: string, lang: Lang) =>
  lower(s, lang)
    .split(/[^a-zçğıöşüâîû0-9]+/i)
    .filter((w) => w.length >= 3);

/** Two words match when one is a prefix of the other's first 4+ letters (Turkish suffixes). */
const related = (a: string, b: string) => {
  if (a === b) return true;
  const n = Math.min(a.length, b.length, 5);
  return n >= 4 && a.slice(0, n) === b.slice(0, n);
};

/** True when the text already contains the suggestion (so its chip can be hidden). */
export function textHas(text: string, suggestion: string, lang: Lang = "en"): boolean {
  return lower(text, lang).includes(lower(suggestion, lang));
}

/**
 * Appends a suggestion to the text as plain words: after a full stop it starts
 * a new sentence, otherwise it continues the list with a comma.
 */
export function insertSuggestion(value: string, suggestion: string, lang: Lang = "en"): string {
  const base = value.replace(/[ \t]+$/, "");
  if (base.trim().length === 0) return upperFirst(suggestion, lang);
  if (/\n$/.test(base)) return base + upperFirst(suggestion, lang);
  if (/[.!?…]$/.test(base)) return `${base} ${upperFirst(suggestion, lang)}`;
  if (/[,;:(-]$/.test(base)) return `${base} ${suggestion}`;
  return `${base}, ${suggestion}`;
}

const upperFirst = (s: string, lang: Lang) =>
  s.charAt(0).toLocaleUpperCase(lang === "tr" ? "tr-TR" : "en-US") + s.slice(1);

export interface SuggestionOptions {
  /** UI language; picks the Turkish or English list. */
  lang?: Lang;
  /** Text from the document's other answers; ranks related ideas higher. */
  context?: string;
  /** "Show others" page: 0 is the best matches, 1 the next set, and so on (wraps). */
  page?: number;
}

/**
 * Ranked suggestions for a field in the chosen language. Category-specific ideas
 * come before shared ones; words from what the user wrote in this field (and,
 * less strongly, elsewhere in the document) move related ideas up. Ideas the
 * text already contains, or that are in `exclude`, are left out.
 */
export function rankSuggestions(
  field: SuggestionField,
  category: CategoryId | "",
  input = "",
  exclude: string[] = [],
  opts: SuggestionOptions = {},
): string[] {
  const lang = opts.lang ?? "en";
  const db = lang === "tr" ? SUGGESTIONS_TR : SUGGESTIONS;
  const bucket = db[field] ?? {};
  const shared = bucket.all ?? [];
  const cat = category ? bucket[category as CategoryId] ?? [] : [];

  const pool: string[] = [];
  for (const s of [...cat, ...shared]) {
    if (!pool.includes(s) && !exclude.includes(s) && !textHas(input, s, lang)) pool.push(s);
  }

  const own = words(input, lang);
  const ctx = words(opts.context ?? "", lang);
  if (own.length === 0 && ctx.length === 0) return pool;

  const scored = pool.map((s, i) => {
    let score = 0;
    for (const w of words(s, lang)) {
      if (own.some((t) => related(t, w))) score += 2;
      else if (ctx.some((t) => related(t, w))) score += 1;
    }
    return { s, score, i };
  });
  scored.sort((a, b) => b.score - a.score || a.i - b.i);
  return scored.map((x) => x.s);
}

/** One page of `max` suggestions from `rankSuggestions` (see `page`). */
export function getSuggestions(
  field: SuggestionField,
  category: CategoryId | "",
  max = 5,
  input = "",
  exclude: string[] = [],
  opts: SuggestionOptions = {},
): string[] {
  return pageOf(rankSuggestions(field, category, input, exclude, opts), max, opts.page ?? 0);
}

/** Page `page` of `max` items, wrapping around so "Show others" never runs dry. */
export function pageOf<T>(list: T[], max: number, page: number): T[] {
  if (list.length <= max) return list.slice();
  const start = (page * max) % list.length;
  const out = list.slice(start, start + max);
  return out.length < max ? out.concat(list.slice(0, max - out.length)) : out;
}
