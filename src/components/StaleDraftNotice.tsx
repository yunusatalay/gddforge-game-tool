import type { T } from "@/lib/i18n";

/** Shown while another tab holds a newer draft and this tab has unsaved changes. */
export function StaleDraftNotice({ t, onLoadLatest, onKeepMine }: { t: T; onLoadLatest: () => void; onKeepMine: () => void }) {
  return (
    <div
      role="alert"
      aria-labelledby="stale-draft-title"
      className="fixed bottom-4 left-1/2 z-50 w-[min(36rem,calc(100%-2rem))] -translate-x-1/2 rounded-md border border-border bg-background p-4 shadow-lg"
    >
      <p id="stale-draft-title" className="text-sm font-medium">
        {t.staleTitle}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t.staleDesc}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onLoadLatest}
          className="rounded-sm bg-foreground px-3 py-1.5 text-xs font-medium text-background hover:opacity-90 focus-ring"
        >
          {t.staleLoadLatest}
        </button>
        <button
          type="button"
          onClick={onKeepMine}
          className="rounded-sm border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground focus-ring"
        >
          {t.staleKeepMine}
        </button>
      </div>
    </div>
  );
}
