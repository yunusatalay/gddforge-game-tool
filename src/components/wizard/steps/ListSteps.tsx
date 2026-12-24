import { useLayoutEffect, useRef } from "react";
import { Plus, Trash } from "lucide-react";
import type { GddState } from "@/lib/gddTypes";
import { cleanText } from "@/lib/textClean";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import type { SR, T } from "../types";
import { MAX_CHARACTERS, MAX_SCENES, insertRows, parseCharacterLine, pastedLines } from "../listEdit";
import { SectionGuide, StepHeader } from "./shared";

type Focus = { row: number; col: string; atEnd?: boolean };

/**
 * Focuses `[data-row][data-col]` inside the list: `focusNow` for rows that
 * already exist, `focusLater` for rows a state change is about to add or remove
 * (applied right after React commits it).
 */
function useRowFocus() {
  const rootRef = useRef<HTMLDivElement>(null);
  const pending = useRef<Focus | null>(null);
  const apply = (f: Focus) => {
    const el = rootRef.current?.querySelector<HTMLInputElement>(`[data-row="${f.row}"][data-col="${f.col}"]`);
    if (!el) return;
    el.focus();
    if (f.atEnd) el.setSelectionRange(el.value.length, el.value.length);
  };
  useLayoutEffect(() => {
    if (!pending.current) return;
    const f = pending.current;
    pending.current = null;
    apply(f);
  });
  return {
    rootRef,
    focusNow: apply,
    focusLater: (f: Focus) => { pending.current = f; },
  };
}

const plainEnter = (e: React.KeyboardEvent) =>
  e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && !e.nativeEvent.isComposing;

/** Says what a paste lost to the limits, if anything. */
function reportPaste(t: T, before: number, after: number, pasted: number, replacedEmpty: boolean, texts: number) {
  const rows = pasted - (after - before + (replacedEmpty ? 1 : 0));
  if (rows > 0 || texts > 0) toast({ title: t.pasteCut(Math.max(0, rows), texts) });
}

const ListFooter = ({ onAdd, disabled, label, count, max, hint }: {
  onAdd: () => void; disabled: boolean; label: string; count: number; max: number; hint: string;
}) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between">
      <Button type="button" variant="outline" onClick={onAdd} disabled={disabled} className="border-border h-9 text-xs">
        <Plus className="h-3.5 w-3.5" />
        {label}
      </Button>
      <span className="text-[11px] text-muted-foreground font-mono">{count} / {max}</span>
    </div>
    <p className="text-xs text-muted-foreground">{hint}</p>
  </div>
);

export const Step5 = ({ gdd, setGdd, t, showError, guide }: { gdd: GddState; setGdd: SR["setGdd"]; t: T; showError: boolean; guide?: readonly string[] }) => {
  const { rootRef, focusNow, focusLater } = useRowFocus();
  const rows = gdd.characters;
  const blank = () => ({ id: crypto.randomUUID(), name: "", role: "" });

  const addAfter = (index: number) => {
    if (rows.length >= MAX_CHARACTERS) return;
    setGdd((g) => {
      if (g.characters.length >= MAX_CHARACTERS) return g;
      const next = g.characters.slice();
      next.splice(index + 1, 0, blank());
      return { ...g, characters: next };
    });
    focusLater({ row: index + 1, col: "name" });
  };
  const remove = (index: number) => {
    if (rows.length === 1) return;
    setGdd((g) => ({ ...g, characters: g.characters.length === 1 ? g.characters : g.characters.filter((_, i) => i !== index) }));
  };
  const upd = (id: string, key: "name" | "role", val: string) =>
    setGdd((g) => ({
      ...g,
      characters: g.characters.map((c) => (c.id === id ? { ...c, [key]: cleanText(val, true).slice(0, 80) } : c)),
    }));

  const onPaste = (e: React.ClipboardEvent<HTMLInputElement>, index: number) => {
    const lines = pastedLines(e.clipboardData.getData("text"));
    if (lines.length < 2) return; // a single line pastes normally
    e.preventDefault();
    let cut = 0;
    const items = lines.map((l) => {
      const { name, role } = parseCharacterLine(l);
      if (name.length > 80) cut++;
      if (role.length > 80) cut++;
      return { id: crypto.randomUUID(), name: cleanText(name, true).slice(0, 80), role: cleanText(role, true).slice(0, 80) };
    });
    const { list, last } = insertRows(rows, index, items, MAX_CHARACTERS, (c) => !c.name.trim() && !c.role.trim());
    setGdd((g) => ({ ...g, characters: list }));
    reportPaste(t, rows.length, list.length, items.length, !rows[index].name.trim() && !rows[index].role.trim(), cut);
    focusLater({ row: last, col: "role", atEnd: true });
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>, index: number, col: "name" | "role") => {
    const c = rows[index];
    if (plainEnter(e)) {
      e.preventDefault();
      if (col === "name") focusNow({ row: index, col: "role" });
      else if (index < rows.length - 1) focusNow({ row: index + 1, col: "name" });
      else addAfter(index);
    } else if (e.key === "Backspace" && col === "name" && !c.name && !c.role && rows.length > 1) {
      e.preventDefault();
      remove(index);
      focusLater({ row: Math.max(0, index - 1), col: index > 0 ? "role" : "name", atEnd: true });
    }
  };

  const valid = rows.some((c) => c.name.trim() && c.role.trim());

  return (
    <div className="space-y-5">
      <StepHeader label={t.step5Title} question={t.step5Q} />
      {guide && <SectionGuide title={t.guideTitle} items={guide} />}
      <div ref={rootRef} className="space-y-2">
        {rows.map((c, i) => (
          <div key={c.id} className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
            <Input
              value={c.name}
              data-row={i}
              data-col="name"
              maxLength={80}
              onChange={(e) => upd(c.id, "name", e.target.value)}
              onKeyDown={(e) => onKey(e, i, "name")}
              onPaste={(e) => onPaste(e, i)}
              placeholder={`${t.charName} ${i + 1}`}
              aria-label={`${t.charName} ${i + 1}`}
              enterKeyHint="next"
              className="bg-input border-border h-10"
            />
            <Input
              value={c.role}
              data-row={i}
              data-col="role"
              maxLength={80}
              onChange={(e) => upd(c.id, "role", e.target.value)}
              onKeyDown={(e) => onKey(e, i, "role")}
              onPaste={(e) => onPaste(e, i)}
              placeholder={t.charRole}
              aria-label={`${t.charRole} ${i + 1}`}
              enterKeyHint="next"
              className="bg-input border-border h-10"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              data-row={i}
              data-col="remove"
              onClick={() => {
                remove(i);
                // On to the next row's button; the last one left can't be removed.
                focusLater(rows.length > 2 ? { row: Math.min(i, rows.length - 2), col: "remove" } : { row: 0, col: "name" });
              }}
              disabled={rows.length === 1}
              className="text-muted-foreground hover:text-destructive h-11 w-11 focus-visible:ring-2 focus-visible:ring-destructive/40"
              aria-label={`${t.remove}: ${c.name || `${t.charName} ${i + 1}`}`}
            >
              <Trash className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
      <ListFooter
        onAdd={() => addAfter(rows.length - 1)}
        disabled={rows.length >= MAX_CHARACTERS}
        label={t.addCharacter}
        count={rows.length}
        max={MAX_CHARACTERS}
        hint={t.listHint}
      />
      {showError && !valid && <div className="text-[11px] text-destructive">{t.required}</div>}
    </div>
  );
};

export const Step6 = ({ gdd, setGdd, t, showError, guide }: { gdd: GddState; setGdd: SR["setGdd"]; t: T; showError: boolean; guide?: readonly string[] }) => {
  const { rootRef, focusNow, focusLater } = useRowFocus();
  const rows = gdd.scenes;

  const addAfter = (index: number) => {
    if (rows.length >= MAX_SCENES) return;
    setGdd((g) => {
      if (g.scenes.length >= MAX_SCENES) return g;
      const next = g.scenes.slice();
      next.splice(index + 1, 0, { id: crypto.randomUUID(), name: "" });
      return { ...g, scenes: next };
    });
    focusLater({ row: index + 1, col: "name" });
  };
  const remove = (index: number) => {
    if (rows.length === 1) return;
    setGdd((g) => ({ ...g, scenes: g.scenes.length === 1 ? g.scenes : g.scenes.filter((_, i) => i !== index) }));
  };
  const upd = (id: string, val: string) =>
    setGdd((g) => ({ ...g, scenes: g.scenes.map((s) => (s.id === id ? { ...s, name: cleanText(val, true).slice(0, 100) } : s)) }));

  const onPaste = (e: React.ClipboardEvent<HTMLInputElement>, index: number) => {
    const lines = pastedLines(e.clipboardData.getData("text"));
    if (lines.length < 2) return;
    e.preventDefault();
    const items = lines.map((l) => ({ id: crypto.randomUUID(), name: cleanText(l, true).slice(0, 100) }));
    const { list, last } = insertRows(rows, index, items, MAX_SCENES, (s) => !s.name.trim());
    setGdd((g) => ({ ...g, scenes: list }));
    reportPaste(t, rows.length, list.length, items.length, !rows[index].name.trim(), lines.filter((l) => l.length > 100).length);
    focusLater({ row: last, col: "name", atEnd: true });
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (plainEnter(e)) {
      e.preventDefault();
      if (index < rows.length - 1 && !rows[index + 1].name) {
        focusNow({ row: index + 1, col: "name" });
      } else if (rows.length < MAX_SCENES) {
        addAfter(index);
      } else if (index < rows.length - 1) {
        focusNow({ row: index + 1, col: "name" });
      }
    } else if (e.key === "Backspace" && !rows[index].name && rows.length > 1) {
      e.preventDefault();
      remove(index);
      focusLater({ row: Math.max(0, index - 1), col: "name", atEnd: true });
    }
  };

  const valid = rows.some((s) => s.name.trim());

  return (
    <div className="space-y-5">
      <StepHeader label={t.step6Title} question={t.step6Q} />
      {guide && <SectionGuide title={t.guideTitle} items={guide} />}
      <div ref={rootRef} className="space-y-2">
        {rows.map((s, i) => (
          <div key={s.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
            <span className="text-[11px] text-muted-foreground font-mono w-6 text-center" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <Input
              value={s.name}
              data-row={i}
              data-col="name"
              maxLength={100}
              onChange={(e) => upd(s.id, e.target.value)}
              onKeyDown={(e) => onKey(e, i)}
              onPaste={(e) => onPaste(e, i)}
              placeholder={t.scenePh}
              aria-label={`${t.scenePh} ${i + 1}`}
              enterKeyHint="next"
              className="bg-input border-border h-10"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              data-row={i}
              data-col="remove"
              onClick={() => {
                remove(i);
                // On to the next row's button; the last one left can't be removed.
                focusLater(rows.length > 2 ? { row: Math.min(i, rows.length - 2), col: "remove" } : { row: 0, col: "name" });
              }}
              disabled={rows.length === 1}
              className="text-muted-foreground hover:text-destructive h-11 w-11 focus-visible:ring-2 focus-visible:ring-destructive/40"
              aria-label={`${t.remove}: ${s.name || `${t.scenePh} ${i + 1}`}`}
            >
              <Trash className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
      <ListFooter
        onAdd={() => addAfter(rows.length - 1)}
        disabled={rows.length >= MAX_SCENES}
        label={t.addScene}
        count={rows.length}
        max={MAX_SCENES}
        hint={t.listHint}
      />
      {showError && !valid && <div className="text-[11px] text-destructive">{t.required}</div>}
    </div>
  );
};
