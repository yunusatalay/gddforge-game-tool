/** Pure helpers for the character and scene lists (keyboard and paste editing). */

export { MAX_CHARACTERS, MAX_SCENES } from "@/lib/gddTypes";

/** Non-empty, trimmed lines of a paste; list markers ("-", "*", "1.", "2)") dropped. */
export function pastedLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-*•–]|\d+[.)])\s+/, "").trim())
    .filter((l) => l.length > 0);
}

/** "Mira - courier" / "Mira: courier" / "Mira, courier" / tab-separated → name and role. */
export function parseCharacterLine(line: string): { name: string; role: string } {
  const m = line.match(/^(.+?)\s*(?:\t|\s[-–—]\s|:\s*|,\s*)(.+)$/);
  if (!m) return { name: line.trim(), role: "" };
  return { name: m[1].trim(), role: m[2].trim() };
}

/**
 * Puts `items` into `list` at `index`, replacing the row there when it is empty,
 * and stops at `max` rows. Returns the new list and the index of the last row written.
 */
export function insertRows<T>(
  list: T[],
  index: number,
  items: T[],
  max: number,
  isEmpty: (row: T) => boolean,
): { list: T[]; last: number } {
  const next = list.slice();
  let at = index;
  if (at < next.length && isEmpty(next[at])) next.splice(at, 1);
  else at += 1;
  const room = Math.max(0, max - next.length);
  const take = items.slice(0, room);
  next.splice(at, 0, ...take);
  return { list: next, last: take.length > 0 ? at + take.length - 1 : Math.min(index, next.length - 1) };
}
