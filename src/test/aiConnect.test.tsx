import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AiSettingsDialog } from "@/components/AiSettingsDialog";
import { KeyConnectForm } from "@/components/KeyConnectForm";
import { SmartTextarea } from "@/components/SmartTextarea";
import { AiError, requestCompletion } from "@/lib/ai/client";
import { openAiSettings } from "@/lib/ai/events";
import { PRESETS } from "@/lib/ai/providers";
import { hasAi, loadAiSettings, updateAiSettings, type ProviderConfig } from "@/lib/ai/settings";
import { streamCoWriter, withCurrentText } from "@/lib/aiChat";
import { getSuggestionsSmart } from "@/lib/aiSuggestions";
import { dicts } from "@/lib/i18n";

const toast = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/use-toast", () => ({ toast }));

const KEY = "gddforge:ai:v1";
const GROQ_KEY = `gsk_${"x".repeat(40)}`;
const custom = (id: string): ProviderConfig => ({
  id, preset: "custom", enabled: true, apiKey: "", baseUrl: `https://${id}.test/v1`, model: "m",
});
const store = (s: unknown) => window.localStorage.setItem(KEY, JSON.stringify(s));
const answer = (content: string) => new Response(JSON.stringify({ choices: [{ message: { content } }] }));

type Sent = Record<string, unknown>;
let sent: Sent[];
function server(reply: (body: Sent, url: string) => Response) {
  sent = [];
  globalThis.fetch = vi.fn(async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as Sent;
    sent.push(body);
    return reply(body, String(url));
  }) as unknown as typeof fetch;
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  toast.mockReset();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(cleanup);

async function connectKey(key: string) {
  fireEvent.change(screen.getByLabelText(/Paste your key/), { target: { value: key } });
  await act(async () => { fireEvent.submit(screen.getByLabelText(/Paste your key/)); });
}

describe("default models", () => {
  it("replace a saved default that the provider has shut down, and keep the user's own choice", () => {
    store({
      providers: [
        { ...PRESETS.groq, id: "groq", preset: "groq", enabled: true, apiKey: "k", model: "llama-3.3-70b-versatile" },
        { ...PRESETS.openrouter, id: "or", preset: "openrouter", enabled: true, apiKey: "k", model: "meta-llama/llama-3.3-70b-instruct:free" },
        { ...PRESETS.gemini, id: "gemini", preset: "gemini", enabled: true, apiKey: "k", model: "gemini-2.5-pro" },
      ],
    });
    expect(loadAiSettings().providers.map((p) => p.model)).toEqual([PRESETS.groq.model, PRESETS.openrouter.model, "gemini-2.5-pro"]);
  });

  it("are never on their own retired list", () => {
    for (const p of Object.values(PRESETS)) expect(p.retiredModels ?? []).not.toContain(p.model);
  });

  it("only gpt-oss models on Groq get reasoning_effort", async () => {
    server(() => answer("ok"));
    const groq = { id: "groq", preset: "groq", enabled: true, apiKey: "k", baseUrl: PRESETS.groq.baseUrl } as const;
    await requestCompletion({}, { only: [{ ...groq, model: PRESETS.groq.model }] });
    await requestCompletion({}, { only: [{ ...groq, model: "some/other-model" }] });
    expect(sent.map((b) => b.reasoning_effort)).toEqual(["low", undefined]);
  });
});

describe("connecting a key", () => {
  it("says the model is gone instead of blaming the key", async () => {
    server(() => new Response('{"error":{"code":"model_not_found"}}', { status: 404 }));
    render(<KeyConnectForm lang="en" onConnected={() => {}} />);
    await connectKey(GROQ_KEY);
    expect(screen.getByRole("alert").textContent).toMatch(/no longer offers the default model/);
  });

  it("reads Google's 400 for a bad auth key as a rejected key", async () => {
    server(() => new Response('[{"error":{"code":400,"message":"Invalid Auth key."}}]', { status: 400 }));
    render(<KeyConnectForm lang="en" onConnected={() => {}} />);
    await connectKey(`AQ.${"x".repeat(40)}`);
    expect(screen.getByRole("alert").textContent).toMatch(/key was rejected/);
    expect(sent).toHaveLength(1);
  });

  it("with local-only on, says the key is not in use and keeps the settings open", async () => {
    store({ providers: [], localOnly: true });
    server(() => answer("OK"));
    render(<AiSettingsDialog lang="en" />);
    act(() => openAiSettings());
    await connectKey(GROQ_KEY);
    expect(hasAi()).toBe(false);
    expect(toast.mock.calls[0][0].title).toMatch(/not in use/);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});

describe("settings changed while a key is tested", () => {
  /** A server that answers only when told to. */
  function slowServer() {
    let go!: () => void;
    globalThis.fetch = vi.fn(() => new Promise<Response>((r) => { go = () => r(answer("OK")); })) as unknown as typeof fetch;
    return () => act(async () => { go(); });
  }
  it("local only and deleted keys stay as the user left them", async () => {
    store({ providers: [{ ...PRESETS.gemini, id: "gemini", preset: "gemini", enabled: true, apiKey: "old" }] });
    const reply = slowServer();
    render(<KeyConnectForm lang="en" onConnected={() => {}} />);
    await connectKey(GROQ_KEY);
    updateAiSettings(() => ({ providers: [], localOnly: true }));
    await reply();
    expect(loadAiSettings()).toMatchObject({ localOnly: true, providers: [{ id: "groq" }] });
    expect(loadAiSettings().providers).toHaveLength(1);
  });
  it("closing the dialog drops the test: nothing is saved or opened", async () => {
    const reply = slowServer();
    const connected = vi.fn();
    const view = render(<KeyConnectForm lang="en" onConnected={connected} />);
    await connectKey(GROQ_KEY);
    view.unmount();
    await reply();
    expect(connected).not.toHaveBeenCalled();
    expect(hasAi()).toBe(false);
  });
  it("an edit in an open dialog keeps what another tab changed", async () => {
    store({ providers: [custom("a")] });
    render(<AiSettingsDialog lang="en" />);
    act(() => openAiSettings());
    store({ providers: [custom("a")], localOnly: true }); // the other tab, before its event arrives
    fireEvent.click(screen.getByLabelText("Custom (OpenAI-compatible)"));
    expect(loadAiSettings()).toMatchObject({ localOnly: true, providers: [{ enabled: false }] });
  });
});

describe("testing a paused connection", () => {
  it("clears the pause everywhere it is shown", async () => {
    store({ providers: [{ ...PRESETS.groq, id: "groq", preset: "groq", enabled: true, apiKey: "k" }] });
    window.sessionStorage.setItem("gddforge:ai:cooldown", JSON.stringify({ groq: { until: Date.now() + 60_000, reason: "quota" } }));
    server(() => answer("OK"));
    render(<AiSettingsDialog lang="en" />);
    act(() => openAiSettings());
    expect(screen.getByText(/Added: Groq \(daily quota used up\)/)).toBeTruthy();
    await act(async () => { fireEvent.click(screen.getByText("Test connection")); });
    expect(screen.getByText("Added: Groq")).toBeTruthy();
  });
});

describe("storage that refuses to save", () => {
  it("doesn't let the local-only switch claim to be on", () => {
    store({ providers: [custom("a")] });
    render(<AiSettingsDialog lang="en" />);
    act(() => openAiSettings());
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("full", "QuotaExceededError"); });
    const sw = screen.getByRole("switch", { name: /Only use AI running on this computer/ });
    fireEvent.click(sw);
    expect(sw.getAttribute("aria-checked")).toBe("false");
    expect(toast.mock.calls[0][0].title).toBe(dicts.en.aiNotSaved);
    vi.restoreAllMocks();
  });
});

describe("a pasted key", () => {
  it("loses invisible characters picked up while copying", async () => {
    server(() => answer("OK"));
    render(<KeyConnectForm lang="en" onConnected={() => {}} />);
    await connectKey(`\u200b${GROQ_KEY}\u2060`);
    expect(loadAiSettings().providers[0].apiKey).toBe(GROQ_KEY);
  });
});

describe("asking for ideas", () => {
  it("says when it failed and offers the button again", async () => {
    store({ providers: [custom("a")] });
    server(() => new Response("no", { status: 401 }));
    render(<SmartTextarea field="vision" category="puzzle" value="a lighthouse" onChange={() => {}} language="en" />);
    await act(async () => { fireEvent.click(screen.getByText(/Ask AI for ideas/)); });
    await vi.waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/Couldn't get ideas/));
    expect(screen.getByText(/Ask AI for ideas/)).toBeTruthy();
    expect(sent).toHaveLength(1);
  });
});

describe("a refused request", () => {
  const kindFor = async (status: number, body: string) => {
    store({ providers: [custom("a")] });
    server(() => new Response(body, { status }));
    const err = await requestCompletion({}).catch((e) => e);
    expect(err).toBeInstanceOf(AiError);
    return (err as AiError).kind;
  };
  it("is told apart from a limit", async () => {
    expect(await kindFor(404, "model not found")).toBe("rejected");
    window.sessionStorage.clear();
    expect(await kindFor(401, "no")).toBe("rejected");
    window.sessionStorage.clear();
    expect(await kindFor(413, "too large")).toBe("too_long");
    window.sessionStorage.clear();
    expect(await kindFor(400, '{"error":{"code":"context_length_exceeded"}}')).toBe("too_long");
    window.sessionStorage.clear();
    expect(await kindFor(503, "overloaded")).toBe("server");
    window.sessionStorage.clear();
    expect(await kindFor(404, "No endpoints found matching your data policy")).toBe("rejected");
    window.sessionStorage.clear();
    expect(await kindFor(403, "Your input was flagged by moderation")).toBe("bad_response");
    expect(window.sessionStorage.getItem("gddforge:ai:cooldown")).toBeNull();
    window.sessionStorage.clear();
    expect(await kindFor(429, "slow down")).toBe("exhausted");
  });
});

describe("asking while a connection is paused", () => {
  const paused = (id: string) => window.sessionStorage.setItem("gddforge:ai:cooldown", JSON.stringify({ [id]: { until: Date.now() + 50_000, reason: "server" } }));
  it("a click for ideas tries it again; typing doesn't", async () => {
    store({ providers: [custom("a")] });
    paused("a");
    server(() => answer('{"suggestions":["one idea"]}'));
    const ask = { input: "a lighthouse", field: "vision", category: "puzzle", language: "en" } as const;
    expect((await getSuggestionsSmart(ask)).source).toBe("local");
    expect(sent).toHaveLength(0);
    expect((await getSuggestionsSmart({ ...ask, asked: true })).source).toBe("ai");
  });
  it("a refused key is asked again when it is all there is, a rate limit is not", async () => {
    store({ providers: [custom("a")] });
    server(() => new Response("no", { status: 401 }));
    await requestCompletion({}).catch(() => {});
    await expect(requestCompletion({})).rejects.toMatchObject({ kind: "rejected" });
    expect(sent).toHaveLength(2);
    window.sessionStorage.clear();
    server(() => new Response("slow", { status: 429 }));
    await requestCompletion({}).catch(() => {});
    await expect(requestCompletion({})).rejects.toMatchObject({ kind: "exhausted" });
    expect(sent).toHaveLength(1);
  });
  it("a model missing on this computer has its own message", async () => {
    store({ providers: [{ ...custom("o"), baseUrl: "http://localhost:11434/v1" }] });
    server(() => new Response('{"error":{"message":"model not found, try pulling it first"}}', { status: 404 }));
    await expect(requestCompletion({})).rejects.toMatchObject({ kind: "local_model" });
  });
  it("it comes after the healthy ones", async () => {
    store({ providers: [custom("a"), custom("b")] });
    paused("a");
    globalThis.fetch = vi.fn(async (url: string) => (url.includes("b.test") ? new Response("", { status: 429 }) : answer("ok"))) as unknown as typeof fetch;
    expect((await requestCompletion({})).provider.id).toBe("a");
  });
});

describe("a model without tools", () => {
  it.each([
    [400, "registry.ollama.ai/library/gemma3:latest does not support tools"],
    [404, "No endpoints found that support tool use"],
  ])("still gives AI suggestions (%i)", async (status, message) => {
    store({ providers: [custom("a")] });
    server((b) => (b.tools ? new Response(JSON.stringify({ error: { message } }), { status }) : answer('{"suggestions":["one idea","two ideas"]}')));
    const r = await getSuggestionsSmart({ input: "a lighthouse", field: "vision", category: "puzzle", language: "en" });
    expect(r).toEqual({ items: ["one idea", "two ideas"], source: "ai" });
  });
});

describe("co-writer", () => {
  it("sends what the field holds with the request", async () => {
    store({ providers: [custom("a")] });
    server(() => new Response("data: [DONE]\n\n"));
    render(<SmartTextarea field="vision" category="puzzle" value={'A "lighthouse" keeper'} onChange={() => {}} language="en" />);
    fireEvent.click(screen.getByText(dicts.en.aiInlineCta));
    const box = screen.getByPlaceholderText(dicts.en.aiInlinePh);
    fireEvent.change(box, { target: { value: "make this shorter" } });
    await act(async () => { fireEvent.keyDown(box, { key: "Enter" }); });
    const messages = sent[0].messages as Array<{ role: string; content: string }>;
    expect(messages[messages.length - 1].content).toContain(JSON.stringify('A "lighthouse" keeper'));
    expect(messages[messages.length - 1].content).toContain("make this shorter");
  });
  it("an empty answer is an error, not silence", async () => {
    store({ providers: [custom("a")] });
    server(() => new Response("data: [DONE]\n\n"));
    await expect(
      streamCoWriter({ messages: [{ role: "user", content: "x" }], field: "vision", category: "", language: "en" }, () => {}),
    ).rejects.toMatchObject({ kind: "unknown" });
  });
  it("says when the answer was cut off", async () => {
    store({ providers: [custom("a")] });
    server(() => new Response('data: {"choices":[{"delta":{"content":""},"finish_reason":"length"}]}\n\n'));
    await expect(
      streamCoWriter({ messages: [{ role: "user", content: "x" }], field: "vision", category: "", language: "en" }, () => {}),
    ).rejects.toMatchObject({ kind: "cut_off" });
  });
  it("Replace can be undone", async () => {
    store({ providers: [custom("a")] });
    server(() => new Response('data: {"choices":[{"delta":{"content":"---\\nnew text\\n---"}}]}\n\ndata: [DONE]\n\n'));
    const Host = () => {
      const [v, setV] = useState("my old text");
      return <SmartTextarea field="vision" category="puzzle" value={v} onChange={setV} language="en" ariaLabel="field" />;
    };
    const dismiss = vi.fn();
    toast.mockReturnValue({ dismiss });
    const view = render(<Host />);
    fireEvent.click(screen.getByText(dicts.en.aiInlineCta));
    const box = screen.getByPlaceholderText(dicts.en.aiInlinePh);
    fireEvent.change(box, { target: { value: "rewrite" } });
    await act(async () => { fireEvent.keyDown(box, { key: "Enter" }); });
    fireEvent.click(await screen.findByText(dicts.en.aiInlineReplace));
    const field = screen.getByLabelText("field") as HTMLTextAreaElement;
    expect(field.value).toBe("new text");
    act(() => toast.mock.calls[0][0].action.props.onClick());
    expect(field.value).toBe("my old text");
    // Leaving the step takes the offer away: later it could overwrite newer text.
    view.unmount();
    expect(dismiss).toHaveBeenCalled();
  });
  it("a draft that doesn't fit is never cut: Insert and Replace say so", async () => {
    store({ providers: [custom("a")] });
    const long = "x".repeat(5000);
    server(() => new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: `---\n${long}\n---` } }] })}\n\ndata: [DONE]\n\n`));
    const onChange = vi.fn();
    render(<SmartTextarea field="vision" category="puzzle" value="mine" onChange={onChange} language="en" />);
    fireEvent.click(screen.getByText(dicts.en.aiInlineCta));
    const box = screen.getByPlaceholderText(dicts.en.aiInlinePh);
    fireEvent.change(box, { target: { value: "longer" } });
    await act(async () => { fireEvent.keyDown(box, { key: "Enter" }); });
    fireEvent.click(await screen.findByText(dicts.en.aiInlineReplace));
    fireEvent.click(screen.getByText(dicts.en.aiInlineInsert));
    expect(onChange).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledTimes(2);
    expect(toast.mock.calls[0][0].title).toMatch(/shorter draft/);
  });
  it("sends the request alone when the field is empty", () => {
    expect(withCurrentText("en", "  ", "write a vision")).toBe("write a vision");
  });
});
