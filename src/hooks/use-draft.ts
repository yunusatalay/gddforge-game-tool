import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { GddState } from "@/lib/gddTypes";
import {
  DOC_ID_KEY,
  DRAFT_KEY,
  type DraftBase,
  blankGdd,
  clearDraft,
  currentDocId,
  draftRevision,
  isBlank,
  loadDraft,
  newDocId,
  saveDraft,
} from "@/lib/gddStorage";

interface Snapshot {
  gdd: GddState;
  step: number;
}

function stored(): { snap: Snapshot; base: DraftBase } {
  const d = loadDraft();
  return {
    snap: { gdd: d?.gdd ?? blankGdd(), step: d?.step ?? 1 },
    base: { docId: currentDocId(), rev: draftRevision() },
  };
}

/**
 * The document being edited, kept in step with the draft in localStorage.
 *
 * Every open tab of the app shares that one draft. A tab only writes what the
 * user changed in it, and only over the revision it last saw: a tab left open
 * on the start screen must not wipe a draft written in another tab when it is
 * hidden or closed, and an old tab must not overwrite newer work. A tab with no
 * unsaved changes follows the other tabs; one with unsaved changes is marked
 * stale and stops saving until the user picks a version.
 */
export function useDraft() {
  const [start] = useState(stored);
  const [gdd, setGdd] = useState(start.snap.gdd);
  const [step, setStep] = useState(start.snap.step);
  const [docId, setDocId] = useState(start.base.docId);
  // The state that matches storage: loaded, followed from another tab, or written here.
  const [clean, setCleanState] = useState<Snapshot>(start.snap);
  const [stale, setStaleState] = useState(false);
  /** The browser refused the last save, so this page holds the only copy. */
  const [saveFailed, setSaveFailed] = useState(false);

  // Refs mirror the state for the storage and page lifecycle listeners, which
  // can fire between a state update and the next render.
  const baseRef = useRef<DraftBase>(start.base);
  const cleanRef = useRef<Snapshot>(start.snap);
  const staleRef = useRef(false);
  const currentRef = useRef<Snapshot>(start.snap);
  useLayoutEffect(() => {
    currentRef.current = { gdd, step };
  });

  const setClean = useCallback((s: Snapshot) => { cleanRef.current = s; setCleanState(s); }, []);
  const setStale = useCallback((v: boolean) => { staleRef.current = v; setStaleState(v); }, []);
  const isDirty = useCallback(
    () => cleanRef.current.gdd !== currentRef.current.gdd || cleanRef.current.step !== currentRef.current.step,
    [],
  );

  const show = useCallback((snap: Snapshot, base: DraftBase) => {
    baseRef.current = base;
    currentRef.current = snap;
    setClean(snap);
    setGdd(snap.gdd);
    setStep(snap.step);
    setDocId(base.docId);
    setStale(false);
    setSaveFailed(false);
  }, [setClean, setStale]);

  const write = useCallback((snap: Snapshot) => {
    const r = saveDraft(snap.gdd, snap.step, baseRef.current);
    if (typeof r === "number") {
      baseRef.current = { ...baseRef.current, rev: r };
      setClean(snap);
      setSaveFailed(false);
    } else if (r === "conflict") {
      setStale(true);
    } else {
      setSaveFailed(true);
    }
  }, [setClean, setStale]);

  const persist = useCallback(() => {
    if (!isDirty() || staleRef.current) return;
    write(currentRef.current);
  }, [isDirty, write]);

  const dirty = clean.gdd !== gdd || clean.step !== step;
  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(persist, 500);
    return () => clearTimeout(timer);
  }, [gdd, step, dirty, persist]);

  // A full storage may free up: keep trying, so the warning goes when it should.
  useEffect(() => {
    if (!saveFailed) return;
    const timer = setInterval(persist, 10_000);
    return () => clearInterval(timer);
  }, [saveFailed, persist]);

  // Closing or hiding the tab within the debounce still saves the last keystrokes.
  useEffect(() => {
    const onVisibility = () => { if (document.visibilityState === "hidden") persist(); };
    window.addEventListener("pagehide", persist);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", persist);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [persist]);

  useEffect(() => {
    const follow = () => {
      if (isDirty()) setStale(true);
      else { const s = stored(); show(s.snap, s.base); }
    };
    // Back from the back/forward cache: other tabs may have saved while this page was frozen.
    const onReturn = (e: PageTransitionEvent) => {
      if (e.persisted && (currentDocId() !== baseRef.current.docId || draftRevision() !== baseRef.current.rev)) follow();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.storageArea && e.storageArea !== window.localStorage) return;
      // A null key means the whole storage was cleared.
      if (e.key !== null && e.key !== DRAFT_KEY && e.key !== DOC_ID_KEY) return;
      follow();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onReturn);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onReturn);
    };
  }, [isDirty, setStale, show]);

  /** "Start over": the only way the saved draft is removed. */
  const startOver = useCallback((fresh: GddState) => {
    clearDraft();
    show({ gdd: fresh, step: 1 }, { docId: newDocId(), rev: 0 });
  }, [show]);

  /** An import replaces the document and is saved at once. */
  const replace = useCallback((next: GddState) => {
    const base = { docId: newDocId(), rev: draftRevision() };
    baseRef.current = base;
    setDocId(base.docId);
    setStale(false);
    const snap = { gdd: next, step: 1 };
    currentRef.current = snap;
    setGdd(next);
    setStep(1);
    write(snap);
  }, [setStale, write]);

  /** Stale tab: drop this tab's changes and show what the other tab saved. */
  const loadLatest = useCallback(() => { const s = stored(); show(s.snap, s.base); }, [show]);

  /** Stale tab: save this tab's version over the other one. */
  const keepMine = useCallback(() => {
    const base = { docId: currentDocId(), rev: draftRevision() };
    baseRef.current = base;
    setDocId(base.docId);
    setStale(false);
    write(currentRef.current);
  }, [setStale, write]);

  return {
    gdd,
    setGdd,
    step,
    setStep,
    docId,
    stale,
    saveFailed: saveFailed && dirty && !isBlank(gdd),
    // Only claim "saved" when storage really holds what is on screen.
    saved: !dirty && !stale && !isBlank(gdd),
    startOver,
    replace,
    loadLatest,
    keepMine,
  };
}
