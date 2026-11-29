import { CATEGORIES } from "@/lib/categories";
import { genreForAi } from "@/lib/genre";
import { sectionGuide } from "@/lib/sectionGuides";
import { docContext } from "./docContext";
import type { StepRendererProps } from "./types";
import { FieldStep } from "./steps/shared";
import { Step1 } from "./steps/Step1";
import { Step5, Step6 } from "./steps/ListSteps";
import { Step8 } from "./steps/Step8";
import { Step9 } from "./steps/Step9";

export const StepRenderer = ({ step, gdd, update, setGdd, t, lang, showError, restart, onImport }: StepRendererProps) => {
  switch (step) {
    case 1:
      return <Step1 gdd={gdd} update={update} t={t} lang={lang} showError={showError} />;
    case 2:
      return (
        <FieldStep
          title={t.step2Title} question={t.step2Q} placeholder={t.step2Ph}
          value={gdd.vision} onChange={(v) => update("vision", v)}
          showError={showError} t={t}
          suggestionField="vision" category={gdd.category} lang={lang} context={docContext(gdd, "vision")} guide={sectionGuide("vision", lang)} genre={genreForAi(gdd)}
          gameName={gdd.gameName}
        />
      );
    case 3:
      return (
        <FieldStep
          title={t.step3Title} question={t.step3Q} placeholder={t.step3Ph}
          value={gdd.mechanics} onChange={(v) => update("mechanics", v)}
          showError={showError} t={t}
          suggestionField="mechanics" category={gdd.category} lang={lang} context={docContext(gdd, "mechanics")} guide={sectionGuide("mechanics", lang)} genre={genreForAi(gdd)}
          gameName={gdd.gameName}
          aboveField={
            gdd.category && gdd.category !== "other" ? (
              <div className="rounded-sm border border-border bg-card/50 px-3 py-2 text-xs">
                <span className="text-foreground font-semibold">{t.mechanicsHint}: </span>
                <span className="text-muted-foreground">{CATEGORIES[gdd.category].mechanics[lang]}</span>
              </div>
            ) : null
          }
        />
      );
    case 4:
      return (
        <FieldStep
          title={t.step4Title} question={t.step4Q} placeholder={t.step4Ph}
          value={gdd.story} onChange={(v) => update("story", v)}
          showError={showError} t={t}
          suggestionField="story" category={gdd.category} lang={lang} context={docContext(gdd, "story")} guide={sectionGuide("story", lang)} genre={genreForAi(gdd)}
          gameName={gdd.gameName}
        />
      );
    case 5:
      return <Step5 gdd={gdd} setGdd={setGdd} t={t} showError={showError} guide={sectionGuide("characters", lang)} />;
    case 6:
      return <Step6 gdd={gdd} setGdd={setGdd} t={t} showError={showError} guide={sectionGuide("scenes", lang)} />;
    case 7:
      return (
        <FieldStep
          title={t.step7Title} question={t.step7Q} placeholder={t.step7Ph}
          value={gdd.ui} onChange={(v) => update("ui", v)}
          showError={showError} t={t}
          suggestionField="ui" category={gdd.category} lang={lang} context={docContext(gdd, "ui")} guide={sectionGuide("ui", lang)} genre={genreForAi(gdd)}
          gameName={gdd.gameName}
        />
      );
    case 8:
      return <Step8 gdd={gdd} setGdd={setGdd} update={update} t={t} lang={lang} showError={showError} context={docContext(gdd, "goals")} />;
    case 9:
      return <Step9 gdd={gdd} t={t} lang={lang} restart={restart} />;
    default:
      return null;
  }
};
