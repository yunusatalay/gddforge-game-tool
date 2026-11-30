import { useSyncExternalStore } from "react";
import { hasAi, loadAiSettings, onAiSettingsChange } from "@/lib/ai/settings";
import { activeProviderLabel } from "@/lib/ai/client";
import type { Lang } from "@/lib/i18n";

/** Whether an AI is connected; follows changes in this tab and others. */
export function useHasAi(): boolean {
  return useSyncExternalStore(onAiSettingsChange, hasAi);
}

/** The name of the connection that answers first, or null without AI. */
export function useActiveProviderLabel(lang: Lang): string | null {
  return useSyncExternalStore(onAiSettingsChange, () => activeProviderLabel(lang));
}

/** Whether AI may suggest ideas while the user types. */
export function useSuggestWhileTyping(): boolean {
  return useSyncExternalStore(onAiSettingsChange, () => hasAi() && loadAiSettings().suggestWhileTyping === true);
}
