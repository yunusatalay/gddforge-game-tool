import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, LoaderCircle } from "lucide-react";
import type { GddState } from "@/lib/gddTypes";
import { Lang, dicts } from "@/lib/i18n";
import { ExportFormat, exportGdd } from "@/lib/exportActions";
import { toast } from "@/hooks/use-toast";

const LABELS: Record<ExportFormat, { tr: string; en: string }> = {
  pdf: { tr: "PDF", en: "PDF" },
  docx: { tr: "Word (DOCX)", en: "Word (DOCX)" },
  md: { tr: "Markdown", en: "Markdown" },
  json: { tr: "JSON (yedek, içe aktarılabilir)", en: "JSON (backup, can be imported)" },
};

interface Props {
  gdd: GddState;
  lang: Lang;
  label: string;
  formats: ExportFormat[];
  className?: string;
  align?: "left" | "right";
}

/** A small disclosure menu of download formats. */
export const ExportMenu = ({ gdd, lang, label, formats, className, align = "left" }: Props) => {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  /** Closes the menu and puts the focus back on its button, unless the user has moved on. */
  const close = () => {
    const at = document.activeElement;
    if (at === document.body || ref.current?.contains(at)) triggerRef.current?.focus();
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Near the right edge of a phone the menu would leave the screen: pull it back in.
  const menuRef = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!open || !menu) return;
    const over = menu.getBoundingClientRect().right - (document.documentElement.clientWidth - 12);
    if (over > 0) menu.style.marginLeft = `${-over}px`;
  }, [open]);

  const run = async (f: ExportFormat) => {
    setBusy(f);
    try {
      await exportGdd(f, gdd, lang);
      close();
    } catch (e) {
      console.error(e);
      toast({ title: dicts[lang].errorMsg, variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div ref={ref} className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={
          className ??
          "inline-flex items-center gap-1.5 h-9 px-3 rounded-sm text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors focus-ring"
        }
      >
        {label}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul
          ref={menuRef}
          className={`absolute z-30 mt-1 min-w-60 rounded-md border border-border bg-popover p-1 shadow-lg ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {formats.map((f) => (
            <li key={f}>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => run(f)}
                className="w-full flex items-center gap-2 h-10 px-3 rounded-sm text-sm text-left text-foreground hover:bg-secondary disabled:opacity-50 focus-ring"
              >
                {busy === f && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
                {LABELS[f][lang]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
