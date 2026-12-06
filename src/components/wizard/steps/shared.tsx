import type { ReactNode } from "react";
import type { CategoryId } from "@/lib/categories";
import type { Lang } from "@/lib/i18n";
import type { SuggestionField } from "@/lib/suggestions";
import { Textarea } from "@/components/ui/textarea";
import { SmartTextarea } from "@/components/SmartTextarea";
import type { T } from "../types";

/** The questions a good answer to this section covers; keeps the result a real GDD. */
export const SectionGuide = ({ title, items }: { title: string; items: readonly string[] }) => (
  <div className="-mt-4 space-y-2">
    <div className="label-quiet">{title}</div>
    <ul className="space-y-1.5 text-[15px] text-muted-foreground leading-snug">
      {items.map((q) => (
        <li key={q} className="flex gap-2.5">
          <span aria-hidden="true" className="mt-[0.55em] h-1 w-1 shrink-0 rounded-full bg-muted-foreground" />
          <span>{q}</span>
        </li>
      ))}
    </ul>
  </div>
);

/** The step's question is the headline; the step name sits above it, small. */
export const StepHeader = ({ label, question, lead }: { label: string; question: string; lead?: string }) => (
  <header className="mb-10 space-y-3">
    <div className="label-quiet">{label}</div>
    {/* h2: the GDD document itself owns the page h1 */}
    <h2 className="font-display text-[clamp(2.25rem,3vw+0.75rem,3.25rem)] text-foreground max-w-[16ch]">{question}</h2>
    {lead && <p className="pt-2 text-lg text-muted-foreground max-w-[34ch]">{lead}</p>}
  </header>
);

export const FieldStep = ({
  title,
  question,
  placeholder,
  value,
  onChange,
  showError,
  t,
  aboveField,
  suggestionField,
  category,
  lang,
  gameName,
  context,
  genre,
  guide,
}: {
  title: string;
  question: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  showError: boolean;
  t: T;
  aboveField?: React.ReactNode;
  suggestionField?: SuggestionField;
  category?: CategoryId | "";
  lang?: Lang;
  gameName?: string;
  context?: string;
  genre?: string;
  /** Guiding questions for this section (see `sectionGuides.ts`). */
  guide?: readonly string[];
}) => {
  const empty = value.trim().length === 0;
  return (
    <div className="space-y-5">
      <StepHeader label={title} question={question} />
      {guide && <SectionGuide title={t.guideTitle} items={guide} />}
      {aboveField}
      {suggestionField ? (
        <SmartTextarea
          field={suggestionField}
          category={category ?? ""}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          ariaLabel={question}
          suggestionsLabel={t.suggestionsTitle}
          language={lang}
          gameName={gameName}
          context={context}
          genre={genre}
        />
      ) : (
        <Textarea
          value={value}
          maxLength={4000}
          onChange={(e) => onChange(e.target.value.slice(0, 4000))}
          placeholder={placeholder}
          aria-label={question}
          rows={8}
          className="bg-input border-border resize-y min-h-[180px]"
        />
      )}
      <div className="flex items-center justify-between text-[11px]">
        {showError && empty ? (
          <span className="text-destructive">{t.required}</span>
        ) : (
          <span className="text-muted-foreground font-mono">{value.length} / 4000</span>
        )}
      </div>
    </div>
  );
};
