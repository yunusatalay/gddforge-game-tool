import { GddState } from "@/lib/gddTypes";
import { Lang, dicts, techLabel } from "@/lib/i18n";
import { genreLabel } from "@/lib/genre";
import { motion } from "motion/react";
import { TOTAL_STEPS } from "@/components/wizard/types";

import { cleanTags as cleanBody } from "@/lib/textClean";

interface Props {
  gdd: GddState;
  step: number;
  lang: Lang;
  /** Opens that section in the wizard; rows become buttons when given. */
  onJump?: (step: number) => void;
  /** The sample: no note about how the document fills in. */
  readOnly?: boolean;
  /** Shown in a side sheet: even padding instead of lining up with the top bar. */
  inSheet?: boolean;
}

/**
 * The right "paper" panel: a live preview of the GDD. Every section is listed;
 * the filled ones show their text, so the user sees the document growing.
 */
export const GddPreview = ({ gdd, step, lang, onJump, readOnly = false, inSheet = false }: Props) => {
  const t = dicts[lang];
  const titleText = gdd.gameName.trim() || t.untitled;
  const genre = genreLabel(gdd, t.categories);

  const sections: Array<{ n: number; key: number; title: string; node: React.ReactNode; filled: boolean }> = [
    {
      n: 1,
      key: 1,
      title: t.docSection.info,
      filled: !!gdd.gameName.trim() && !!gdd.category,
      node: null,
    },
    {
      n: 2,
      key: 2,
      title: t.docSection.vision,
      filled: !!gdd.vision.trim(),
      node: <Prose text={gdd.vision} lang={lang} />,
    },
    {
      n: 3,
      key: 3,
      title: t.docSection.mechanics,
      filled: !!gdd.mechanics.trim(),
      node: <Prose text={gdd.mechanics} lang={lang} />,
    },
    {
      n: 4,
      key: 4,
      title: t.docSection.story,
      filled: !!gdd.story.trim(),
      node: <Prose text={gdd.story} lang={lang} />,
    },
    {
      n: 5,
      key: 5,
      title: t.docSection.characters,
      filled: gdd.characters.some((c) => c.name.trim() || c.role.trim()),
      node: (
        <ul className="text-sm space-y-1">
          {gdd.characters
            .filter((c) => c.name.trim() || c.role.trim())
            .map((c) => (
              // Plain text flow, not flex: with wrap-anywhere a flex item's
              // min width drops to one letter, so names broke mid-word.
              <li key={c.id}>
                <span className="font-medium">{c.name || "—"}</span>{" "}
                <span className="text-paper-muted">— {c.role || "—"}</span>
              </li>
            ))}
          {!gdd.characters.some((c) => c.name.trim() || c.role.trim()) && (
            <EmptyNote lang={lang} />
          )}
        </ul>
      ),
    },
    {
      n: 6,
      key: 6,
      title: t.docSection.scenes,
      filled: gdd.scenes.some((s) => s.name.trim()),
      node: (
        <ol className="text-sm space-y-1 list-decimal pl-5 marker:text-paper-muted">
          {gdd.scenes
            .filter((s) => s.name.trim())
            .map((s) => (
              <li key={s.id}>{s.name}</li>
            ))}
          {!gdd.scenes.some((s) => s.name.trim()) && <EmptyNote lang={lang} />}
        </ol>
      ),
    },
    {
      n: 7,
      key: 7,
      title: t.docSection.ui,
      filled: !!gdd.ui.trim(),
      node: <Prose text={gdd.ui} lang={lang} />,
    },
    {
      n: 8,
      key: 8,
      title: t.docSection.goals,
      filled: !!(gdd.goals.trim() || gdd.tech.engine || gdd.tech.platforms.length || gdd.tech.audience),
      node: (
        <div className="space-y-3">
          <Prose text={gdd.goals} lang={lang} />
          <div className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-3 pt-2">
            <KV label={t.engine} value={gdd.tech.engine ? techLabel(t, gdd.tech.engine) : ""} />
            <KV
              label={t.platform}
              value={gdd.tech.platforms.length ? gdd.tech.platforms.map((p) => techLabel(t, p)).join(", ") : ""}
            />
            <KV label={t.audience} value={gdd.tech.audience ? techLabel(t, gdd.tech.audience) : ""} />
          </div>
        </div>
      ),
    },
  ];

  const tr = lang === "tr";
  return (
    <div tabIndex={0} role="region" aria-label={readOnly ? titleText : t.previewTitle} className={`paper-surface focus-ring w-full h-full overflow-y-auto px-4 py-6 ${inSheet ? "sm:px-8 sm:py-8" : "sm:px-6 lg:py-12 lg:pl-8 lg:pr-16"}`}>
      <motion.article
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        // overflow-wrap is inherited: one long unbroken word anywhere in
        // the document wraps instead of pushing the sheet wider.
        className="doc-sheet p-6 sm:p-10 border border-border wrap-anywhere"
      >
        <header className="mb-8 space-y-3">
          <div className="text-sm text-paper-muted">{readOnly ? t.docKind.split(" · ")[0] : t.docKind}</div>
          {/* h2: the page h1 is the step's question, which phones show without this preview. */}
          <h2 className="font-display text-3xl sm:text-4xl">
            <span className="text-gradient-name">{titleText}</span>
          </h2>
          <div className="text-sm text-paper-muted">
            {t.step1Category}: <span className={genre ? "text-ink2" : ""}>{genre || t.genreNone}</span>
          </div>
        </header>

        <ol className="border-t border-border">
          {sections.map((s) => {
            const isActive = s.n === step;
            const badge = isActive
              ? <em className="not-italic text-coral">{tr ? "yazılıyor" : "writing"}</em>
              : s.filled
                ? <em className="not-italic text-paper-muted">{tr ? "dolu" : "filled"}</em>
                : null;
            const row = (
              <>
                <span className={`tabular-nums min-w-[2ch] ${isActive ? "text-coral" : ""}`}>{String(s.n).padStart(2, "0")}</span>
                <span className={isActive ? "text-paper-foreground font-semibold" : s.filled ? "text-ink2" : ""}>{s.title}</span>
                {badge && <span className="ml-auto text-sm font-medium">{badge}</span>}
              </>
            );
            const rowClass = "w-full flex items-baseline gap-4 px-3 py-3 text-left text-[15px]";
            return (
              <li
                key={s.key}
                aria-current={isActive ? "step" : undefined}
                className="border-b border-border text-paper-muted"
              >
                {onJump ? (
                  <button
                    type="button"
                    onClick={() => onJump(s.n)}
                    className={`${rowClass} rounded-md hover:text-paper-foreground hover:bg-secondary/40 transition-colors focus-ring`}
                  >
                    {row}
                    <span className="sr-only">{tr ? "bölümünü düzenle" : "edit section"}</span>
                  </button>
                ) : (
                  <div className={rowClass}>{row}</div>
                )}
                {s.filled && s.node && (
                  <div className="pb-4 pl-[calc(2ch+1.75rem)] pr-3 text-paper-foreground">{s.node}</div>
                )}
              </li>
            );
          })}
        </ol>
        {!readOnly && step < TOTAL_STEPS && (
          <p className="mt-6 text-sm text-paper-muted leading-relaxed">
            {step > 0 ? t.docNoteWizard : t.docNoteChat}
          </p>
        )}
      </motion.article>
    </div>
  );
};

const Prose = ({ text, lang }: { text: string; lang: Lang }) => {
  const v = cleanBody(text);
  if (!v) return <EmptyNote lang={lang} />;
  return (
    <p className="text-[15px] leading-relaxed whitespace-pre-wrap text-ink2">{v}</p>
  );
};

const KV = ({ label, value }: { label: string; value: string }) => (
  <div className="border border-border rounded-xl px-3 py-2">
    <div className="text-xs text-paper-muted">{label}</div>
    <div className="text-xs font-medium mt-0.5 text-paper-foreground">
      {value || "—"}
    </div>
  </div>
);

const EmptyNote = ({ lang }: { lang: Lang }) => (
  <p className="text-sm text-paper-muted">
    {lang === "tr" ? "Henüz yazılmadı." : "Not written yet."}
  </p>
);
