import type { GddState } from "@/lib/gddTypes";

/** What the rest of the document says, so suggestions for one field fit the others. */
export function docContext(gdd: GddState, own: "vision" | "mechanics" | "story" | "ui" | "goals"): string {
  const parts = (["vision", "mechanics", "story", "ui", "goals"] as const)
    .filter((k) => k !== own)
    .map((k) => gdd[k]);
  parts.push(gdd.characters.map((c) => `${c.name} ${c.role}`).join(" "));
  parts.push(gdd.scenes.map((s) => s.name).join(" "));
  return parts.join("\n").replace(/\s+/g, " ").trim();
}
