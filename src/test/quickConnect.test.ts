import { describe, expect, it } from "vitest";
import { chatEntry, detectPreset, keyConfig, looksLikeKey, withProvider } from "@/lib/ai/quickConnect";
import { PRESETS } from "@/lib/ai/providers";
import type { AiSettings, ProviderConfig } from "@/lib/ai/settings";
import { loadLastWorkMode, loadMode, saveLastWorkMode, saveMode } from "@/components/wizard/mode";
import { detectLang, saveLang } from "@/lib/i18n";

const groq: ProviderConfig = {
  id: "groq", preset: "groq", enabled: true, apiKey: "gsk_x", baseUrl: PRESETS.groq.baseUrl, model: "m",
};

describe("chat entry", () => {
  it("goes straight in when an AI is usable", () => {
    expect(chatEntry({ providers: [groq] }, true)).toBe("go");
  });
  it("offers the quick Gemini setup when nothing is connected", () => {
    expect(chatEntry({ providers: [] }, false)).toBe("quick-connect");
  });
  it("opens full settings when local-only is on, since a cloud key would be skipped", () => {
    expect(chatEntry({ providers: [groq], localOnly: true }, false)).toBe("settings");
  });
});

describe("Quick connect", () => {
  it("builds an enabled Gemini connection with the trimmed key and default model", () => {
    const cfg = keyConfig("gemini", "  AIzaSyExampleKey1234567890  ", { providers: [] });
    expect(cfg).toEqual({
      id: "gemini", preset: "gemini", enabled: true, apiKey: "AIzaSyExampleKey1234567890",
      baseUrl: PRESETS.gemini.baseUrl, model: PRESETS.gemini.model,
    });
  });

  it("puts a new Gemini connection first so it is tried first", () => {
    const s: AiSettings = { providers: [groq] };
    const next = withProvider(s, keyConfig("gemini", "AIzaSyExampleKey1234567890", s));
    expect(next.providers.map((p) => p.id)).toEqual(["gemini", "groq"]);
  });

  it("replaces an earlier Gemini entry in place and keeps its custom model", () => {
    const old: ProviderConfig = { ...groq, id: "gemini", preset: "gemini", apiKey: "", baseUrl: PRESETS.gemini.baseUrl, model: "gemini-2.5-pro", enabled: false };
    const s: AiSettings = { providers: [groq, old], localOnly: false };
    const next = withProvider(s, keyConfig("gemini", "AIzaSyNewKey123456789012", s));
    expect(next.providers.map((p) => p.id)).toEqual(["groq", "gemini"]);
    expect(next.providers[1]).toMatchObject({ apiKey: "AIzaSyNewKey123456789012", model: "gemini-2.5-pro", enabled: true });
    expect(next.localOnly).toBe(false);
  });

  it("only enables the button for something key-shaped", () => {
    expect(looksLikeKey("")).toBe(false);
    expect(looksLikeKey("short")).toBe(false);
    expect(looksLikeKey("AIza key with spaces in it")).toBe(false);
    expect(looksLikeKey(" AIzaSyExampleKey1234567890 ")).toBe(true);
  });
});


describe("Last work mode (for Continue on the main menu)", () => {
  it("defaults to the wizard and remembers the last real mode, ignoring the picker", () => {
    window.localStorage.clear();
    expect(loadLastWorkMode()).toBe("wizard");
    saveLastWorkMode("chat");
    saveLastWorkMode("picker");
    expect(loadLastWorkMode()).toBe("chat");
    saveLastWorkMode("wizard");
    expect(loadLastWorkMode()).toBe("wizard");
    window.localStorage.setItem("gddforge:last-work-mode", "brainstorm");
    expect(loadLastWorkMode()).toBe("chat");
  });

  it("opens chat for a mode saved under its old name, and the picker for anything unknown", () => {
    window.localStorage.clear();
    expect(loadMode()).toBe("picker");
    window.localStorage.setItem("gddforge:mode", "brainstorm");
    expect(loadMode()).toBe("chat");
    saveMode("wizard");
    expect(loadMode()).toBe("wizard");
    window.localStorage.setItem("gddforge:mode", "mindmap");
    expect(loadMode()).toBe("picker");
  });
});

describe("Language choice", () => {
  it("is remembered over the browser language", () => {
    window.localStorage.clear();
    saveLang("tr");
    expect(detectLang()).toBe("tr");
    saveLang("en");
    expect(detectLang()).toBe("en");
  });
});

describe("Key recognition", () => {
  it("tells the provider from the key prefix", () => {
    expect(detectPreset(" AIzaSyABC")).toBe("gemini");
    expect(detectPreset("AQ.Ab8RN6abc")).toBe("gemini");
    expect(detectPreset("gsk_abc")).toBe("groq");
    expect(detectPreset("sk-or-v1-abc")).toBe("openrouter");
    expect(detectPreset("sk-proj-abc")).toBeNull();
  });
  it("builds a Groq connection with Groq's endpoint", () => {
    const cfg = keyConfig("groq", "gsk_1234567890abcdefghij", { providers: [] });
    expect(cfg).toMatchObject({ id: "groq", preset: "groq", baseUrl: PRESETS.groq.baseUrl, enabled: true });
  });
});
