import type { CategoryId } from "./categories";
import type { GddState } from "./gddTypes";
import { cleanText } from "./textClean";

/** Longest own genre name ("Other" → "Name your genre"). */
export const CATEGORY_OTHER_MAX = 40;

/** One line of plain text: no control characters or line breaks, collapsed spaces, capped. */
export function cleanCategoryOther(v: unknown): string {
  if (typeof v !== "string") return "";
  return cleanText(v, true).replace(/\s+/g, " ").trimStart().slice(0, CATEGORY_OTHER_MAX);
}

type Genre = Pick<GddState, "category" | "categoryOther">;

/**
 * The genre as people read it: the category's name, or for "Other" the
 * user's own words (falling back to "Other"). Empty when none is chosen.
 */
export function genreLabel(g: Genre, categories: Record<CategoryId, string>): string {
  if (!g.category) return "";
  if (g.category === "other") return cleanCategoryOther(g.categoryOther).trim() || categories.other;
  return categories[g.category];
}

/** The genre for an AI prompt: the user's own words for "Other", else the category id. */
export function genreForAi(g: Genre): string {
  if (g.category === "other") return cleanCategoryOther(g.categoryOther).trim() || "other";
  return g.category || "other";
}
