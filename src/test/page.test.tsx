import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import Index from "@/pages/Index";
import { GddPreview } from "@/components/GddPreview";
import { blankGdd, sanitizeGdd } from "@/lib/gddStorage";
import { changedSections, needsReview } from "@/lib/chatMode";
import { exportGdd } from "@/lib/exportActions";
import { dicts } from "@/lib/i18n";

const toast = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/use-toast", () => ({ toast, useToast: () => ({ toasts: [] }) }));
vi.mock("@/lib/docGenerators", () => { throw new Error("offline"); });

const t = dicts.en;

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem("gddforge:lang", "en");
  toast.mockReset();
  window.matchMedia = ((query: string) => ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  Element.prototype.scrollTo = () => {};
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("the wizard on the page", () => {
  it("doesn't leave step 1 without a name and a genre, by button or by the document", () => {
    window.localStorage.setItem("gddforge:mode", "wizard");
    render(<Index />);
    const at = () => screen.getAllByText(/^[1-9]\/9$/)[0].textContent;
    fireEvent.click(screen.getByText(/^Next: /));
    expect(at()).toBe("1/9");
    expect(screen.getByText(t.startMissing)).toBeTruthy();
    fireEvent.click(screen.getByText(t.docSection.story));
    expect(at()).toBe("1/9");
    fireEvent.change(screen.getByLabelText(t.step1GameName), { target: { value: "Fox" } });
    expect(screen.getByText(t.genreMissing)).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: t.categories.puzzle }));
    fireEvent.click(screen.getByText(/^Next: /));
    expect(at()).toBe("2/9");
  });

  it("keeps a warning on screen for as long as the browser refuses to save", () => {
    vi.useFakeTimers();
    try {
      window.localStorage.setItem("gddforge:mode", "wizard");
      render(<Index />);
      const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("full", "QuotaExceededError"); });
      fireEvent.change(screen.getByLabelText(t.step1GameName), { target: { value: "Fox" } });
      act(() => { vi.advanceTimersByTime(9000); });
      expect(screen.getByText(t.saveFailedTitle)).toBeTruthy();
      set.mockRestore();
      act(() => { vi.advanceTimersByTime(10_000); }); // it tries again by itself
      expect(screen.queryByText(t.saveFailedTitle)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("the preview", () => {
  it("shows the technical choices even without a goals text", () => {
    const gdd = { ...blankGdd(), tech: { engine: "Unity", platforms: ["PC"], audience: "Mixed" } } as ReturnType<typeof blankGdd>;
    render(<GddPreview gdd={gdd} step={0} lang="en" />);
    expect(screen.getByText("Unity")).toBeTruthy();
  });
});

describe("limits and notices", () => {
  it("caps every long field at 4000 characters", () => {
    const long = "x".repeat(9000);
    const g = sanitizeGdd({ vision: long, mechanics: long, story: long, ui: long, goals: long });
    expect([g.vision, g.mechanics, g.story, g.ui, g.goals].map((v) => v.length)).toEqual([4000, 4000, 4000, 4000, 4000]);
  });

  it("an export that can't load offline says so instead of asking for a reload", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    await exportGdd("pdf", blankGdd(), "en");
    expect(toast.mock.calls[0][0].title).toBe(t.exportOffline);
  });

  it("a rename the user asked for needs no review, in either language", () => {
    const before = { ...blankGdd(), gameName: "Fox" };
    const changed = changedSections(before, { ...before, gameName: "Fener" });
    for (const said of ["Oyunun adı Fener olsun", "İsmi Fener olsun", "adını Fener yap", "rename it to Fener", "call the title Fener"]) {
      expect(needsReview(before, changed, said), said).toBe(false);
    }
    expect(needsReview(before, changed, "add a fox enemy")).toBe(true);
  });
});
