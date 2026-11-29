import { GddState } from "./gddTypes";

export type FieldKey =
  | "gameName" | "category" | "vision" | "mechanics"
  | "story" | "characters" | "scenes" | "ui" | "goals";

const FIELDS: FieldKey[] = [
  "gameName", "category", "vision", "mechanics",
  "story", "characters", "scenes", "ui", "goals",
];

export function isFilled(g: GddState, k: FieldKey): boolean {
  switch (k) {
    case "gameName": return g.gameName.trim().length > 0;
    case "category": return g.category !== "";
    case "vision":   return g.vision.trim().length > 0;
    case "mechanics":return g.mechanics.trim().length > 0;
    case "story":    return g.story.trim().length > 0;
    case "ui":       return g.ui.trim().length > 0;
    case "goals":    return g.goals.trim().length > 0;
    case "characters": return g.characters.some((c) => c.name.trim() || c.role.trim());
    case "scenes":     return g.scenes.some((s) => s.name.trim());
  }
}

export function calculateProgress(g: GddState): number {
  const filled = FIELDS.filter((k) => isFilled(g, k)).length;
  return Math.round((filled / FIELDS.length) * 100);
}

export function filledCount(g: GddState): number {
  return FIELDS.filter((k) => isFilled(g, k)).length;
}
