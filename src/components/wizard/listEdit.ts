/** Pure helpers for the character and scene lists (keyboard and paste editing). */

export { MAX_CHARACTERS, MAX_SCENES } from "@/lib/gddTypes";

const NUMBER_RE = /^\s*(\d+)\.\s+/;

/**
 * Non-empty, trimmed lines of a paste, without list markers. Bullets ("-",
 * "*", "•", "2)") always go. "2." goes only when the numbers are a list's own
 * count: 1, 2, 3 on every line, with different texts behind them. "1. Bölüm, 2. Bölüm" and
 * "2. Dünya Savaşı" keep theirs, where the number is part of the name.
 */
export function pastedLines(text: string): string[] {
  const lines = text
    .split(/\r?\n/)
    .slice(0, 500)
    .map((l) => l.slice(0, 1000).replace(/^\s*(?:[-*•–]|\d+\))\s+/, "").trim())
    .filter((l) => l.length > 0);
  const bare = lines.map((l) => l.replace(NUMBER_RE, "").trim());
  const counted = lines.length > 1 && lines.every((l, i) => Number(l.match(NUMBER_RE)?.[1]) === i + 1);
  return counted && new Set(bare).size === bare.length ? bare : lines;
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
