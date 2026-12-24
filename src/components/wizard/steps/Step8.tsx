import type { Lang } from "@/lib/i18n";
import type { GddState } from "@/lib/gddTypes";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SmartTextarea } from "@/components/SmartTextarea";
import { genreForAi } from "@/lib/genre";
import type { SR, T } from "../types";
import { SectionGuide, StepHeader } from "./shared";
import { sectionGuide } from "@/lib/sectionGuides";

const ENGINES = ["Unity", "Unreal", "Custom", "Other"] as const;
const PLATFORMS = ["PC", "Console", "Mobile", "Web"] as const;
const AUDIENCES = ["Hardcore", "Casual", "Mixed"] as const;

export const Step8 = ({
  gdd, setGdd, update, t, lang, showError, context,
}: {
  gdd: GddState; setGdd: SR["setGdd"]; update: SR["update"]; t: T; lang: Lang; showError: boolean; context?: string;
}) => {
  const label = (v: string) => t.techLabels[v] ?? v;
  const togglePlatform = (p: (typeof PLATFORMS)[number]) =>
    setGdd((g) => {
      const has = g.tech.platforms.includes(p);
      return { ...g, tech: { ...g.tech, platforms: PLATFORMS.filter((x) => (x === p ? !has : g.tech.platforms.includes(x))) } };
    });

  return (
    <div className="space-y-6">
      <StepHeader
        label={t.step8Title}
        question={t.step8Question}
      />
      <SectionGuide title={t.guideTitle} items={sectionGuide("goals", lang)} />

      <div className="space-y-2">
        <Label htmlFor="step-goals" className="label-quiet">
          {t.step8Goals}
        </Label>
        <SmartTextarea
          id="step-goals"
          field="goals"
          context={context}
          genre={genreForAi(gdd)}
          category={gdd.category}
          value={gdd.goals}
          onChange={(v) => update("goals", v)}
          placeholder={t.step8GoalsPh}
          rows={5}
          suggestionsLabel={t.suggestionsTitle}
          language={lang}
          gameName={gdd.gameName}
        />
        {showError && !gdd.goals.trim() && <div className="text-[11px] text-destructive">{t.required}</div>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="space-y-2">
          <Label id="engine-label" className="label-quiet">{t.engine}</Label>
          <RadioGroup
            aria-labelledby="engine-label"
            value={gdd.tech.engine || ""}
            onValueChange={(v) => setGdd((g) => ({ ...g, tech: { ...g.tech, engine: v as GddState["tech"]["engine"] } }))}
            className="space-y-1"
          >
            {ENGINES.map((e) => {
              const checked = gdd.tech.engine === e;
              return (
                <label
                  key={e}
                  className={`flex items-center gap-3 rounded-sm border px-3 py-2 cursor-pointer transition-colors ${
                    checked
                      ? "cat-accent-border cat-accent-bg-soft text-foreground"
                      : "border-border bg-card/50 hover:border-foreground/40"
                  }`}
                >
                  <RadioGroupItem value={e} id={`engine-${e}`} />
                  <span className="text-sm">{label(e)}</span>
                </label>
              );
            })}
          </RadioGroup>
        </div>

        <div className="space-y-2">
          <Label id="audience-label" className="label-quiet">{t.audience}</Label>
          <RadioGroup
            aria-labelledby="audience-label"
            value={gdd.tech.audience || ""}
            onValueChange={(v) => setGdd((g) => ({ ...g, tech: { ...g.tech, audience: v as GddState["tech"]["audience"] } }))}
            className="space-y-1"
          >
            {AUDIENCES.map((a) => {
              const checked = gdd.tech.audience === a;
              return (
                <label
                  key={a}
                  className={`flex items-center gap-3 rounded-sm border px-3 py-2 cursor-pointer transition-colors ${
                    checked
                      ? "cat-accent-border cat-accent-bg-soft text-foreground"
                      : "border-border bg-card/50 hover:border-foreground/40"
                  }`}
                >
                  <RadioGroupItem value={a} id={`aud-${a}`} />
                  <span className="text-sm">{label(a)}</span>
                </label>
              );
            })}
          </RadioGroup>
        </div>
      </div>

      <div className="space-y-2">
        <Label id="platform-label" className="label-quiet">{t.platform}</Label>
        <div role="group" aria-labelledby="platform-label" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PLATFORMS.map((p) => {
            const checked = gdd.tech.platforms.includes(p);
            return (
              <label
                key={p}
                className={`flex items-center gap-2 rounded-sm border px-3 py-2 cursor-pointer transition-colors ${
                  checked
                    ? "cat-accent-border cat-accent-bg-soft text-foreground"
                    : "border-border bg-card/50 hover:border-foreground/40"
                }`}
              >
                <Checkbox checked={checked} onCheckedChange={() => togglePlatform(p)} />
                <span className="text-sm">{label(p)}</span>
              </label>
            );
          })}
        </div>
      </div>

      {showError && (!gdd.tech.engine || !gdd.tech.audience || gdd.tech.platforms.length === 0) && (
        <div className="text-[11px] text-destructive">{t.required}</div>
      )}
    </div>
  );
};
