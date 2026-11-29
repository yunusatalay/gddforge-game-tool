import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AiError, completeJson, getCooldown } from "@/lib/ai/client";
import type { ProviderConfig } from "@/lib/ai/settings";
import { getSuggestionsSmart } from "@/lib/aiSuggestions";
import { SmartTextarea } from "@/components/SmartTextarea";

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
const setProviders = (list: ProviderConfig[], extra: Record<string, unknown> = {}) =>
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ providers: list, ...extra }));

const realFetch = globalThis.fetch;
beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  globalThis.fetch = realFetch;
});

describe("suggestions while typing are opt-in and never pause a connection", () => {
  it("a failed background suggestion sets no cooldown", async () => {
    setProviders([provider()]);
    globalThis.fetch = vi.fn(async () => new Response("slow down", { status: 429 })) as unknown as typeof fetch;
    const r = await getSuggestionsSmart({ input: "a fishing game on a frozen lake", field: "vision", category: "", language: "en" });
    expect(r.source).not.toBe("ai");
    expect(getCooldown("p1")).toBeNull();
  });

  it("the user's own request still sets one", async () => {
    setProviders([provider()]);
    globalThis.fetch = vi.fn(async () => new Response("slow down", { status: 429 })) as unknown as typeof fetch;
    await expect(completeJson({ messages: [] })).rejects.toBeInstanceOf(AiError);
    expect(getCooldown("p1")?.reason).toBe("rate_limited");
  });

  const typeInto = async (extra: Record<string, unknown>) => {
    setProviders([provider()], extra);
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: '{"suggestions":["x"]}' } }] })));
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    vi.useFakeTimers();
    const Box = () => {
      const [v, setV] = useState("");
      return <SmartTextarea field="vision" category="" value={v} onChange={setV} language="en" />;
    };
    render(<Box />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "a quiet fishing game on a frozen lake" } });
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    return fetchMock;
  };

  it("by default typing sends nothing; the button asks once", async () => {
    const fetchMock = await typeInto({});
    expect(fetchMock).not.toHaveBeenCalled();
    await act(async () => fireEvent.click(screen.getByText(/Ask AI for ideas/)));
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("with the setting on, a pause in typing asks", async () => {
    const fetchMock = await typeInto({ suggestWhileTyping: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
