import { PRESETS, presetLabel } from "./providers";
import { EVENT, ProviderConfig, cleanKey, isLocalUrl, isSafeBaseUrl, usableProviders } from "./settings";
import { cspAllows } from "./csp";

/**
 * Browser-side router over the user's AI connections.
 *
 * Connections are tried in the user's order. When one fails in a way that
 * another might not (rate limit, quota, outage, bad key, unreachable), it is
 * put on a cooldown and the next one is tried. Callers fall back to offline
 * content when every connection is cooling down.
 */

export type AiErrorKind =
  | "not_configured" // no usable connection in settings
  | "offline"        // the browser says it is offline
  | "exhausted"      // the connections are at a rate or quota limit
  | "rejected"       // the key, the model or an account setting stands in the way; waiting won't help
  | "local_model"    // the server on this computer doesn't have the model
  | "too_long"       // the document and chat don't fit the model
  | "server"         // the provider answered with a fault of its own
  | "timeout"        // no answer in time
  | "unreachable"    // no connection could be reached at all (down, blocked, CORS)
  | "aborted"        // the caller cancelled
  | "bad_response";  // a provider answered, but not with anything usable

export class AiError extends Error {
  kind: AiErrorKind;
  /** Earliest time (ms epoch) a connection comes off cooldown, if known. */
  retryAt?: number;
  /** What went wrong on the last connection tried. */
  reason?: FailureReason;
  constructor(kind: AiErrorKind, message?: string, retryAt?: number, reason?: FailureReason) {
    super(message || kind);
    this.kind = kind;
    this.retryAt = retryAt;
    this.reason = reason;
  }
}

/** What the UI can say about a failed request (see `aiErrorText`). */
export type AiProblem = Exclude<AiErrorKind, "aborted" | "bad_response"> | "cut_off" | "unknown";

export function problemOf(e: unknown): AiProblem {
  return e instanceof AiError && e.kind !== "aborted" && e.kind !== "bad_response" ? e.kind : "unknown";
}

export type CooldownReason = "rate_limited" | "quota" | "auth" | "model" | "local_model" | "policy" | "server" | "timeout" | "network";
/** The last two are about this one request, so they don't pause the connection. */
type FailureReason = CooldownReason | "too_long" | "refused";
/** May be over any moment: when nothing else is left, these are tried again instead of refusing. */
const PASSING: ReadonlySet<string> = new Set<CooldownReason>(["server", "timeout", "network", "policy", "local_model"]);

interface Cooldown {
  until: number;
  reason: CooldownReason;
}

const COOLDOWN_KEY = "gddforge:ai:cooldown";
/** Upper bounds on what a provider can send back. */
const MAX_RESPONSE_CHARS = 200_000;
/** Text the model may stream back (content only, not the SSE envelopes). */
const MAX_STREAM_CHARS = 60_000;
/** Raw bytes on the wire; each token arrives in a ~300-byte JSON envelope. */
const MAX_STREAM_BYTES = 4_000_000;
const MAX_STREAM_MS = 3 * 60 * 1000;
/** A provider that stops sending mid-answer is given up on after this long. */
export const IDLE_MS = 30_000;
/** A model on this computer may first have to load, and then answers slowly. */
const LOCAL_TIMEOUT_MS = 5 * 60 * 1000;
/** Time limits for reading an answer from this connection; a computer's own model may be slow. */
export const readLimits = (p: ProviderConfig) =>
  isLocalUrl(p.baseUrl) ? { idleMs: LOCAL_TIMEOUT_MS, maxMs: 4 * LOCAL_TIMEOUT_MS } : {};
const SEC = 1000;
const MIN = 60 * SEC;
const MAX_COOLDOWN = 60 * MIN;

const DEFAULT_COOLDOWN: Record<CooldownReason, number> = {
  rate_limited: 1 * MIN,
  quota: 60 * MIN,
  auth: 60 * MIN,
  model: 60 * MIN,
  local_model: 1 * MIN,
  policy: 1 * MIN,
  server: 30 * SEC,
  timeout: 1 * MIN,
  network: 1 * MIN,
};

// Cooldowns

function session(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

function readCooldowns(): Record<string, Cooldown> {
  // A prototype-less map, so ids like "__proto__" or "constructor" are plain keys.
  const out: Record<string, Cooldown> = Object.create(null);
  try {
    const raw = JSON.parse(session()?.getItem(COOLDOWN_KEY) || "{}");
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      for (const [id, c] of Object.entries(raw as Record<string, Cooldown>)) {
        if (c && typeof c.until === "number" && typeof c.reason === "string") out[id] = c;
      }
    }
  } catch {
    /* corrupt entry: no cooldowns */
  }
  return out;
}

function writeCooldowns(c: Record<string, Cooldown>) {
  try {
    session()?.setItem(COOLDOWN_KEY, JSON.stringify(c));
    // The AI pill names the connection in use, which a cooldown changes.
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* ignore */
  }
}

/**
 * The name of the connection the next request goes to: the first usable one
 * that isn't cooling down (the first usable one if all are), or null when no
 * AI is set up.
 * shortcut: an expired cooldown fires no event, so the name updates on the next render.
 */
export function activeProviderLabel(lang: "tr" | "en"): string | null {
  const ps = usableProviders();
  const p = ps.find((x) => !getCooldown(x.id)) ?? ps[0];
  return p ? presetLabel(p.preset, lang) : null;
}

export function getCooldown(id: string, now = Date.now()): Cooldown | null {
  const c = readCooldowns()[id];
  return c && typeof c.until === "number" && c.until > now ? c : null;
}

function setCooldown(id: string, reason: CooldownReason, ms?: number) {
  const all = readCooldowns();
  const wait = Math.min(Math.max(ms ?? DEFAULT_COOLDOWN[reason], SEC), MAX_COOLDOWN);
  all[id] = { until: Date.now() + wait, reason };
  writeCooldowns(all);
}

export function clearCooldown(id?: string) {
  if (!id) return writeCooldowns({});
  const all = readCooldowns();
  delete all[id];
  writeCooldowns(all);
}

/**
 * How long a 429 asks us to wait. `Retry-After` is not a CORS-safelisted
 * header, so browsers often hide it; Gemini also puts a `retryDelay` like
 * "17s" in the error body, which is readable.
 */
export function retryDelayMs(headers: Headers | null, bodyText: string): number | undefined {
  const h = headers?.get("retry-after");
  if (h) {
    const secs = Number(h);
    if (Number.isFinite(secs) && secs > 0) return secs * SEC;
    const date = Date.parse(h);
    if (!Number.isNaN(date)) return Math.max(date - Date.now(), SEC);
  }
  const m = bodyText.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/);
  if (m) return Math.ceil(Number(m[1])) * SEC;
  return undefined;
}

/** A 429 that means "out of quota for the day", not "slow down". */
function looksLikeDailyQuota(bodyText: string): boolean {
  return /per[\s_-]?day|daily|free[-_ ]models[-_ ]per[-_ ]day|insufficient[_ ]quota/i.test(bodyText);
}

/** A 400 that is really "your key is wrong" (Gemini: "Please pass a valid API key"). */
function looksLikeBadKey(bodyText: string): boolean {
  return /api[_ ]?key[_ ]?invalid|valid api key|invalid (?:api|auth) key|incorrect api key/i.test(bodyText);
}

/** The model can't call tools (Ollama answers 400, OpenRouter 404). The prompts also ask for plain JSON. */
function looksLikeNoTools(bodyText: string): boolean {
  return /not support tools?\b|support tool use/i.test(bodyText);
}

// Requests

type Body = Record<string, unknown>;

export interface CompletionOptions {
  signal?: AbortSignal;
  /** Per-attempt time limit until response headers arrive. */
  timeoutMs?: number;
  /** Restrict to these connections (used by the settings "test" button). */
  only?: ProviderConfig[];
  /** Ignore cooldowns (used by the settings "test" button). */
  ignoreCooldown?: boolean;
  /**
   * A background request (automatic suggestions): failures don't pause the
   * connection, so they never block what the user asked for themselves.
   */
  background?: boolean;
}

export interface CompletionResult {
  response: Response;
  provider: ProviderConfig;
}

function isOnline(): boolean {
  try {
    return typeof navigator === "undefined" || navigator.onLine !== false;
  } catch {
    return true;
  }
}

function endpoint(p: ProviderConfig, path: string): string {
  return `${p.baseUrl.replace(/\/+$/, "")}${path}`;
}

function headersFor(p: ProviderConfig): Record<string, string> {
  const h: Record<string, string> = {
    "Content-Type": "application/json",
    ...(PRESETS[p.preset].headers ?? {}),
  };
  const key = cleanKey(p.apiKey);
  if (key) h.Authorization = `Bearer ${key}`;
  return h;
}

function payloadFor(p: ProviderConfig, body: Body): Body {
  const { reasoningEffort: effort, reasoningModels } = PRESETS[p.preset];
  const reasons = effort && (!reasoningModels || reasoningModels.test(p.model));
  return { ...body, model: p.model, ...(reasons ? { reasoning_effort: effort } : {}) };
}

/** The request without the options this server refused, or null when there is nothing to drop. */
function relaxed(payload: Body, noTools: boolean): Body | null {
  const r: Body = { ...payload };
  let changed = false;
  if (noTools && "tools" in r) { delete r.tools; delete r.tool_choice; changed = true; }
  if (typeof r.tool_choice === "object") { r.tool_choice = "auto"; changed = true; }
  if ("response_format" in r) { delete r.response_format; changed = true; }
  if ("reasoning_effort" in r) { delete r.reasoning_effort; changed = true; }
  return changed ? r : null;
}

/** Our own time limit ran out, as opposed to a server that can't be reached. */
class TimeLimit extends Error {}

async function send(
  p: ProviderConfig,
  payload: Body,
  signal: AbortSignal | undefined,
  timeoutMs: number,
): Promise<Response> {
  const ctrl = new AbortController();
  // The caller's signal stays linked after the headers arrive: cancelling
  // must also stop the body that is still being read.
  if (signal?.aborted) ctrl.abort();
  else signal?.addEventListener("abort", () => ctrl.abort(), { once: true });
  let late = false;
  const timer = setTimeout(() => {
    late = true;
    ctrl.abort();
  }, isLocalUrl(p.baseUrl) ? Math.max(timeoutMs, LOCAL_TIMEOUT_MS) : timeoutMs);
  try {
    return await fetch(endpoint(p, "/chat/completions"), {
      method: "POST",
      headers: headersFor(p),
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });
  } catch (e) {
    throw late ? new TimeLimit() : e;
  } finally {
    clearTimeout(timer);
  }
}

/** One `reader.read()` that rejects on abort or when the provider goes quiet. */
function readChunk(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  signal: AbortSignal | undefined,
  idleMs: number,
): Promise<ReadableStreamReadResult<Uint8Array>> {
  if (signal?.aborted) return Promise.reject(new AiError("aborted"));
  return new Promise((resolve, reject) => {
    const finish = (fn: () => void) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      fn();
    };
    const onAbort = () => finish(() => reject(new AiError("aborted")));
    const timer = setTimeout(() => finish(() => reject(new AiError("timeout", "provider went quiet"))), idleMs);
    signal?.addEventListener("abort", onAbort, { once: true });
    reader.read().then(
      (r) => finish(() => resolve(r)),
      (e) => finish(() => reject(signal?.aborted ? new AiError("aborted") : e)),
    );
  });
}

/**
 * Reads a response body as text without trusting the provider: stops at
 * `maxChars`, gives up when nothing arrives for `idleMs` or the whole body
 * takes longer than `maxMs`, and stops when `signal` aborts. With `truncate`,
 * an oversized body is cut instead of rejected.
 */
export async function readBodyText(
  res: Response,
  opts: { maxChars: number; signal?: AbortSignal; idleMs?: number; maxMs?: number; truncate?: boolean },
): Promise<string> {
  const { maxChars, signal, idleMs = IDLE_MS, maxMs = MAX_STREAM_MS, truncate = false } = opts;
  if (!res.body) return "";
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  // A byte now and then resets the idle timer; the deadline is what stops a
  // body that trickles in forever.
  const deadline = Date.now() + maxMs;
  try {
    for (;;) {
      const left = deadline - Date.now();
      if (left <= 0) throw new AiError("timeout", "response took too long");
      const { done, value } = await readChunk(reader, signal, Math.min(idleMs, left));
      if (done) break;
      text += decoder.decode(value, { stream: true });
      if (text.length > maxChars) {
        await reader.cancel().catch(() => {});
        if (truncate) return text.slice(0, maxChars);
        throw new AiError("bad_response", "response too large");
      }
    }
    return text + decoder.decode();
  } catch (e) {
    await reader.cancel().catch(() => {});
    throw e;
  }
}

async function safeText(res: Response, signal?: AbortSignal): Promise<string> {
  try {
    return await readBodyText(res, { maxChars: 4000, signal, idleMs: 10_000, truncate: true });
  } catch {
    return "";
  }
}

/** Why a request failed, from its status and error text. */
function failureReason(status: number, text: string): FailureReason {
  if (status === 429) return looksLikeDailyQuota(text) ? "quota" : "rate_limited";
  if (status === 402) return "quota";
  if (status === 401 || (status === 400 && looksLikeBadKey(text))) return "auth";
  if (status === 403) {
    // OpenRouter also answers 403 for a flagged message and a used-up budget.
    if (/moderat|flagged/i.test(text)) return "refused";
    return /limit exceeded|budget/i.test(text) ? "quota" : "auth";
  }
  // OpenRouter: the account's privacy settings rule out every free model.
  if (status === 404) return /data policy|privacy/i.test(text) ? "policy" : "model";
  if (status === 413 || (status === 400 && /context.?(?:length|window)|maximum context|too (?:long|large)/i.test(text))) return "too_long";
  if (status === 408) return "timeout";
  return status >= 500 ? "server" : "refused";
}

/** The error in a 200 answer, if any: OpenRouter reports faults during generation that way. */
function errorInBody(text: string): { status: number; text: string } | null {
  let error: unknown;
  try {
    const data = JSON.parse(text);
    error = data?.error ?? data?.choices?.[0]?.error;
  } catch {
    return null;
  }
  if (!error) return null;
  const code = Number((error as { code?: unknown }).code);
  return { status: code >= 400 && code < 600 ? code : 502, text: JSON.stringify(error).slice(0, 4000) };
}

/** The kind to report when connections failed for these reasons: what the user can act on comes first. */
function kindOf(reasons: ReadonlySet<FailureReason>): AiErrorKind {
  if (reasons.has("rate_limited") || reasons.has("quota")) return "exhausted";
  if (reasons.has("auth") || reasons.has("model") || reasons.has("policy")) return "rejected";
  if (reasons.has("local_model")) return "local_model";
  if (reasons.has("too_long")) return "too_long";
  if (reasons.has("server")) return "server";
  if (reasons.has("timeout")) return "timeout";
  return reasons.has("network") ? "unreachable" : "bad_response";
}

/**
 * Sends a chat-completions request through the first connection that works.
 * Throws AiError when none does. With `stream: true` in the body the caller
 * reads `response.body` as server-sent events; otherwise the body has already
 * been read once here, so an answer that breaks off moves on like any failure.
 */
export async function requestCompletion(body: Body, opts: CompletionOptions = {}): Promise<CompletionResult> {
  const { signal, timeoutMs = 60_000, ignoreCooldown = false, background = false } = opts;
  if (!isOnline()) throw new AiError("offline");

  // Checked again here, not only in the settings: the key goes into the
  // request headers, so it must never be built for an address that isn't safe
  // or that the page's CSP doesn't list.
  const all = (opts.only ?? usableProviders()).filter((p) => isSafeBaseUrl(p.baseUrl) && cspAllows(p.baseUrl));
  if (all.length === 0) throw new AiError("not_configured");
  // Looked up before every send: a connection removed, switched off, ruled out
  // by "local only" or given another model while an earlier one was still
  // trying is used as it is set now, or not at all.
  const current = (p: ProviderConfig) => (opts.only ? p : usableProviders().find((x) => x.id === p.id));

  const reasons = new Set<FailureReason>();
  let last: FailureReason | undefined;
  const failed = (p: ProviderConfig, reason: FailureReason, ms?: number) => {
    reasons.add(reason);
    last = reason;
    if (!background && reason !== "too_long" && reason !== "refused") setCooldown(p.id, reason, ms);
  };

  const queue = ignoreCooldown ? [...all] : all.filter((p) => !getCooldown(p.id));
  // The user is asking now, so what paused for a fault that may have passed gets another try, last.
  if (!background) queue.push(...all.filter((p) => !queue.includes(p) && PASSING.has(getCooldown(p.id)?.reason ?? "")));
  // Nothing else to ask: a refused key or a used-up day may have been sorted out at the provider meanwhile.
  if (!background && queue.length === 0) queue.push(...all.filter((p) => getCooldown(p.id)?.reason !== "rate_limited"));
  for (const p of all) {
    const cd = queue.includes(p) ? null : getCooldown(p.id);
    if (cd) reasons.add(cd.reason);
  }

  for (const queued of queue) {
    if (signal?.aborted) throw new AiError("aborted");
    const p = current(queued);
    if (!p) continue;

    let payload = payloadFor(p, body);
    let status: number;
    let text = "";
    let headers: Headers | null;
    try {
      let res = await send(p, payload, signal, timeoutMs);
      if (res.status === 400 || res.status === 404) {
        // Gemini answers a bad key with 400, not 401: no point retrying that.
        text = await safeText(res, signal);
        const noTools = looksLikeNoTools(text);
        const retry = noTools || (res.status === 400 && failureReason(400, text) === "refused");
        const r = retry ? relaxed(payload, noTools) : null;
        if (r && current(p)) {
          payload = r;
          text = "";
          res = await send(p, payload, signal, timeoutMs);
        }
      }
      ({ status, headers } = res);
      if (res.ok) {
        if (body.stream && res.body) return { response: res, provider: p };
        const answer = await readBodyText(res, { maxChars: MAX_RESPONSE_CHARS, signal, ...readLimits(p) });
        const error = errorInBody(answer);
        if (!error) return { response: new Response(answer), provider: p };
        ({ status, text } = error);
      } else {
        text ||= await safeText(res, signal);
      }
    } catch (e) {
      if (signal?.aborted) throw new AiError("aborted");
      // Our own time limit, an answer that stopped or grew without end, or a
      // server that can't be reached (down, CORS, DNS).
      failed(p, e instanceof TimeLimit || (e instanceof AiError && e.kind === "timeout") ? "timeout" : e instanceof AiError ? "refused" : "network");
      continue;
    }

    if (signal?.aborted) throw new AiError("aborted");
    let reason = failureReason(status, text);
    if (reason === "model" && isLocalUrl(p.baseUrl)) reason = "local_model";
    failed(p, reason, status === 429 ? retryDelayMs(headers, text) : undefined);
    // Some servers echo the submitted key in auth errors; never let it reach the console.
    const shown = p.apiKey ? text.split(p.apiKey).join("***") : text;
    console.warn(`AI provider ${p.id} answered ${status}`, shown.slice(0, 200));
  }

  if (reasons.size === 0 && !opts.only && usableProviders().length === 0) throw new AiError("not_configured");
  const soonest = all
    .map((p) => getCooldown(p.id)?.until)
    .filter((t): t is number => typeof t === "number")
    .sort((a, b) => a - b)[0];
  throw new AiError(kindOf(reasons), "no provider answered", soonest, last);
}

/** Non-streaming call returning the parsed JSON body. */
export async function completeJson(body: Body, opts: CompletionOptions = {}): Promise<unknown> {
  const { response } = await requestCompletion({ ...body, stream: false }, opts);
  try {
    return await response.json();
  } catch {
    throw new AiError("bad_response", "invalid JSON from provider");
  }
}

const LINE_END_RE = /\r\n|\r|\n/;

export interface StreamEnd {
  /** How much text arrived. */
  chars: number;
  /** The model stopped at its length limit, so the text ends in the middle. */
  cutOff: boolean;
}

/** Reads an OpenAI-style SSE stream and emits text deltas. Throws when the provider reports an error in it. */
export async function readStream(
  res: Response,
  onDelta: (chunk: string) => void,
  opts: { signal?: AbortSignal; idleMs?: number; maxMs?: number } = {},
): Promise<StreamEnd> {
  if (!res.body) return { chars: 0, cutOff: false };
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = 0;
  let cutOff = false;
  let failure = false;
  let ended = false;

  /** Returns true when the stream is finished or the text cap is reached. */
  const handle = (line: string): boolean => {
    if (!line.startsWith("data:")) return false;
    const data = line.slice(5).trim();
    if (data === "[DONE]") return (ended = true);
    try {
      const event = JSON.parse(data);
      const choice = event?.choices?.[0];
      if (event?.error || choice?.error) return (failure = true);
      if (choice?.finish_reason) ended = true;
      if (choice?.finish_reason === "length") cutOff = true;
      const content = choice?.delta?.content;
      if (typeof content === "string" && content) {
        const room = MAX_STREAM_CHARS - text;
        const piece = content.length > room ? content.slice(0, room) : content;
        text += piece.length;
        if (piece) onDelta(piece);
        if (text >= MAX_STREAM_CHARS) return (cutOff = true);
      }
    } catch {
      // A whole line is a whole event; a malformed one never completes.
    }
    return false;
  };

  // A provider that ignores max_tokens (or a hostile custom endpoint) must not
  // be able to hang or exhaust the tab: cap the text, the raw bytes and the
  // time, and give up when it goes quiet. Cancelling stops reading at once.
  const finish = (): StreamEnd => {
    if (failure) throw new AiError("server", "the provider reported an error in its answer");
    // Closed without saying it was finished: the connection broke off.
    return { chars: text, cutOff: cutOff || (text > 0 && !ended) };
  };
  const started = Date.now();
  let received = 0;
  for (;;) {
    let next: ReadableStreamReadResult<Uint8Array>;
    try {
      next = await readChunk(reader, opts.signal, opts.idleMs ?? IDLE_MS);
    } catch (e) {
      await reader.cancel().catch(() => {});
      throw e;
    }
    const { done, value } = next;
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    received += chunk.length;
    if (received > MAX_STREAM_BYTES || Date.now() - started > (opts.maxMs ?? MAX_STREAM_MS)) {
      cutOff = true;
      await reader.cancel().catch(() => {});
      break;
    }
    buffer += chunk;
    // SSE lines end in "\r\n", "\n" or a lone "\r".
    let end: RegExpExecArray | null;
    while ((end = LINE_END_RE.exec(buffer)) !== null) {
      // A "\r" at the very end may be the first half of "\r\n": wait for more.
      if (end[0] === "\r" && end.index === buffer.length - 1) break;
      const line = buffer.slice(0, end.index);
      buffer = buffer.slice(end.index + end[0].length);
      if (handle(line)) {
        await reader.cancel().catch(() => {});
        return finish();
      }
    }
  }
  for (const line of buffer.split(LINE_END_RE)) if (handle(line)) break;
  return finish();
}

/**
 * Pulls a JSON object out of a completion: the tool-call arguments when the
 * model used the tool, otherwise the first {...} block in the message text.
 */
export function parseJsonResult(data: unknown): Record<string, unknown> | null {
  const msg = (data as { choices?: Array<{ message?: Record<string, unknown> }> })
    ?.choices?.[0]?.message;
  const toolCalls = msg?.tool_calls as Array<{ function?: { arguments?: unknown } }> | undefined;
  const args = toolCalls?.[0]?.function?.arguments;

  const tryParse = (v: unknown): Record<string, unknown> | null => {
    try {
      const parsed = typeof v === "string" ? JSON.parse(v) : v;
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  };

  const fromTool = args !== undefined ? tryParse(args) : null;
  if (fromTool) return fromTool;

  const content = typeof msg?.content === "string" ? msg.content.slice(0, MAX_RESPONSE_CHARS) : "";
  // Outermost {...} by index, not by regex: a greedy regex is quadratic on
  // content with many "{" and no "}".
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  return tryParse(content) ?? (start !== -1 && end > start ? tryParse(content.slice(start, end + 1)) : null);
}

// Settings helpers

export interface TestResult {
  ok: boolean;
  status?: number;
  message: string;
}

/** One tiny request to check a connection, ignoring cooldowns. */
export async function testProvider(p: ProviderConfig, budgetMs = isLocalUrl(p.baseUrl) ? 120_000 : 30_000): Promise<TestResult> {
  // The key is only ever sent to an address the settings would accept.
  if (!isSafeBaseUrl(p.baseUrl)) return { ok: false, message: "unsafe_url" };
  if (!cspAllows(p.baseUrl)) return { ok: false, message: "csp_blocked" };
  // One budget for the whole test, the answer's body included, so the
  // button can't stay on "Testing" however slowly the server answers.
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), budgetMs);
  try {
    const data = await completeJson(
      { max_tokens: 64, messages: [{ role: "user", content: "Reply with the single word OK." }] },
      // In the background, so a failed test doesn't pause the saved connection.
      { only: [{ ...p, enabled: true }], ignoreCooldown: true, background: true, timeoutMs: budgetMs, signal: ctrl.signal },
    );
    clearCooldown(p.id);
    const text = (data as { choices?: Array<{ message?: { content?: string } }> })?.choices?.[0]?.message?.content;
    return { ok: true, message: typeof text === "string" ? text.trim().slice(0, 80) : "" };
  } catch (e) {
    if (ctrl.signal.aborted) return { ok: false, message: "timeout" };
    return { ok: false, message: e instanceof AiError ? e.reason ?? e.kind : "network" };
  } finally {
    clearTimeout(timer);
  }
}

/** Model ids the connection offers (GET /models), or [] if it won't say. */
export async function listModels(p: ProviderConfig): Promise<string[]> {
  if (!isSafeBaseUrl(p.baseUrl) || !cspAllows(p.baseUrl)) return [];
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15_000);
  try {
    const res = await fetch(endpoint(p, "/models"), { headers: headersFor(p), signal: ctrl.signal });
    if (!res.ok) return [];
    const data = JSON.parse(await readBodyText(res, { maxChars: 2_000_000, signal: ctrl.signal, idleMs: 15_000 }));
    const ids = (Array.isArray(data?.data) ? data.data : [])
      .map((m: { id?: unknown }) => (typeof m?.id === "string" ? m.id.replace(/^models\//, "") : ""))
      .filter(Boolean) as string[];
    return [...new Set(ids)].sort().slice(0, 500);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}
