import type { T } from "@/lib/i18n";
import type { AiProblem } from "./client";

/** What a failed AI request tells the user, the same wherever AI is used. */
export function aiErrorText(problem: AiProblem, t: T): string {
  switch (problem) {
    case "offline": return t.aiErrOffline;
    case "not_configured": return t.aiErrNotConnected;
    case "exhausted": return t.aiErrLimit;
    case "rejected": return t.aiErrRejected;
    case "local_model": return t.aiErrLocalModel;
    case "unreachable": return t.aiErrUnreachable;
    case "too_long": return t.aiErrTooLong;
    case "cut_off": return t.aiErrCutOff;
    case "server": return t.aiErrServer;
    case "timeout": return t.aiErrTimeout;
    default: return t.aiErrUnknown;
  }
}

/** Problems the AI settings can solve. */
export const inSettings = (problem: AiProblem): boolean =>
  ["not_configured", "exhausted", "rejected", "local_model", "unreachable", "too_long", "server", "timeout"].includes(problem);
