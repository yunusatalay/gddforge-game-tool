import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listModels, requestCompletion, testProvider } from "@/lib/ai/client";
import { allowedByCsp, CONNECT_ORIGINS } from "@/lib/ai/csp";
import { isLocalUrl, isSafeBaseUrl, loadAiSettings, saveAiSettings, usableProviders, type ProviderConfig } from "@/lib/ai/settings";

const provider = (extra: Partial<ProviderConfig> = {}): ProviderConfig => ({
  id: "p1",
  preset: "custom",
  enabled: true,
  apiKey: "",
  baseUrl: "https://p1.test/v1",
  model: "m",
  ...extra,
});

const realFetch = globalThis.fetch;
beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
  globalThis.fetch = realFetch;
});

describe("isSafeBaseUrl", () => {
  it("allows https anywhere and http only to this machine", () => {
    expect(isSafeBaseUrl("https://api.example.com/v1")).toBe(true);
    expect(isSafeBaseUrl("http://localhost:11434/v1")).toBe(true);
    expect(isSafeBaseUrl("http://127.0.0.1:11434/v1")).toBe(true);
    // The production CSP can't list IPv6 literals, so [::1] isn't offered.
    expect(isSafeBaseUrl("http://[::1]:11434/v1")).toBe(false);
    expect(isSafeBaseUrl("http://my-server.example/v1")).toBe(false);
    expect(isSafeBaseUrl("http://192.168.1.10:11434/v1")).toBe(false);
  });

  it("rejects other schemes, credentials and garbage", () => {
    expect(isSafeBaseUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeBaseUrl("data:text/plain,hi")).toBe(false);
    expect(isSafeBaseUrl("https://user:pass@api.example.com/v1")).toBe(false);
    expect(isSafeBaseUrl("not a url")).toBe(false);
    expect(isSafeBaseUrl("")).toBe(false);
  });
});

describe("allowed endpoints", () => {
  it("the CSP list covers the built-in providers and local Ollama", () => {
    expect(allowedByCsp("https://generativelanguage.googleapis.com/v1beta/openai")).toBe(true);
    expect(allowedByCsp("https://openrouter.ai/api/v1")).toBe(true);
    expect(allowedByCsp("http://localhost:11434/v1")).toBe(true);
    expect(allowedByCsp("https://my-proxy.example/v1")).toBe(false);
    expect(allowedByCsp("http://localhost:1234/v1")).toBe(false);
    expect(allowedByCsp("not a url")).toBe(false);
    expect(allowedByCsp("https://me.example/api", "https://me.example")).toBe(true);
    expect(CONNECT_ORIGINS.every((o) => new URL(o).origin === o)).toBe(true);
    // CSP host-sources can't be IPv6 literals; Chrome drops them with a console error.
    expect(CONNECT_ORIGINS.some((o) => new URL(o).hostname.startsWith("["))).toBe(false);
    expect(allowedByCsp("http://[::1]:11434/v1")).toBe(false);
  });

  it("test and model list refuse unsafe addresses without sending anything", async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const bad = provider({ baseUrl: "http://evil.example/v1", apiKey: "k" });
    expect(await testProvider(bad)).toEqual({ ok: false, message: "unsafe_url" });
    expect(await listModels(bad)).toEqual([]);
    expect(await listModels(provider({ baseUrl: "https://user:pw@x.example/v1" }))).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("addresses the page's CSP would block", () => {
  afterEach(() => vi.unstubAllEnvs());
  const blocked = provider({ baseUrl: "https://p1.test/v1", apiKey: "secret-key" });
  const listed = provider({ id: "or", baseUrl: "https://openrouter.ai/api/v1", apiKey: "k" });

  it("are never sent the key, in a production build", async () => {
    vi.stubEnv("PROD", true);
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: { content: "OK" } }] })));
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    saveAiSettings({ providers: [blocked, listed] });
    expect(usableProviders().map((p) => p.id)).toEqual(["or"]);
    expect(await testProvider(blocked)).toEqual({ ok: false, message: "csp_blocked" });
    expect(await listModels(blocked)).toEqual([]);
    await expect(requestCompletion({ messages: [] }, { only: [blocked] })).rejects.toMatchObject({ kind: "not_configured" });
    expect(fetchMock).not.toHaveBeenCalled();
    await requestCompletion({ messages: [] });
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual(["https://openrouter.ai/api/v1/chat/completions"]);
  });

  it("are left alone in dev, where the page has no CSP", () => {
    saveAiSettings({ providers: [blocked] });
    expect(usableProviders().map((p) => p.id)).toEqual(["p1"]);
  });
});

describe("local-only AI", () => {
  const cloud = { id: "g", preset: "gemini", enabled: true, apiKey: "k", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", model: "m" } as const;
  const local = { id: "o", preset: "ollama", enabled: true, apiKey: "", baseUrl: "http://localhost:11434/v1", model: "llama3.2" } as const;

  it("uses every usable provider when off", () => {
    saveAiSettings({ providers: [cloud, local] });
    expect(usableProviders().map((p) => p.id)).toEqual(["g", "o"]);
  });

  it("only uses localhost providers when on, and the flag survives a reload", () => {
    saveAiSettings({ providers: [cloud, local], localOnly: true });
    expect(loadAiSettings().localOnly).toBe(true);
    expect(usableProviders().map((p) => p.id)).toEqual(["o"]);
  });

  it("never falls back to a cloud provider when the local one fails", async () => {
    saveAiSettings({ providers: [local, cloud], localOnly: true });
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    await expect(requestCompletion({ messages: [{ role: "user", content: "secret idea" }] })).rejects.toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("localhost");
  });

  it("isLocalUrl only accepts this machine", () => {
    expect(isLocalUrl("http://localhost:11434/v1")).toBe(true);
    expect(isLocalUrl("http://127.0.0.1:11434/v1")).toBe(true);
    expect(isLocalUrl("https://localhost.evil.com/v1")).toBe(false);
    expect(isLocalUrl("not a url")).toBe(false);
  });
});
