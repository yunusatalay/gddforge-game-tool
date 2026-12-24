import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AiSettingsDialog } from "@/components/AiSettingsDialog";
import { KeyConnectForm } from "@/components/KeyConnectForm";
import { SmartTextarea } from "@/components/SmartTextarea";
import { AiError, requestCompletion } from "@/lib/ai/client";
import { openAiSettings } from "@/lib/ai/events";
import { PRESETS } from "@/lib/ai/providers";
import { hasAi, loadAiSettings, type ProviderConfig } from "@/lib/ai/settings";
import { withCurrentText } from "@/lib/aiChat";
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
    expect(await kindFor(413, "too long")).toBe("bad_response");
    window.sessionStorage.clear();
    expect(await kindFor(429, "slow down")).toBe("exhausted");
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
  it("sends the request alone when the field is empty", () => {
    expect(withCurrentText("en", "  ", "write a vision")).toBe("write a vision");
  });
});
