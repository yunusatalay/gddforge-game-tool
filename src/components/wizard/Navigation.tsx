import { Check, ChevronLeft, ChevronRight, Eye, EyeOff } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import type { T } from "./types";

export const Navigation = ({
  step,
  total,
  onBack,
  onNext,
  onPreview,
  previewOpen,
  previewHidden,
  onTogglePreview,
  stepValid,
  showError,
  saved = false,
  nextLabel,
  t,
  lang,
}: {
  step: number;
  total: number;
  onBack: () => void;
  onNext: () => void;
  onPreview: () => void;
  previewOpen: boolean;
  previewHidden: boolean;
  onTogglePreview: () => void;
  stepValid: boolean;
  showError: boolean;
  saved?: boolean;
  /** The next step's name, for "Next: Vision". */
  nextLabel?: string;
  t: T;
  lang: Lang;
}) => {
  const isLast = step === total;
  // An empty later step can be skipped straight away; the button says so.
  const skipping = !stepValid && step > 1 && !isLast;
  return (
    <div className={`px-4 sm:px-6 py-4 lg:py-6 ${previewHidden ? "" : "lg:pl-16 lg:pr-8"}`}>
    <div className={`flex items-center justify-between gap-3 ${previewHidden ? "max-w-[720px] mx-auto" : ""}`}>
      <div className="flex items-center gap-2">
        <button
          onClick={onBack}
          disabled={step === 1}
          className="group inline-flex items-center gap-1 h-9 text-sm text-muted-foreground hover:text-foreground disabled:opacity-0 disabled:pointer-events-none transition-colors focus-ring rounded-full px-2"
        >
          <ChevronLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          {t.back}
        </button>
        {saved && (
          <span
            role="status"
            title={t.savedTitle}
            className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-muted-foreground"
          >
            <Check className="h-3 w-3" aria-hidden="true" />
            <span className="hidden sm:inline">{t.saved}</span>
            <span className="sr-only sm:hidden">{t.saved}</span>
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        {showError && !stepValid && step === 1 && (
          <span role="alert" className="text-xs text-destructive">{t.required}</span>
        )}

        {/* Desktop: hide or show the preview column */}
        <button
          type="button"
          onClick={onTogglePreview}
          aria-pressed={!previewHidden}
          className="hidden lg:inline-flex items-center gap-1.5 h-10 px-3 whitespace-nowrap rounded-full text-sm text-muted-foreground hover:text-foreground transition-colors focus-ring"
        >
          {previewHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          {previewHidden ? (lang === "tr" ? "Önizlemeyi göster" : "Show preview") : (lang === "tr" ? "Önizlemeyi gizle" : "Hide preview")}
        </button>

        {/* Mobile-only preview toggle, sitting inside nav so it never overlaps content */}
        <button
          type="button"
          onClick={onPreview}
          aria-label={previewOpen ? t.previewHide : t.previewShow}
          aria-expanded={previewOpen}
          className="lg:hidden inline-flex items-center gap-1.5 h-10 px-4 rounded-full border border-border text-sm text-muted-foreground hover:text-foreground transition-colors focus-ring"
        >
          <Eye className="h-3.5 w-3.5" />
          {lang === "tr" ? "Önizle" : "Preview"}
        </button>

        {/* The last step has its own exports and "start over"; no second copy here. */}
        {!isLast && (
          <Button
            onClick={onNext}
            title={skipping ? `${t.skipHint} (${t.shortcutNext})` : t.shortcutNext}
            aria-keyshortcuts="Control+Enter"
            variant={skipping ? "outline" : "default"}
            className={`group h-11 px-5 sm:px-6 rounded-full text-[15px] font-medium ${skipping ? "border-border bg-transparent hover:bg-secondary" : "btn-cat-primary"}`}
          >
            {skipping ? t.skip : (
              <>
                {/* Phones get the short label so the bar fits at 375px. */}
                <span className="sm:hidden">{t.next}</span>
                <span className="hidden sm:inline">{nextLabel ? `${t.continueTo}: ${nextLabel}` : t.next}</span>
              </>
            )}
            <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Button>
        )}
      </div>
    </div>
    </div>
  );
};
