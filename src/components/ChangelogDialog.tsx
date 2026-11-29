import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Sparkles } from "lucide-react";
import { Lang } from "@/lib/i18n";
import { CURRENT_VERSION, getChangelog } from "@/lib/changelog";

export const ChangelogDialog = ({ lang, className }: { lang: Lang; className?: string }) => {
  const entries = getChangelog(lang);
  const title = lang === "tr" ? "Sürüm notları" : "Release notes";
  const subtitle =
    lang === "tr"
      ? "Her sürümde neler değişti. En yenisi en üstte."
      : "What changed in each release. Newest first.";
  const latest = lang === "tr" ? "En yeni" : "Latest";

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className={className ?? "font-mono text-muted-foreground hover:text-foreground transition-colors"}
          aria-label={`${title}, v${CURRENT_VERSION}`}
        >
          v{CURRENT_VERSION}
        </button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="bg-card border-border max-w-lg p-0" closeLabel={lang === "tr" ? "Kapat" : "Close"}>
        <DialogHeader className="px-6 pt-6 pb-3">
          <DialogTitle className="font-display flex items-center gap-2 text-base normal-case tracking-tight">
            <Sparkles className="h-4 w-4" /> {title}
          </DialogTitle>
          <p className="text-xs text-muted-foreground normal-case tracking-normal">{subtitle}</p>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] px-6 pb-6">
          <ol className="relative border-l border-border/60 ml-2 space-y-6">
            {entries.map((entry, idx) => (
              <li key={entry.version} className="pl-5 relative">
                <span className="absolute left-[-7px] top-1.5 h-3 w-3 rounded-full bg-primary ring-4 ring-card" />
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="font-mono text-sm font-semibold text-foreground">
                    v{entry.version}
                  </span>
                  <span className="text-xs text-muted-foreground">{entry.date}</span>
                  {idx === 0 && (
                    <Badge variant="secondary" className="text-[10px] py-0 px-1.5 h-4">
                      {latest}
                    </Badge>
                  )}
                </div>
                <ul className="mt-2 space-y-1.5 text-sm text-foreground/90 leading-relaxed list-disc list-outside ml-4">
                  {entry.items.map((it, i) => (
                    <li key={i}>{it}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
