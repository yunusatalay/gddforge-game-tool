import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { StaleDraftNotice } from "@/components/StaleDraftNotice";
import { dicts } from "@/lib/i18n";
import { useDraft } from "@/hooks/use-draft";
import { DRAFT_KEY, blankGdd, currentDocId, draftRevision, loadDraft, newDocId, saveDraft } from "@/lib/gddStorage";
import type { GddState } from "@/lib/gddTypes";

const named = (gameName: string): GddState => ({ ...blankGdd(), gameName, category: "rpg" });
const storedName = () => loadDraft()?.gdd.gameName ?? null;

// Another tab saving: it writes over the latest revision, then this tab hears about it.
function otherTabSaves(gameName: string) {
  saveDraft(named(gameName), 2, { docId: currentDocId(), rev: draftRevision() });
  window.dispatchEvent(new StorageEvent("storage", { key: DRAFT_KEY, storageArea: window.localStorage }));
}
function otherTabSavesUnheard(gameName: string) {
  saveDraft(named(gameName), 2, { docId: currentDocId(), rev: draftRevision() });
}
const draftWrites = (spy: { mock: { calls: unknown[][] } }) => spy.mock.calls.filter(([k]) => k === DRAFT_KEY).length;
const leave = () => window.dispatchEvent(new Event("pagehide"));
function hide() {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
  document.dispatchEvent(new Event("visibilitychange"));
}

beforeEach(() => {
  window.localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  Reflect.deleteProperty(document, "visibilityState");
});

describe("draft autosave in one tab", () => {
  it("saves the user's edits after a short pause and only then says saved", () => {
    const { result } = renderHook(() => useDraft());
    expect(result.current.saved).toBe(false);
    act(() => result.current.setGdd(named("Hollow Keep")));
    expect(result.current.saved).toBe(false);
    act(() => vi.advanceTimersByTime(500));
    expect(storedName()).toBe("Hollow Keep");
    expect(result.current.saved).toBe(true);
  });

  it("saves an imported or sample document straight away", () => {
    const { result } = renderHook(() => useDraft());
    act(() => result.current.replace(named("Sample")));
    expect(storedName()).toBe("Sample");
    expect(result.current.step).toBe(1);
    expect(result.current.saved).toBe(true);
  });

  it("a restored draft counts as saved without writing it again", () => {
    saveDraft(named("Restored"), 3, { docId: currentDocId(), rev: 0 });
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const { result } = renderHook(() => useDraft());
    expect(result.current.gdd.gameName).toBe("Restored");
    expect(result.current.step).toBe(3);
    expect(result.current.saved).toBe(true);
    act(() => { vi.advanceTimersByTime(1000); leave(); });
    expect(draftWrites(setItem)).toBe(0);
  });

  it("start over still removes the draft, here and in the other tabs", () => {
    saveDraft(named("Old"), 2, { docId: currentDocId(), rev: 0 });
    const here = renderHook(() => useDraft());
    const there = renderHook(() => useDraft());
    act(() => here.result.current.startOver(blankGdd()));
    expect(window.localStorage.getItem(DRAFT_KEY)).toBeNull();
    act(() => window.dispatchEvent(new StorageEvent("storage", { key: DRAFT_KEY, storageArea: window.localStorage })));
    expect(there.result.current.gdd.gameName).toBe("");
    act(() => { vi.advanceTimersByTime(1000); leave(); });
    expect(window.localStorage.getItem(DRAFT_KEY)).toBeNull();
  });
});

describe("draft shared by several tabs", () => {
  it("closing an old tab does not put its older copy back", () => {
    saveDraft(named("Old version"), 1, { docId: currentDocId(), rev: 0 });
    const { result } = renderHook(() => useDraft());
    act(() => otherTabSaves("Two hours of new work"));
    expect(result.current.gdd.gameName).toBe("Two hours of new work");
    act(() => leave());
    expect(storedName()).toBe("Two hours of new work");
  });

  it("closing an old tab that missed the change does not write either", () => {
    saveDraft(named("Old version"), 1, { docId: currentDocId(), rev: 0 });
    renderHook(() => useDraft());
    otherTabSavesUnheard("New work");
    act(() => { leave(); hide(); });
    expect(storedName()).toBe("New work");
  });

  it("an idle blank tab keeps the draft when it is hidden, closed or reloaded", () => {
    const idle = renderHook(() => useDraft());
    otherTabSavesUnheard("My whole GDD");
    act(() => { hide(); leave(); });
    idle.unmount();
    expect(storedName()).toBe("My whole GDD");
    const reloaded = renderHook(() => useDraft());
    expect(reloaded.result.current.gdd.gameName).toBe("My whole GDD");
  });

  it("a hidden tab writes only when it has unsaved edits", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const { result } = renderHook(() => useDraft());
    act(() => hide());
    expect(draftWrites(setItem)).toBe(0);
    act(() => result.current.setGdd(named("Typed just now")));
    act(() => hide());
    expect(storedName()).toBe("Typed just now");
  });

  it("a tab with unsaved edits does not overwrite a newer draft and says why", () => {
    saveDraft(named("Old"), 1, { docId: currentDocId(), rev: 0 });
    const { result } = renderHook(() => useDraft());
    act(() => result.current.setGdd(named("Mine")));
    act(() => otherTabSaves("Theirs"));
    expect(result.current.stale).toBe(true);
    expect(result.current.saved).toBe(false);
    expect(result.current.gdd.gameName).toBe("Mine");
    act(() => { vi.advanceTimersByTime(1000); hide(); leave(); });
    expect(storedName()).toBe("Theirs");

    act(() => result.current.loadLatest());
    expect(result.current.stale).toBe(false);
    expect(result.current.gdd.gameName).toBe("Theirs");
    expect(result.current.saved).toBe(true);
  });

  it("the stale tab can save its own version on purpose", () => {
    const { result } = renderHook(() => useDraft());
    act(() => result.current.setGdd(named("Mine")));
    act(() => otherTabSaves("Theirs"));
    act(() => result.current.keepMine());
    expect(result.current.stale).toBe(false);
    expect(storedName()).toBe("Mine");
  });

  it("a tab that missed the change finds out when it tries to save", () => {
    saveDraft(named("Old"), 1, { docId: currentDocId(), rev: 0 });
    const { result } = renderHook(() => useDraft());
    otherTabSavesUnheard("Theirs");
    act(() => result.current.setGdd(named("Mine")));
    act(() => vi.advanceTimersByTime(500));
    expect(result.current.stale).toBe(true);
    expect(storedName()).toBe("Theirs");
  });

  it("follows a new document started in another tab", () => {
    saveDraft(named("Old"), 1, { docId: currentDocId(), rev: 0 });
    const { result } = renderHook(() => useDraft());
    const before = result.current.docId;
    act(() => {
      newDocId();
      window.dispatchEvent(new StorageEvent("storage", { key: "gddforge:doc-id", storageArea: window.localStorage }));
    });
    expect(result.current.docId).not.toBe(before);
    act(() => result.current.setGdd(named("Edited after")));
    act(() => vi.advanceTimersByTime(500));
    expect(storedName()).toBe("Edited after");
  });
});

describe("stale tab notice", () => {
  it("says when nothing is saved any more, so the other version is empty", () => {
    render(<StaleDraftNotice t={dicts.en} onLoadLatest={() => {}} onKeepMine={() => {}} />);
    expect(screen.getByRole("alert").textContent).toContain(dicts.en.staleGoneTitle);
    expect(screen.queryByText(dicts.en.staleLoadLatest)).toBeNull();
  });

  it("offers both versions in either language", () => {
    otherTabSavesUnheard("Theirs");
    const load = vi.fn();
    const keep = vi.fn();
    for (const lang of ["en", "tr"] as const) {
      const t = dicts[lang];
      const view = render(<StaleDraftNotice t={t} onLoadLatest={load} onKeepMine={keep} />);
      expect(screen.getByRole("alert").textContent).toContain(t.staleTitle);
      fireEvent.click(screen.getByText(t.staleLoadLatest));
      fireEvent.click(screen.getByText(t.staleKeepMine));
      view.unmount();
    }
    expect(load).toHaveBeenCalledTimes(2);
    expect(keep).toHaveBeenCalledTimes(2);
  });
});
