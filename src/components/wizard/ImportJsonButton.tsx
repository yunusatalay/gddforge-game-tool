import { useRef, type ChangeEvent, type ReactNode } from "react";
import { dicts, type Lang } from "@/lib/i18n";
import type { GddState } from "@/lib/gddTypes";
import { GDD_JSON_MAX_BYTES, isNewerGddJson, readGddJson } from "@/lib/gddStorage";
import { MAX_CHARACTERS, MAX_SCENES } from "@/lib/gddTypes";
import { toast } from "@/hooks/use-toast";

interface Props {
  lang: Lang;
  onImport: (gdd: GddState) => void;
  className?: string;
  children: ReactNode;
}

/** Button that opens a hidden file input and hands a validated GDD to `onImport`. */
export const ImportJsonButton = ({ lang, onImport, className, children }: Props) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const fail = () =>
    toast({
      title: lang === "tr" ? "Dosya içe aktarılamadı" : "Could not import file",
      description:
        lang === "tr"
          ? "Geçerli bir GDDForge JSON dosyası seç (en fazla 1 MB)."
          : "Choose a valid GDDForge JSON file (1 MB at most).",
      variant: "destructive",
    });

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-selecting the same file
    if (!file) return;
    if (file.size > GDD_JSON_MAX_BYTES) return fail();
    try {
      const text = await file.text();
      const read = readGddJson(text);
      if (!read && isNewerGddJson(text)) {
        return toast({ title: dicts[lang].importNewerTitle, description: dicts[lang].importNewerDesc, variant: "destructive" });
      }
      if (!read) return fail();
      onImport(read.gdd);
      if (read.trimmed > 0) {
        toast({
          title: lang === "tr" ? `${read.trimmed} satır alınmadı` : `${read.trimmed} ${read.trimmed === 1 ? "row was" : "rows were"} left out`,
          description:
            lang === "tr"
              ? `Bir belgede en fazla ${MAX_CHARACTERS} karakter ve ${MAX_SCENES} sahne olabilir; fazlası içe aktarılmadı.`
              : `A document holds up to ${MAX_CHARACTERS} characters and ${MAX_SCENES} scenes; the rest weren't imported.`,
        });
      }
    } catch {
      fail();
    }
  };

  return (
    <>
      <button type="button" onClick={() => inputRef.current?.click()} className={className}>
        {children}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={onFile}
        aria-hidden="true"
        tabIndex={-1}
      />
    </>
  );
};
