import type { ClipboardEvent } from "react";
import { toast } from "@/hooks/use-toast";
import type { T } from "./i18n";

/** For `onPaste`: the browser cuts a paste at `maxLength` without a word, so say it. */
export function warnIfCut(e: ClipboardEvent<HTMLTextAreaElement>, max: number, t: T): void {
  const { value, selectionStart, selectionEnd } = e.currentTarget;
  const pasted = e.clipboardData.getData("text").replace(/\r\n/g, "\n");
  if (value.length - (selectionEnd - selectionStart) + pasted.length > max) toast({ title: t.textCut(max) });
}
