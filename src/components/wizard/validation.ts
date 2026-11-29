import type { GddState } from "@/lib/gddTypes";

export function validateStep(step: number, g: GddState): boolean {
  switch (step) {
    case 1:
      return g.gameName.trim().length > 0 && g.category !== "";
    case 2:
      return g.vision.trim().length > 0;
    case 3:
      return g.mechanics.trim().length > 0;
    case 4:
      return g.story.trim().length > 0;
    case 5:
      return g.characters.some((c) => c.name.trim() && c.role.trim());
    case 6:
      return g.scenes.some((s) => s.name.trim());
    case 7:
      return g.ui.trim().length > 0;
    case 8:
      return g.goals.trim().length > 0 && !!g.tech.engine && g.tech.platforms.length > 0 && !!g.tech.audience;
    case 9:
      return true;
    default:
      return true;
  }
}
