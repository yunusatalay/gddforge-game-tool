import { useState } from "react";
import { X } from "lucide-react";
import { dicts, type Lang } from "@/lib/i18n";
import { sharedPagesDomain } from "@/lib/sharedOrigin";

/**
 * Warning for a copy on a shared Pages domain. Closing it lasts for this visit
 * only: the risk stays as long as the copy lives there, so it comes back on
 * the next visit, and the AI settings always show it inline.
 */
export function SharedOriginNotice({
  lang,
  hostname = window.location.hostname,
  inline = false,
}: {
  lang: Lang;
  hostname?: string;
  /** Inside the AI settings: always shown, no close button. */
  inline?: boolean;
}) {
  const domain = sharedPagesDomain(hostname);
  const [open, setOpen] = useState(true);
  if (!domain || (!inline && !open)) return null;
  const t = dicts[lang];
  const title = t.sharedOriginTitle(domain);

  if (inline) {
    return (
      <div role="note" aria-label={title} className="rounded-md border border-border bg-secondary/40 p-3">
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t.sharedOriginBody}</p>
      </div>
    );
  }
  return (
    <div
      role="note"
      aria-labelledby="shared-origin-title"
      className="fixed bottom-4 left-1/2 z-50 w-[min(36rem,calc(100%-2rem))] -translate-x-1/2 rounded-md border border-border bg-background p-4 shadow-lg"
    >
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label={t.sharedOriginClose}
        className="absolute right-2 top-2 rounded-sm p-1 text-muted-foreground hover:text-foreground focus-ring"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
      <p id="shared-origin-title" className="pr-6 text-sm font-medium">
        {title}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t.sharedOriginBody}</p>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="mt-3 rounded-sm bg-foreground px-3 py-1.5 text-xs font-medium text-background hover:opacity-90 focus-ring"
      >
        {t.sharedOriginOk}
      </button>
    </div>
  );
}
