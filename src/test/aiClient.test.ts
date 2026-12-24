import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AiError,
  activeProviderLabel,
  clearCooldown,
  completeJson,
  getCooldown,
  parseJsonResult,
  readStream,
  requestCompletion,
  retryDelayMs,
} from "@/lib/ai/client";
import { saveAiSettings, updateAiSettings, usableProviders, type ProviderConfig } from "@/lib/ai/settings";

const SETTINGS_KEY = "gddforge:ai:v1";

function custom(id: string, extra: Partial<ProviderConfig> = {}): ProviderConfig {
  return {
    id,
    preset: "custom",
    enabled: true,
    apiKey: "",
    baseUrl: `https://${id}.test/v1`,
    model: `model-${id}`,
    ...extra,
  };
}

function setProviders(list: ProviderConfig[]) {
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ providers: list }));
}

const okBody = { choices: [{ message: { content: "hi" } }] };
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers });

type FetchFn = (url: string, init: RequestInit) => Response | Promise<Response>;
let fetchMock: ReturnType<typeof vi.fn>;

function mockFetch(fn: FetchFn) {
  fetchMock = vi.fn(async (url: string, init: RequestInit) => fn(String(url), init));
  globalThis.fetch = fetchMock as unknown as typeof fetch;
}

const bodyOf = (call: number) => JSON.parse(String((fetchMock.mock.calls[call][1] as RequestInit).body));
const headersOf = (call: number) => (fetchMock.mock.calls[call][1] as RequestInit).headers as Record<string, string>;

const realFetch = globalThis.fetch;

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  globalThis.fetch = realFetch;
});

describe("router preconditions", () => {
  it("throws not_configured with no usable provider", async () => {
    mockFetch(() => json(okBody));
    await expect(requestCompletion({})).rejects.toMatchObject({ kind: "not_configured" });
    // enabled but missing the key a preset needs is not usable
    setProviders([{ ...custom("g"), preset: "gemini", apiKey: "" }]);
    expect(usableProviders()).toHaveLength(0);
    await expect(requestCompletion({})).rejects.toBeInstanceOf(AiError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("throws offline when the browser is offline", async () => {
    setProviders([custom("a")]);
    mockFetch(() => json(okBody));
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    await expect(requestCompletion({})).rejects.toMatchObject({ kind: "offline" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("saveAiSettings round-trips into usableProviders", () => {
    saveAiSettings({ providers: [custom("a"), custom("b", { enabled: false })] });
    expect(usableProviders().map((p) => p.id)).toEqual(["a"]);
  });
});

describe("fallback and cooldowns", () => {
  it("429 with retryDelay cools A for ~17s and falls back to B; next call skips A", async () => {
    setProviders([custom("a"), custom("b")]);
    mockFetch((url) =>
      url.startsWith("https://a.test")
        ? json({ error: { details: [{ retryDelay: "17s" }] }, raw: '"retryDelay": "17s"' }, 429)
        : json(okBody),
    );
    const before = Date.now();
    const res = await requestCompletion({ messages: [] });
    expect(res.provider.id).toBe("b");
    const cd = getCooldown("a");
    expect(cd?.reason).toBe("rate_limited");
    expect(cd!.until - before).toBeGreaterThanOrEqual(16_500);
    expect(cd!.until - before).toBeLessThanOrEqual(18_500);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    fetchMock.mockClear();
    const again = await requestCompletion({ messages: [] });
    expect(again.provider.id).toBe("b");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("b.test");
  });

  it("429 about a per-day quota is a quota cooldown", async () => {
    setProviders([custom("a"), custom("b")]);
    mockFetch((url) =>
      url.startsWith("https://a.test")
        ? json({ error: { message: "Quota exceeded: free-models-per-day limit" } }, 429)
        : json(okBody),
    );
    await requestCompletion({});
    expect(getCooldown("a")?.reason).toBe("quota");
  });

  it("401 sets an auth cooldown and falls back", async () => {
    setProviders([custom("a"), custom("b")]);
    mockFetch((url) => (url.startsWith("https://a.test") ? json({}, 401) : json(okBody)));
    const res = await requestCompletion({});
    expect(res.provider.id).toBe("b");
    expect(getCooldown("a")?.reason).toBe("auth");
  });

  it("500 sets a server cooldown", async () => {
    setProviders([custom("a"), custom("b")]);
    mockFetch((url) => (url.startsWith("https://a.test") ? json("boom", 500) : json(okBody)));
    await requestCompletion({});
    expect(getCooldown("a")?.reason).toBe("server");
  });

  it("a rejecting fetch sets a network cooldown", async () => {
    setProviders([custom("a"), custom("b")]);
    mockFetch((url) => {
      if (url.startsWith("https://a.test")) throw new TypeError("Failed to fetch");
      return json(okBody);
    });
    const res = await requestCompletion({});
    expect(res.provider.id).toBe("b");
    expect(getCooldown("a")?.reason).toBe("network");
  });

  it("no provider reachable is 'unreachable', not 'exhausted'", async () => {
    setProviders([custom("a"), custom("b")]);
    mockFetch(() => {
      throw new TypeError("Failed to fetch");
    });
    await expect(requestCompletion({})).rejects.toMatchObject({ kind: "unreachable" });
  });

  it("one unreachable and one rate-limited is still 'exhausted'", async () => {
    setProviders([custom("a"), custom("b")]);
    mockFetch((url) => {
      if (url.startsWith("https://a.test")) throw new TypeError("Failed to fetch");
      return json("slow down", 429);
    });
    await expect(requestCompletion({})).rejects.toMatchObject({ kind: "exhausted" });
  });

  it("clearCooldown removes one or all cooldowns", async () => {
    setProviders([custom("a"), custom("b")]);
    mockFetch(() => json({}, 500));
    await requestCompletion({}).catch(() => {});
    expect(getCooldown("a")).not.toBeNull();
    clearCooldown("a");
    expect(getCooldown("a")).toBeNull();
    expect(getCooldown("b")).not.toBeNull();
    clearCooldown();
    expect(getCooldown("b")).toBeNull();
  });

  it("all providers failing throws exhausted with retryAt", async () => {
    setProviders([custom("a"), custom("b")]);
    mockFetch(() => json({}, 429));
    const err = await requestCompletion({}).catch((e) => e);
    expect(err).toBeInstanceOf(AiError);
    expect(err.kind).toBe("exhausted");
    expect(err.retryAt).toBeGreaterThan(Date.now());
  });

  it("all providers cooling down is exhausted without fetching", async () => {
    setProviders([custom("a")]);
    mockFetch(() => json({}, 429));
    await requestCompletion({}).catch(() => {});
    fetchMock.mockClear();
    const err = await requestCompletion({}).catch((e) => e);
    expect(err.kind).toBe("exhausted");
    expect(err.retryAt).toBeDefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks again when the only pauses are ones that may have passed, but not in the background", async () => {
    setProviders([custom("a")]);
    mockFetch(() => json({}, 500));
    await expect(requestCompletion({})).rejects.toMatchObject({ kind: "server" });
    mockFetch(() => json(okBody));
    await expect(requestCompletion({}, { background: true })).rejects.toBeInstanceOf(AiError);
    expect(fetchMock).not.toHaveBeenCalled();
    expect((await requestCompletion({})).provider.id).toBe("a");
  });

  it("an error inside a 200 answer moves on to the next provider", async () => {
    setProviders([custom("a"), custom("b")]);
    mockFetch((url) => (url.startsWith("https://a.test") ? json({ error: { code: 429, message: "slow down" } }) : json(okBody)));
    expect((await requestCompletion({})).provider.id).toBe("b");
    expect(getCooldown("a")?.reason).toBe("rate_limited");
  });

  it("sends nothing to a connection that was ruled out while an earlier one was trying", async () => {
    const local = custom("local", { baseUrl: "http://localhost:11434/v1" });
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ providers: [local, custom("cloud")] }));
    mockFetch(() => {
      updateAiSettings((s) => ({ ...s, localOnly: true }));
      throw new TypeError("Failed to fetch");
    });
    await expect(requestCompletion({})).rejects.toMatchObject({ kind: "unreachable" });
    expect(fetchMock.mock.calls.map((c) => String(c[0]))).toEqual(["http://localhost:11434/v1/chat/completions"]);
  });

  it("local only turned on during a refused first try stops the second one too", async () => {
    setProviders([custom("cloud")]);
    mockFetch(() => {
      updateAiSettings((s) => ({ ...s, localOnly: true }));
      return json({ error: "bad option" }, 400);
    });
    await expect(requestCompletion({ response_format: { type: "json_object" } })).rejects.toBeInstanceOf(AiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("our own time limit is a timeout, and a local model gets longer", async () => {
    vi.useFakeTimers();
    try {
      const hang = (_u: string, init: RequestInit) =>
        new Promise<Response>((_, no) => init.signal!.addEventListener("abort", () => no(new DOMException("x", "AbortError"))));
      setProviders([custom("a")]);
      mockFetch(hang);
      const slow = requestCompletion({}).catch((e) => e);
      await vi.advanceTimersByTimeAsync(60_000);
      expect((await slow).kind).toBe("timeout");

      setProviders([custom("o", { baseUrl: "http://localhost:11434/v1" })]);
      let settled = false;
      const local = requestCompletion({}).catch((e) => e).finally(() => { settled = true; });
      await vi.advanceTimersByTimeAsync(120_000);
      expect(settled).toBe(false);
      await vi.advanceTimersByTimeAsync(200_000);
      expect((await local).kind).toBe("timeout");
    } finally {
      vi.useRealTimers();
    }
  });

  it("local only leaves out Ollama's cloud models", () => {
    const o = (id: string, model: string) => custom(id, { baseUrl: "http://localhost:11434/v1", model });
    saveAiSettings({ localOnly: true, providers: [o("a", "gemma4:cloud"), o("b", "gpt-oss:120b-cloud"), o("c", "llama3.2")] });
    expect(usableProviders().map((p) => p.id)).toEqual(["c"]);
  });

  it("ignoreCooldown and only bypass cooldown / settings", async () => {
    setProviders([custom("a")]);
    mockFetch(() => json({}, 500));
    await requestCompletion({}).catch(() => {});
    mockFetch(() => json(okBody));
    const res = await requestCompletion({}, { ignoreCooldown: true });
    expect(res.provider.id).toBe("a");
    const only = await requestCompletion({}, { only: [custom("z")], ignoreCooldown: true });
    expect(only.provider.id).toBe("z");
  });

  it("caller abort throws aborted and sets no cooldown", async () => {
    setProviders([custom("a"), custom("b")]);
    const ctrl = new AbortController();
    mockFetch(() => {
      ctrl.abort();
      throw new DOMException("aborted", "AbortError");
    });
    const err = await requestCompletion({}, { signal: ctrl.signal }).catch((e) => e);
    expect(err.kind).toBe("aborted");
    expect(getCooldown("a")).toBeNull();
    expect(getCooldown("b")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("an already-aborted signal throws aborted without fetching", async () => {
    setProviders([custom("a")]);
    mockFetch(() => json(okBody));
    const ctrl = new AbortController();
    ctrl.abort();
    await expect(requestCompletion({}, { signal: ctrl.signal })).rejects.toMatchObject({ kind: "aborted" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("400 relaxation", () => {
  it("retries once on the same provider with options relaxed", async () => {
    setProviders([custom("a"), custom("b")]);
    let n = 0;
    mockFetch(() => (n++ === 0 ? json({ error: "bad" }, 400) : json(okBody)));
    const res = await requestCompletion({
      tool_choice: { type: "function", function: { name: "x" } },
      response_format: { type: "json_object" },
      reasoning_effort: "high",
      messages: [],
    });
    expect(res.provider.id).toBe("a");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1][0])).toContain("a.test");
    const first = bodyOf(0);
    expect(first.tool_choice).toEqual({ type: "function", function: { name: "x" } });
    expect(first.response_format).toBeDefined();
    const second = bodyOf(1);
    expect(second.tool_choice).toBe("auto");
    expect(second).not.toHaveProperty("response_format");
    expect(second).not.toHaveProperty("reasoning_effort");
    expect(second.messages).toEqual([]);
  });

  it("does not retry a 400 when nothing can be relaxed; moves to next provider", async () => {
    setProviders([custom("a"), custom("b")]);
    mockFetch((url) => (url.startsWith("https://a.test") ? json({}, 400) : json(okBody)));
    const res = await requestCompletion({ messages: [] });
    expect(res.provider.id).toBe("b");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getCooldown("a")).toBeNull();
  });

  it("treats Gemini's 400 'valid API key' answer as a bad key: no retry, auth cooldown", async () => {
    setProviders([custom("a"), custom("b")]);
    // Shape of the real Gemini answer to a bad key, seen in the browser test.
    const badKey = [{ error: { code: 400, message: "Please pass a valid API key", status: "INVALID_ARGUMENT" } }];
    mockFetch((url) => (url.startsWith("https://a.test") ? json(badKey, 400) : json(okBody)));
    const res = await requestCompletion({ response_format: { type: "json_object" }, messages: [] });
    expect(res.provider.id).toBe("b");
    expect(fetchMock.mock.calls.filter((c) => String(c[0]).startsWith("https://a.test"))).toHaveLength(1);
    expect(getCooldown("a")?.reason).toBe("auth");
  });
});

describe("request shape", () => {
  it("sends Authorization only when an api key exists", async () => {
    setProviders([custom("a"), custom("b", { apiKey: "sk-secret" })]);
    mockFetch((url) => (url.startsWith("https://a.test") ? json({}, 500) : json(okBody)));
    await requestCompletion({});
    expect(headersOf(0)).not.toHaveProperty("Authorization");
    expect(headersOf(1).Authorization).toBe("Bearer sk-secret");
    expect(headersOf(1)["Content-Type"]).toBe("application/json");
  });

  it("OpenRouter gets X-Title and the model comes from config", async () => {
    setProviders([
      { id: "openrouter", preset: "openrouter", enabled: true, apiKey: "k", baseUrl: "https://openrouter.ai/api/v1/", model: "my/model" },
    ]);
    mockFetch(() => json(okBody));
    await requestCompletion({ model: "ignored", messages: [] });
    expect(headersOf(0)["X-Title"]).toBe("GDDForge");
    expect(bodyOf(0).model).toBe("my/model");
    expect(String(fetchMock.mock.calls[0][0])).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(bodyOf(0)).not.toHaveProperty("reasoning_effort");
  });

  it("Gemini payload carries reasoning_effort low", async () => {
    setProviders([
      { id: "gemini", preset: "gemini", enabled: true, apiKey: "k", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-x" },
    ]);
    mockFetch(() => json(okBody));
    await requestCompletion({ messages: [] });
    expect(bodyOf(0).reasoning_effort).toBe("low");
    expect(bodyOf(0).model).toBe("gemini-x");
  });

  it("completeJson forces stream false and returns parsed JSON", async () => {
    setProviders([custom("a")]);
    mockFetch(() => json(okBody));
    await expect(completeJson({ stream: true })).resolves.toEqual(okBody);
    expect(bodyOf(0).stream).toBe(false);
  });

  it("completeJson maps unparseable body to bad_response", async () => {
    setProviders([custom("a")]);
    mockFetch(() => json("not json", 200));
    await expect(completeJson({})).rejects.toMatchObject({ kind: "bad_response" });
  });
});

describe("readStream", () => {
  const streamRes = (chunks: string[]) => {
    const enc = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        chunks.forEach((x) => c.enqueue(enc.encode(x)));
        c.close();
      },
    });
    return new Response(body);
  };
  const ev = (s: string) => `data: ${JSON.stringify({ choices: [{ delta: { content: s } }] })}`;

  it("handles split chunks, CRLF, malformed lines and [DONE]", async () => {
    const full = `${ev("Hel")}\r\n\r\n${ev("lo")}\n\ndata: {oops\n\n: comment\n${ev(" world")}\n\ndata: [DONE]\n\n${ev("ignored")}\n`;
    // split at awkward places, including mid-JSON and between \r and \n
    const cuts = [7, 30, 60, 61, 90];
    const chunks: string[] = [];
    let prev = 0;
    for (const c of cuts) {
      chunks.push(full.slice(prev, c));
      prev = c;
    }
    chunks.push(full.slice(prev));
    const out: string[] = [];
    await readStream(streamRes(chunks), (d) => out.push(d));
    expect(out.join("")).toBe("Hello world");
  });

  it("processes a final line without trailing newline", async () => {
    const out: string[] = [];
    await readStream(streamRes([ev("a") + "\n", ev("b")]), (d) => out.push(d));
    expect(out).toEqual(["a", "b"]);
  });

  it("does nothing without a body", async () => {
    const out: string[] = [];
    await readStream(new Response(null), (d) => out.push(d));
    expect(out).toEqual([]);
  });
});

describe("how a stream ends", () => {
  const sse = (...events: unknown[]) => new Response(events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(""));
  const delta = (content: string, finish_reason: string | null = null) => ({ choices: [{ delta: { content }, finish_reason }] });
  it("says when the answer hit its length limit", async () => {
    expect(await readStream(sse(delta("half"), delta("", "length")), () => {})).toEqual({ chars: 4, cutOff: true });
    expect(await readStream(sse(delta("whole", "stop")), () => {})).toEqual({ chars: 5, cutOff: false });
  });
  it("treats a broken-off or capped stream as cut off", async () => {
    expect(await readStream(sse(delta("half")), () => {})).toEqual({ chars: 4, cutOff: true });
    expect(await readStream(sse(delta("x".repeat(70_000)), delta("", "stop")), () => {})).toEqual({ chars: 60_000, cutOff: true });
    let now = 0;
    vi.spyOn(Date, "now").mockImplementation(() => (now += 100_000));
    expect((await readStream(sse(delta("slow"), delta("er", "stop")), () => {}, { maxMs: 50_000 })).cutOff).toBe(true);
  });
  it("throws on an error event, first or in the middle", async () => {
    await expect(readStream(sse({ error: { code: 502 } }), () => {})).rejects.toMatchObject({ kind: "server" });
    await expect(readStream(sse(delta("a"), { choices: [{ delta: {}, error: { code: 502 } }] }), () => {})).rejects.toMatchObject({ kind: "server" });
  });
});

describe("parseJsonResult", () => {
  const msg = (m: Record<string, unknown>) => ({ choices: [{ message: m }] });

  it("reads tool_calls arguments", () => {
    const data = msg({ tool_calls: [{ function: { arguments: '{"a":1}' } }] });
    expect(parseJsonResult(data)).toEqual({ a: 1 });
    expect(parseJsonResult(msg({ tool_calls: [{ function: { arguments: { b: 2 } } }] }))).toEqual({ b: 2 });
  });

  it("reads plain JSON content", () => {
    expect(parseJsonResult(msg({ content: '{"x":"y"}' }))).toEqual({ x: "y" });
  });

  it("extracts JSON embedded in prose", () => {
    expect(parseJsonResult(msg({ content: 'Sure! Here it is: {"k": [1,2]} hope that helps' }))).toEqual({ k: [1, 2] });
  });

  it("falls back to content when tool args are garbage", () => {
    const data = msg({ tool_calls: [{ function: { arguments: "nope" } }], content: '{"ok":true}' });
    expect(parseJsonResult(data)).toEqual({ ok: true });
  });

  it("returns null for garbage", () => {
    expect(parseJsonResult(msg({ content: "no json here" }))).toBeNull();
    expect(parseJsonResult(msg({ content: "[1,2,3]" }))).toBeNull();
    expect(parseJsonResult(msg({ content: "{broken" }))).toBeNull();
    expect(parseJsonResult(null)).toBeNull();
    expect(parseJsonResult({})).toBeNull();
  });
});

describe("retryDelayMs", () => {
  it("uses a numeric Retry-After header", () => {
    expect(retryDelayMs(new Headers({ "retry-after": "12" }), "")).toBe(12_000);
  });

  it("uses an HTTP-date Retry-After header", () => {
    const date = new Date(Date.now() + 30_000).toUTCString();
    const ms = retryDelayMs(new Headers({ "retry-after": date }), "")!;
    expect(ms).toBeGreaterThan(25_000);
    expect(ms).toBeLessThanOrEqual(31_000);
  });

  it("falls back to the body retryDelay (rounded up)", () => {
    expect(retryDelayMs(new Headers(), '{"retryDelay": "17s"}')).toBe(17_000);
    expect(retryDelayMs(null, '"retryDelay":"2.3s"')).toBe(3_000);
  });

  it("prefers the header over the body", () => {
    expect(retryDelayMs(new Headers({ "retry-after": "5" }), '"retryDelay": "17s"')).toBe(5_000);
  });

  it("returns undefined with nothing usable", () => {
    expect(retryDelayMs(new Headers(), "")).toBeUndefined();
    expect(retryDelayMs(null, "plain text")).toBeUndefined();
  });
});

describe("activeProviderLabel", () => {
  const groq = custom("g", { preset: "groq", apiKey: "k", baseUrl: "https://api.groq.com/openai/v1" });
  const ollama = custom("o", { preset: "ollama", baseUrl: "http://localhost:11434/v1" });

  it("names the first connection, then the next one while the first cools down", async () => {
    setProviders([groq, ollama]);
    expect(activeProviderLabel("en")).toBe("Groq");
    mockFetch((url) => (url.includes("groq") ? json("", 429) : json(okBody)));
    const changed = vi.fn();
    window.addEventListener("gddforge:ai-settings", changed);
    await requestCompletion({ messages: [] });
    window.removeEventListener("gddforge:ai-settings", changed);
    expect(changed).toHaveBeenCalled();
    expect(activeProviderLabel("en")).toBe("Ollama (local)");
    clearCooldown("g");
    expect(activeProviderLabel("en")).toBe("Groq");
  });

  it("skips cloud connections when only local ones are allowed", () => {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ providers: [groq, ollama], localOnly: true }));
    expect(activeProviderLabel("en")).toBe("Ollama (local)");
  });

  it("is null without a usable connection", () => {
    expect(activeProviderLabel("en")).toBeNull();
  });
});
