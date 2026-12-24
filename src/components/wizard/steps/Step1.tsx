import { useRef } from "react";
import { motion } from "motion/react";
import { CATEGORIES, CATEGORY_ORDER, CategoryId } from "@/lib/categories";
import type { Lang } from "@/lib/i18n";
import type { GddState } from "@/lib/gddTypes";
import { CATEGORY_OTHER_MAX, cleanCategoryOther } from "@/lib/genre";
import { cleanText } from "@/lib/textClean";
import { Label } from "@/components/ui/label";
import type { SR, T } from "../types";
import { StepHeader } from "./shared";

const fieldClass =
  "w-full h-[52px] px-4 rounded-[20px] bg-background/80 border border-border aria-invalid:border-destructive hover:border-muted-foreground/60 text-lg font-medium text-foreground placeholder:text-muted-foreground/80 transition-colors focus-ring";

export const Step1 = ({
  gdd, update, t, showError,
}: { gdd: GddState; update: SR["update"]; t: T; lang: Lang; showError?: boolean }) => {
  const cat = gdd.category;
  const refs = cat ? CATEGORIES[cat].references : [];
  const groupRef = useRef<HTMLDivElement>(null);
  const otherRef = useRef<HTMLInputElement>(null);

  // Arrow keys move between the genre chips, as in a radio group.
  const onChipKey = (e: React.KeyboardEvent<HTMLButtonElement>, i: number) => {
    const step =
      e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const n = CATEGORY_ORDER.length;
    const next = (i + step + n) % n;
    groupRef.current?.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
  };

  // Enter in the name field moves on to the genre choice.
  const focusGenre = () => {
    const buttons = groupRef.current?.querySelectorAll<HTMLButtonElement>("button");
    if (!buttons) return;
    const selected = Array.from(buttons).find((b) => b.getAttribute("aria-checked") === "true");
    (selected ?? buttons[0])?.focus();
  };

  const pick = (id: CategoryId) => {
    update("category", id);
    // Picking "Other" goes straight to naming it.
    if (id === "other") requestAnimationFrame(() => otherRef.current?.focus());
  };

  return (
    <div className="space-y-8">
      <StepHeader label={t.step1Title} question={t.step1Question} lead={t.step1Lead} />

      <div className="space-y-2">
        <Label htmlFor="gameName" className="label-quiet">
          {t.step1GameName}
        </Label>
        <input
          id="gameName"
          value={gdd.gameName}
          onChange={(e) => update("gameName", cleanText(e.target.value, true).slice(0, 80))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              focusGenre();
            }
          }}
          placeholder={t.step1GameNamePh}
          maxLength={80}
          enterKeyHint="next"
          aria-invalid={showError && !gdd.gameName.trim() ? true : undefined}
          className={fieldClass}
        />
      </div>

      <div className="space-y-3">
        <div id="genre-label" className="label-quiet">
          {t.step1Category}
        </div>
        <div
          ref={groupRef}
          role="radiogroup"
          aria-labelledby="genre-label"
          aria-invalid={showError && !cat ? true : undefined}
          className="flex flex-wrap gap-2 rounded-[20px] aria-invalid:outline-1 aria-invalid:outline-offset-6 aria-invalid:outline-destructive"
        >
          {CATEGORY_ORDER.map((id, i) => {
            const checked = cat === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={checked}
                // One tab stop for the group: the chosen chip, else the first.
                tabIndex={checked || (!cat && i === 0) ? 0 : -1}
                onClick={() => pick(id as CategoryId)}
                onKeyDown={(e) => onChipKey(e, i)}
                className={`h-11 px-4 rounded-full border text-[15px] font-medium transition-colors focus-ring ${
                  checked
                    ? "bg-teal-soft border-teal-soft text-foreground"
                    : "border-border text-ink2 hover:border-muted-foreground/70 active:bg-card"
                }`}
              >
                {t.categories[id]}
              </button>
            );
          })}
        </div>
      </div>

      {cat === "other" && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-2"
        >
          <Label htmlFor="genreOther" className="label-quiet">
            {t.step1OtherLabel}
          </Label>
          <input
            id="genreOther"
            ref={otherRef}
            value={gdd.categoryOther}
            onChange={(e) => update("categoryOther", cleanCategoryOther(e.target.value))}
            placeholder={t.step1OtherPh}
            maxLength={CATEGORY_OTHER_MAX}
            autoComplete="off"
            className={fieldClass}
          />
        </motion.div>
      )}

      {cat && refs.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-2"
        >
          <div className="label-quiet">
            {t.genreExamples}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {refs.map((r) => (
              <span key={r} className="px-3 py-1 text-sm rounded-full border border-border text-muted-foreground">
                {r}
              </span>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
};
