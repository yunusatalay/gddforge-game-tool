import { downloadBlob } from "./download";
import type { GddState } from "./gddTypes";
import { dicts, type Lang } from "./i18n";
import { toast } from "@/hooks/use-toast";
import { gddMarkdownFilename, gddToMarkdown } from "./markdownExport";
import { exportGddJson, gddJsonFilename } from "./gddStorage";

export type ExportFormat = "pdf" | "docx" | "md" | "json";

/**
 * The PDF/DOCX code is a separate file whose name changes with every release.
 * A tab opened before a deploy asks for the old name and gets a 404, so it
 * says a reload is needed instead of failing with a generic error.
 */
async function loadGenerators(lang: Lang) {
  try {
    return await import("./docGenerators");
  } catch {
    toast({ title: dicts[lang].staleBuildTitle, description: dicts[lang].staleBuildDesc });
    return null;
  }
}

/** Downloads the document in one format. PDF and DOCX load their libraries on demand. */
export async function exportGdd(format: ExportFormat, gdd: GddState, lang: Lang): Promise<void> {
  if (format === "pdf") {
    const gen = await loadGenerators(lang);
    if (!gen) return;
    const { fontFallback } = await gen.generatePdf(gdd, lang);
    if (fontFallback) toast({ title: dicts[lang].pdfFontFallbackTitle, description: dicts[lang].pdfFontFallbackDesc });
  } else if (format === "docx") {
    const gen = await loadGenerators(lang);
    if (!gen) return;
    await gen.generateDocx(gdd, lang);
  } else if (format === "md") {
    downloadBlob(new Blob([gddToMarkdown(gdd, lang)], { type: "text/markdown;charset=utf-8" }), gddMarkdownFilename(gdd));
  } else {
    downloadBlob(new Blob([exportGddJson(gdd)], { type: "application/json;charset=utf-8" }), gddJsonFilename(gdd));
  }
}
