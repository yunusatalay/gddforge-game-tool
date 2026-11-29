import type { GddState } from "./gddTypes";

const TAG_RE = /\s*#\[([^\]]+)\]/g;

/** Turns the `#[idea]` chips the editor inserts into plain words. */
export function cleanTags(text: string): string {
  return text.replace(TAG_RE, (_, tag: string) => ` ${tag}`).trim();
}

/** The document as it should appear in a preview or an export: chip markup removed. */
export function forExport(gdd: GddState): GddState {
  return {
    ...gdd,
    vision: cleanTags(gdd.vision),
    mechanics: cleanTags(gdd.mechanics),
    story: cleanTags(gdd.story),
    ui: cleanTags(gdd.ui),
    goals: cleanTags(gdd.goals),
  };
}
