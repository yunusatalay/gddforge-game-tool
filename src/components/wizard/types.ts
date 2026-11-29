import type { Dispatch, SetStateAction } from "react";
import type { Lang, dicts } from "@/lib/i18n";
import type { GddState } from "@/lib/gddTypes";

export type Mode = "picker" | "wizard" | "chat";
export type T = (typeof dicts)["en"];

export const TOTAL_STEPS = 9;

export const STEP_KEYS = [
  "step1Title",
  "step2Title",
  "step3Title",
  "step4Title",
  "step5Title",
  "step6Title",
  "step7Title",
  "step8Title",
  "step9Title",
] as const;

export type StepRendererProps = {
  step: number;
  gdd: GddState;
  update: <K extends keyof GddState>(key: K, value: GddState[K]) => void;
  setGdd: Dispatch<SetStateAction<GddState>>;
  t: T;
  lang: Lang;
  showError: boolean;
  restart: () => void;
  onImport: (gdd: GddState) => void;
};
export type SR = StepRendererProps;
