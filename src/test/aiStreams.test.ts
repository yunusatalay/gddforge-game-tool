import { extractDraft, stripDraftFence } from "@/lib/aiChat";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { completeJson, getCooldown, listModels, parseJsonResult, readBodyText, readStream, requestCompletion, testProvider } from "@/lib/ai/client";
import type { ProviderConfig } from "@/lib/ai/settings";
import { cleanSuggestions } from "@/lib/aiSuggestions";

const SETTINGS_KEY = "gddforge:ai:v1";
const provider = (extra: Partial<ProviderConfig> = {}): ProviderConfig => ({
  id: "p1",
  preset: "custom",
  enabled: true,
  apiKey: "",
  baseUrl: "https://p1.test/v1",
  model: "m",
  ...extra,
});
const setProviders = (list: ProviderConfig[]) =>
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ providers: list }));

/** A response whose body sends `first` and then stays open until `close()`. */
function openBody(first: string) {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      controller = c;
      c.enqueue(new TextEncoder().encode(first));
    },
  });
  return { res: new Response(body, { status: 200 }), push: (s: string) => controller.enqueue(new TextEncoder().encode(s)), close: () => controller.close() };
}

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

describe("cancelling and stalled bodies", () => {
  it("aborting while the body is still arriving stops the read", async () => {
    const ctrl = new AbortController();
    const { res } = openBody('{"partial":');
    const reading = readBodyText(res, { maxChars: 1000, signal: ctrl.signal });
    ctrl.abort();
    await expect(reading).rejects.toMatchObject({ kind: "aborted" });
  });

  it("a body that trickles in forever is given up on at the deadline", async () => {
    const { res, push } = openBody("{");
    const drip = setInterval(() => push(" "), 10);
    try {
      await expect(readBodyText(res, { maxChars: 1_000_000, idleMs: 1000, maxMs: 80 })).rejects.toMatchObject({ kind: "bad_response" });
    } finally {
      clearInterval(drip);
    }
  });

  it("the Test button gives up on a provider that never finishes answering", async () => {
    const { res, push } = openBody('{"choices":');
    const drip = setInterval(() => push(" "), 10);
    globalThis.fetch = vi.fn().mockResolvedValue(res) as unknown as typeof fetch;
    try {
      const started = Date.now();
      expect(await testProvider(provider(), 150)).toEqual({ ok: false, message: "timeout" });
      expect(Date.now() - started).toBeLessThan(2000);
    } finally {
      clearInterval(drip);
    }
  });

  it("a stream that goes quiet is given up on", async () => {
    const { res } = openBody('data: {"choices":[{"delta":{"content":"he"}}]}\n\n');
    const got: string[] = [];
    await expect(readStream(res, (d) => got.push(d), { idleMs: 30 })).rejects.toMatchObject({ kind: "bad_response" });
    expect(got).toEqual(["he"]);
  });

  it("a stream stops on abort", async () => {
    const ctrl = new AbortController();
    const { res } = openBody('data: {"choices":[{"delta":{"content":"a"}}]}\n\n');
    const p = readStream(res, () => {}, { signal: ctrl.signal });
    ctrl.abort();
    await expect(p).rejects.toMatchObject({ kind: "aborted" });
  });

  it("completeJson passes the caller's signal to the body read", async () => {
    setProviders([provider()]);
    const body = openBody('{"choices":');
    globalThis.fetch = vi.fn(async () => body.res) as unknown as typeof fetch;
    const ctrl = new AbortController();
    const p = completeJson({ messages: [] }, { signal: ctrl.signal });
    await vi.waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());
    ctrl.abort();
    await expect(p).rejects.toMatchObject({ kind: "aborted" });
  });

});

describe("bounded reads", () => {
  it("an oversized body is rejected, or cut when asked", async () => {
    const big = () => new Response("x".repeat(5000));
    await expect(readBodyText(big(), { maxChars: 1000 })).rejects.toMatchObject({ kind: "bad_response" });
    expect(await readBodyText(big(), { maxChars: 1000, truncate: true })).toHaveLength(1000);
  });

  it("an oversized model list gives no models", async () => {
    globalThis.fetch = vi.fn(async () => new Response("[" + " ".repeat(2_100_000) + "]")) as unknown as typeof fetch;
    expect(await listModels(provider())).toEqual([]);
  });
});

describe("cooldown store", () => {
  it("ids such as toString or __proto__ have no cooldown", () => {
    window.sessionStorage.setItem("gddforge:ai:cooldown", '{"__proto__":{"until":99999999999999,"reason":"auth"}}');
    expect(getCooldown("toString")).toBeNull();
    expect(getCooldown("constructor")).toBeNull();
    expect(({} as Record<string, unknown>).until).toBeUndefined();
  });
});

describe("bounded parsing of provider output", () => {
  it("parseJsonResult stays fast on pathological content", () => {
    const content = "{".repeat(200_000);
    const t = performance.now();
    expect(parseJsonResult({ choices: [{ message: { content } }] })).toBeNull();
    expect(performance.now() - t).toBeLessThan(500);
  });

  it("parseJsonResult still finds JSON wrapped in prose", () => {
    const content = 'Sure! {"a": {"b": 1}} hope that helps';
    expect(parseJsonResult({ choices: [{ message: { content } }] })).toEqual({ a: { b: 1 } });
  });

  it("cleanSuggestions ignores huge items without slow regex work", () => {
    // Stays under the 200k response cap once JSON-escaped, but would make the
    // trailing-punctuation regex quadratic if it ran before the length filter.
    const huge = "x" + ".".repeat(60_000) + "x" + ".".repeat(60_000);
    const t = performance.now();
    const out = cleanSuggestions(
      { choices: [{ message: { content: JSON.stringify({ suggestions: [huge, "fine chip"] }) } }] },
      [],
    );
    expect(out).toEqual(["fine chip"]);
    expect(performance.now() - t).toBeLessThan(500);
  });

  it("readStream reads lines ending in \\r\\n, \\n or a lone \\r, even split across chunks", async () => {
    const ev = (s: string) => `data: {"choices":[{"delta":{"content":"${s}"}}]}`;
    const chunks = [`${ev("a")}\r`, `\n\r\n${ev("b")}\r\r${ev("c")}\n\n${ev("d")}\r`, "\r", "data: [DONE]\r", "\r"];
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        for (const s of chunks) c.enqueue(new TextEncoder().encode(s));
        c.close();
      },
    });
    const got: string[] = [];
    await readStream(new Response(body), (d) => got.push(d));
    expect(got).toEqual(["a", "b", "c", "d"]);
  });

  it("a stream whose lines only end in \\r still finishes", async () => {
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"x"}}]}\r\rdata: [DONE]\r\r'));
      },
    });
    const got: string[] = [];
    await readStream(new Response(body), (d) => got.push(d), { idleMs: 200 });
    expect(got).toEqual(["x"]);
  });

  it("readStream stops after the size cap", async () => {
    const line = `data: ${JSON.stringify({ choices: [{ delta: { content: "x".repeat(1000) } }] })}\n\n`;
    let sent = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(ctrl) {
        sent++;
        if (sent > 1000) return ctrl.close(); // would be ~1 MB of text
        ctrl.enqueue(new TextEncoder().encode(line));
      },
    });
    let got = 0;
    await readStream(new Response(body), (c) => (got += c.length));
    expect(got).toBeLessThanOrEqual(60_000);
    expect(sent).toBeLessThan(1000);
  });
});

describe("readStream caps", () => {
  const sse = (lines: string[]) => {
    let i = 0;
    return new Response(
      new ReadableStream<Uint8Array>({
        pull(ctrl) {
          if (i >= lines.length) return ctrl.close();
          ctrl.enqueue(new TextEncoder().encode(lines[i++]));
        },
      }),
    );
  };
  // Real providers wrap every token in a ~300-byte JSON envelope.
  const envelope = (content: string) =>
    `data: ${JSON.stringify({
      id: "chatcmpl-0123456789abcdefghijklmnopqrstuvwxyz",
      object: "chat.completion.chunk",
      created: 1700000000,
      model: "meta-llama/llama-3.3-70b-instruct:free",
      system_fingerprint: "fp_0123456789",
      choices: [{ index: 0, delta: { role: "assistant", content }, logprobs: null, finish_reason: null }],
      x_groq: { id: "req_0123456789abcdefghijklmnop" },
    })}\n\n`;

  it("does not cut a long answer made of small token envelopes", async () => {
    const tokens = Array.from({ length: 3000 }, (_, i) => `t${i % 10}xx `);
    const lines = [...tokens.map(envelope), "data: [DONE]\n\n"];
    expect(lines.join("").length).toBeGreaterThan(60_000 * 10);
    let text = "";
    await readStream(sse(lines), (c) => (text += c));
    expect(text).toBe(tokens.join(""));
  });

  it("caps the streamed text itself at 60,000 characters", async () => {
    const lines = Array.from({ length: 200 }, () => envelope("y".repeat(1000)));
    let got = 0;
    await readStream(sse(lines), (c) => (got += c.length));
    expect(got).toBe(60_000);
  });
});

describe("API key never reaches the console", () => {
  it("redacts a key echoed back in an error body", async () => {
    const key = "secret-key-123456";
    window.localStorage.setItem(
      "gddforge:ai:v1",
      JSON.stringify({
        providers: [
          { id: "a", preset: "custom", enabled: true, apiKey: key, baseUrl: "https://a.test/v1", model: "m" },
        ],
      }),
    );
    globalThis.fetch = vi.fn(
      async () => new Response(`{"error":"invalid key ${key}"}`, { status: 401 }),
    ) as unknown as typeof fetch;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(requestCompletion({ messages: [] })).rejects.toBeTruthy();
    const logged = warn.mock.calls.flat().join(" ");
    expect(logged).not.toContain(key);
    expect(logged).toContain("***");
  });
});

describe("drafts in a reply", () => {
  it("are found quickly even when a model repeats blank lines forever", () => {
    const started = performance.now();
    expect(extractDraft("---" + "\n ".repeat(30_000))).toBeNull();
    expect(stripDraftFence("---" + "\n".repeat(60_000))).toBe("---");
    expect(performance.now() - started).toBeLessThan(1000);
    expect(extractDraft("Here:\n---  \n\nA calm game.\n ---\nOk?")).toBe("A calm game.");
  });
});
