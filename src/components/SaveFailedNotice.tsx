import type { T } from "@/lib/i18n";

/** Stays under the top bar for as long as the browser refuses to save the document. */
export function SaveFailedNotice({ t, onDownload }: { t: T; onDownload: () => void }) {
  return (
    <div role="alert" className="relative z-10 border-b border-destructive/40 bg-destructive/10 px-4 py-2.5 text-center text-sm">
      <p className="font-medium text-foreground">{t.saveFailedTitle}</p>
      <p className="text-[13px] text-muted-foreground">
        {t.saveFailedDesc}{" "}
        <button type="button" onClick={onDownload} className="font-medium text-foreground underline underline-offset-4 focus-ring rounded-sm">
          {t.saveFailedDownload}
        </button>
      </p>
    </div>
  );
}
