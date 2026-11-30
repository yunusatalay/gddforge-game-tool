import { useState } from "react";
import { HelpCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Lang } from "@/lib/i18n";

const copy = {
  tr: {
    link: "GDD nedir, ne işe yarar?",
    title: "GDD nedir?",
    lead:
      "Oyun tasarım belgesi (Game Design Document): oyununun fikrini, oynanışını, dünyasını ve kapsamını tek yerde toplayan belge. Ekibin, bir yayıncı ya da birkaç ay sonraki sen aynı oyunu anlasın diye yazılır.",
    rows: [
      ["Kimin işine yarar", "Tek başına geliştirenler, game jam ekipleri, öğrenciler ve fikrini bir ekibe ya da yayıncıya sunacak olanlar."],
      ["İçinde ne var", "Vizyon, mekanikler, hikâye, karakterler, sahneler, arayüz ve hedefler; ayrıca tür, oyun motoru, platform ve hedef kitle."],
      ["GDDForge ne yapar", "Bu bölümleri sırayla sorar, cevaplarını düzenli bir belgeye dizer. Bitince PDF, Word (DOCX), Markdown ya da JSON olarak indirirsin."],
      ["AI ne yapar", "İsteğe bağlı. Sohbette sana soru sorar ve cevaplarına göre bölümleri doldurur; sihirbazda öneri verir. Belgen ve anahtarın bu tarayıcıda saklanır; AI kullandığında metin doğrudan bağladığın sağlayıcıya gider."],
    ],
    close: "Kapat",
  },
  en: {
    link: "What is a GDD, and why write one?",
    title: "What is a GDD?",
    lead:
      "A game design document: one place that holds your game's idea, gameplay, world and scope. You write it so your team, a publisher, or you a few months from now all understand the same game.",
    rows: [
      ["Who it's for", "Solo developers, game jam teams, students, and anyone pitching an idea to a team or a publisher."],
      ["What's in it", "Vision, mechanics, story, characters, scenes, interface and goals, plus genre, engine, platform and audience."],
      ["What GDDForge does", "It asks about each part in turn and puts your answers into a tidy document. When you're done, download it as PDF, Word (DOCX), Markdown or JSON."],
      ["What the AI does", "It's optional. In chat it asks you questions and fills in the sections from your answers; in the wizard it offers suggestions. Your document and key are stored in this browser; when you use AI, text goes straight to the provider you connected."],
    ],
    close: "Close",
  },
} as const;

/** "What is a GDD?": a short explainer for first-time visitors, opened from the start screen. */
export const GddInfoLink = ({ lang, className }: { lang: Lang; className?: string }) => {
  const [open, setOpen] = useState(false);
  const c = copy[lang];
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        <HelpCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
        {c.link}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-card border-border max-w-[520px]" closeLabel={c.close}>
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{c.title}</DialogTitle>
            <DialogDescription className="text-base leading-relaxed text-muted-foreground">{c.lead}</DialogDescription>
          </DialogHeader>
          <dl className="space-y-3 text-[15px] leading-relaxed">
            {c.rows.map(([term, text]) => (
              <div key={term}>
                <dt className="font-medium text-foreground">{term}</dt>
                <dd className="text-muted-foreground">{text}</dd>
              </div>
            ))}
          </dl>
        </DialogContent>
      </Dialog>
    </>
  );
};
