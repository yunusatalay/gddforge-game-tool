import { useState } from "react";
import { ChevronDown, Download, LoaderCircle, RotateCcw } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import type { GddState } from "@/lib/gddTypes";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { SimilarGames } from "@/components/SimilarGames";
import { ExportMenu } from "@/components/ExportMenu";
import { exportGdd } from "@/lib/exportActions";
import type { T } from "../types";
import { StepHeader } from "./shared";

export const Step9 = ({
  gdd, t, lang, restart,
}: { gdd: GddState; t: T; lang: Lang; restart: () => void }) => {
  const tr = lang === "tr";
  const [busy, setBusy] = useState(false);
  const [similarOpen, setSimilarOpen] = useState(false);

  const pdf = async () => {
    if (busy) return;
    setBusy(true);
    try { await exportGdd("pdf", gdd, lang); }
    catch (e) { console.error(e); toast({ title: t.errorMsg, variant: "destructive" }); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-8">
      <StepHeader label={t.step9Title} question={tr ? "Belgen hazır." : "Your document is ready."} />
      <p className="text-base text-muted-foreground -mt-4">
        {tr
          ? "PDF olarak indirip ekibinle paylaş. Başka bir cihazda ya da tarayıcı verilerini sildikten sonra devam etmek için JSON yedeği al."
          : "Download it as a PDF to share with your team. Save a JSON backup to keep editing on another device or after clearing browser data."}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        {/* Not `disabled` while busy: that would throw the keyboard focus away. */}
        <Button onClick={pdf} aria-disabled={busy || undefined} className="aria-disabled:opacity-70 btn-cat-primary h-11 px-6 text-sm font-medium">
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {t.downloadPdf}
        </Button>
        <ExportMenu gdd={gdd} lang={lang} label={tr ? "Diğer biçimler" : "More formats"} formats={["docx", "md", "json"]} />
      </div>

      <div className="border-t border-border pt-6 space-y-3">
        <button
          type="button"
          aria-expanded={similarOpen}
          onClick={() => setSimilarOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground focus-ring rounded-sm py-1"
        >
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${similarOpen ? "rotate-180" : ""}`} />
          {tr ? "Benzer oyunlar (AI)" : "Similar games (AI)"}
        </button>
        {similarOpen && <SimilarGames gdd={gdd} lang={lang} />}
      </div>

      <button
        type="button"
        onClick={restart}
        className="text-sm text-muted-foreground hover:text-destructive transition-colors inline-flex items-center gap-1.5 focus-ring rounded-sm py-1"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        {t.restart}
      </button>
    </div>
  );
};
