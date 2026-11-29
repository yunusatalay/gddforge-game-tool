import { downloadBlob } from "./download";
import type { GddState } from "./gddTypes";
import { dicts, type Lang } from "./i18n";
import { toast } from "@/hooks/use-toast";
import { gddMarkdownFilename, gddToMarkdown } from "./markdownExport";
import { exportGddJson, gddJsonFilename } from "./gddStorage";

export type ExportFormat = "pdf" | "docx" | "md" | "json";

/** Downloads the document in one format. PDF and DOCX load their libraries on demand. */
export async function exportGdd(format: ExportFormat, gdd: GddState, lang: Lang): Promise<void> {
  if (format === "pdf") {
    const { generatePdf } = await import("./docGenerators");
    const { fontFallback } = await generatePdf(gdd, lang);
    if (fontFallback) toast({ title: dicts[lang].pdfFontFallbackTitle, description: dicts[lang].pdfFontFallbackDesc });
  } else if (format === "docx") {
    const { generateDocx } = await import("./docGenerators");
    await generateDocx(gdd, lang);
  } else if (format === "md") {
    downloadBlob(new Blob([gddToMarkdown(gdd, lang)], { type: "text/markdown;charset=utf-8" }), gddMarkdownFilename(gdd));
  } else {
    downloadBlob(new Blob([exportGddJson(gdd)], { type: "application/json;charset=utf-8" }), gddJsonFilename(gdd));
  }
}
