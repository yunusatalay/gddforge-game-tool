import { GddState } from "./gddTypes";
import { cleanCategoryOther } from "./genre";
import { Lang } from "./i18n";
import { AiError, completeJson, parseJsonResult } from "./ai/client";

export interface ChatMsg { role: "user" | "assistant"; content: string }

export interface ChatResponse {
  reply: string;
  updates: Partial<{
    gameName: string;
    category: GddState["category"];
    categoryOther: string;
    vision: string;
    mechanics: string;
    story: string;
    characters: Array<{ name: string; role: string }>;
    scenes: Array<{ name: string }>;
    ui: string;
    goals: string;
  }>;
  done: boolean;
}

export type ChatModeErrorKind = "not_configured" | "offline" | "exhausted" | "network" | "unknown";

export class ChatModeError extends Error {
  kind: ChatModeErrorKind;
  constructor(kind: ChatModeErrorKind, message?: string) {
    super(message || kind);
    this.kind = kind;
  }
}

const VALID_CATEGORIES = new Set([
  "action", "rpg", "puzzle", "strategy", "casual",
  "adventure", "horror", "simulation", "indie", "other",
]);

const s = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max).trim() : "");

/**
 * Caps and filters model-produced (or snapshot) GDD fields. Model output is
 * untrusted: only known fields of the right type and size survive.
 */
export function sanitizeUpdates(raw: unknown): ChatResponse["updates"] {
  if (!raw || typeof raw !== "object") return {};
  const r = raw as Record<string, unknown>;
  const out: ChatResponse["updates"] = {};

  if (typeof r.gameName === "string" && r.gameName.trim()) out.gameName = s(r.gameName, 80);
  if (typeof r.category === "string" && VALID_CATEGORIES.has(r.category)) {
    out.category = r.category as GddState["category"];
  }
  if (typeof r.categoryOther === "string" && r.categoryOther.trim()) {
    out.categoryOther = cleanCategoryOther(r.categoryOther).trim();
  }
  for (const k of ["vision", "mechanics", "story", "ui", "goals"] as const) {
    if (typeof r[k] === "string" && (r[k] as string).trim()) out[k] = s(r[k], 4000);
  }
  if (Array.isArray(r.characters)) {
    const chars = r.characters
      .slice(0, 5)
      .map((c) => ({
        name: s((c as Record<string, unknown>)?.name, 80),
        role: s((c as Record<string, unknown>)?.role, 80),
      }))
      .filter((c) => c.name || c.role);
    if (chars.length) out.characters = chars;
  }
  if (Array.isArray(r.scenes)) {
    const scs = r.scenes
      .slice(0, 10)
      .map((c) => ({ name: s((c as Record<string, unknown>)?.name, 100) }))
      .filter((x) => x.name);
    if (scs.length) out.scenes = scs;
  }
  return out;
}

function systemPrompt(language: Lang, snapshot: string): string {
  const langName = language === "tr" ? "Türkçe" : "English";
  if (language === "tr") {
    return `Sen GDDForge'un sohbet asistanısın. Kullanıcıyla sohbet ederek oyun fikrini netleştiriyor ve onunla bir GDD (Oyun Tasarım Belgesi) inşa ediyorsun.

Görevin her turda:
1) Kullanıcının cevabından oyun bilgisi çıkar (gameName, category, vision, mechanics, story, characters, scenes, ui, goals).
2) Eksik kalan bir alan hakkında bir sonraki açık, kısa soruyu sor. Sırayı esnetebilirsin ama hepsini tamamlamayı hedefle.
3) Doğal, sıcak, kısa konuş (en fazla 3 cümle). Kullanıcının söylediğine kısa bir geri besleme ver, sonra yeni soruyu sor.

Kategoriler sadece şunlar olabilir: action, rpg, puzzle, strategy, casual, adventure, horror, simulation, indie, other. Oyun bunlardan birine uymuyorsa "category": "other" ver ve türü "categoryOther" içine kısaca yaz (en fazla 40 karakter).
Cevap her zaman **sadece** şu JSON şemasında olmalı (markdown yok, açıklama yok):

{"reply": "asistan mesajı", "updates": {"gameName":"...","category":"rpg","vision":"...","mechanics":"...","story":"...","characters":[{"name":"...","role":"..."}],"scenes":[{"name":"..."}],"ui":"...","goals":"..."}, "done": false}

- "updates" içinde sadece bu turda yeni veya değişen alanları döndür. Hiçbir şey çıkmadıysa boş obje ({}) gönder.
- characters/scenes verirken **tüm listeyi** ver (mevcut + yeniler), maks. 5 karakter / 10 sahne.
- Tüm zorunlu alanlar (vision, mechanics, story, characters, scenes, ui, goals + gameName + category) makul biçimde dolduysa "done": true yap ve "reply" içinde kısa bir özet sun.
- "reply" her zaman ${langName} olmalı.
- Kullanıcıya "sen" diye hitap et; "siz" kullanma.

Mevcut GDD durumu: ${snapshot}`;
  }
  return `You are the GDDForge chat assistant. You chat with the user to clarify their game idea and co-build a GDD (Game Design Document).

Your job each turn:
1) Extract any game info from the user's reply (gameName, category, vision, mechanics, story, characters, scenes, ui, goals).
2) Ask the next short, focused question about a missing area. You can flex the order but aim to cover everything.
3) Keep it warm, natural, and short (max 3 sentences). Briefly reflect what the user said, then ask the next question.

Category must be one of: action, rpg, puzzle, strategy, casual, adventure, horror, simulation, indie, other. If the game fits none of them, use "category": "other" and name the genre briefly in "categoryOther" (max 40 characters).
Your response MUST be a single JSON object (no markdown, no commentary):

{"reply":"assistant message","updates":{"gameName":"...","category":"rpg","vision":"...","mechanics":"...","story":"...","characters":[{"name":"...","role":"..."}],"scenes":[{"name":"..."}],"ui":"...","goals":"..."},"done":false}

- "updates" should only include fields that are new or changed this turn. Return {} if nothing extracted.
- When returning characters/scenes, return the **full list** (existing + new), max 5 characters / 10 scenes.
- When all required fields (vision, mechanics, story, characters, scenes, ui, goals + gameName + category) are reasonably filled, set "done": true and put a short recap in "reply".
- "reply" must be in ${langName}.

Current GDD snapshot: ${snapshot}`;
}

/** Turns a raw completion into a safe chat turn. Exported for tests. */
export function parseChatTurn(data: unknown): ChatResponse {
  const parsed = parseJsonResult(data) ?? {};
  return {
    reply: typeof parsed.reply === "string" ? parsed.reply.slice(0, 2000) : "",
    updates: sanitizeUpdates(parsed.updates),
    done: parsed.done === true,
  };
}

export async function sendChatTurn(params: {
  messages: ChatMsg[];
  gdd: GddState;
  language: Lang;
  signal?: AbortSignal;
}): Promise<ChatResponse> {
  const snapshot = JSON.stringify(
    sanitizeUpdates({
      gameName: params.gdd.gameName,
      category: params.gdd.category,
      categoryOther: params.gdd.category === "other" ? params.gdd.categoryOther : "",
      vision: params.gdd.vision,
      mechanics: params.gdd.mechanics,
      story: params.gdd.story,
      characters: params.gdd.characters.map((c) => ({ name: c.name, role: c.role })),
      scenes: params.gdd.scenes.map((x) => ({ name: x.name })),
      ui: params.gdd.ui,
      goals: params.gdd.goals,
    }),
  );
  const messages = params.messages
    .slice(-20)
    .map((m) => ({ role: m.role, content: String(m.content || "").slice(0, 4000) }));

  let data: unknown;
  try {
    data = await completeJson(
      {
        max_tokens: 4000,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: systemPrompt(params.language, snapshot) }, ...messages],
      },
      { signal: params.signal },
    );
  } catch (e) {
    if (e instanceof AiError) {
      if (e.kind === "aborted") throw new DOMException("aborted", "AbortError");
      if (e.kind === "not_configured" || e.kind === "offline" || e.kind === "exhausted") {
        throw new ChatModeError(e.kind);
      }
    }
    throw new ChatModeError("unknown");
  }

  const turn = parseChatTurn(data);
  if (!turn.reply && Object.keys(turn.updates).length === 0) {
    throw new ChatModeError("unknown", "empty chat reply");
  }
  return turn;
}

/** Apply sanitized updates to a GddState, preserving array IDs where possible. */
export function applyUpdates(prev: GddState, updates: ChatResponse["updates"]): GddState {
  const next: GddState = { ...prev };
  if (updates.gameName !== undefined) next.gameName = updates.gameName;
  if (updates.category !== undefined) next.category = updates.category;
  if (updates.categoryOther !== undefined) next.categoryOther = updates.categoryOther;
  if (updates.vision !== undefined) next.vision = updates.vision;
  if (updates.mechanics !== undefined) next.mechanics = updates.mechanics;
  if (updates.story !== undefined) next.story = updates.story;
  if (updates.ui !== undefined) next.ui = updates.ui;
  if (updates.goals !== undefined) next.goals = updates.goals;

  if (updates.characters && updates.characters.length) {
    next.characters = updates.characters.map((c, i) => ({
      id: prev.characters[i]?.id ?? crypto.randomUUID(),
      name: c.name || "",
      role: c.role || "",
    }));
  }
  if (updates.scenes && updates.scenes.length) {
    next.scenes = updates.scenes.map((s, i) => ({
      id: prev.scenes[i]?.id ?? crypto.randomUUID(),
      name: s.name || "",
    }));
  }
  return next;
}

// Saved chat

const CHAT_KEY = "gddforge:chat:v1";
// Old storage key, still read so saved conversations carry over.
const LEGACY_CHAT_KEY = "gddforge:brainstorm:v1";
const MAX_SAVED_MSGS = 60;
const MAX_SAVED_CHARS = 4000;

export interface SavedChat {
  messages: ChatMsg[];
  done: boolean;
}

/**
 * The chat conversation saved in this browser, validated, or null.
 * With a document id, a chat saved for another document is ignored.
 */
export function loadChat(docId?: string): SavedChat | null {
  try {
    const raw = JSON.parse(window.localStorage.getItem(CHAT_KEY) ?? window.localStorage.getItem(LEGACY_CHAT_KEY) ?? "null");
    if (!raw || !Array.isArray(raw.messages)) return null;
    if (docId && typeof raw.docId === "string" && raw.docId !== docId) return null;
    const messages: ChatMsg[] = [];
    for (const m of raw.messages.slice(-MAX_SAVED_MSGS)) {
      if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") continue;
      const content = m.content.slice(0, MAX_SAVED_CHARS);
      if (content.trim()) messages.push({ role: m.role, content });
    }
    return messages.length ? { messages, done: raw.done === true } : null;
  } catch {
    return null;
  }
}

export function saveChat(chat: SavedChat, docId?: string): void {
  try {
    const messages = chat.messages
      .slice(-MAX_SAVED_MSGS)
      .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_SAVED_CHARS) }));
    window.localStorage.setItem(CHAT_KEY, JSON.stringify({ messages, done: chat.done, docId }));
  } catch {
    /* quota or private mode: the chat just won't survive a reload */
  }
}

export function clearChat(): void {
  try {
    window.localStorage.removeItem(CHAT_KEY);
    window.localStorage.removeItem(LEGACY_CHAT_KEY);
  } catch {
    /* ignore */
  }
}
