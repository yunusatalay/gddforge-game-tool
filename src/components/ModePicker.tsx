import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Lang, dicts } from "@/lib/i18n";
import type { GddState } from "@/lib/gddTypes";
import { ImportJsonButton } from "@/components/wizard/ImportJsonButton";
import { PrivacyFooterLink } from "@/components/PrivacyDialog";
import { ChangelogDialog } from "@/components/ChangelogDialog";
import { GITHUB_URL } from "@/lib/site";

interface Draft {
  name: string;
  mode: "wizard" | "chat";
  step: number;
}

interface Props {
  lang: Lang;
  /** The document saved in this browser, or null when it is still blank. */
  draft: Draft | null;
  onContinue: () => void;
  onNew: () => void;
  onPickWizard: () => void;
  onPickChat: () => void;
  onImport: (gdd: GddState) => void;
  /** Opens the example document. */
  onSample: () => void;
}

const quietLink =
  "text-muted-foreground hover:text-foreground underline-offset-4 hover:underline transition-colors focus-ring rounded-md";

export const ModePicker = ({ lang, draft, onContinue, onNew, onPickWizard, onPickChat, onImport, onSample }: Props) => {
  const t = dicts[lang];
  const tr = lang === "tr";
  return (
    <div className="flex flex-col min-h-full">
      {/* Centred in the window when it fits; the footer stays at the bottom. */}
      <div className="my-auto flex flex-col gap-8 lg:gap-10">
        {draft && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[20px] border border-border bg-card/60 px-6 py-5"
          >
            <div className="flex-1 min-w-48">
              <div className="label-quiet">{tr ? "Kaldığın yer" : "Where you left off"}</div>
              <div className="font-display text-2xl truncate">
                <span className={draft.name ? "text-gradient-name" : "text-foreground"}>{draft.name || t.untitled}</span>
              </div>
              <div className="text-sm text-muted-foreground">
                {draft.mode === "chat"
                  ? (tr ? "Sohbet" : "Chat")
                  : tr ? `Sihirbaz, adım ${draft.step} / 9` : `Wizard, step ${draft.step} of 9`}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button type="button" onClick={onNew} className={`text-sm ${quietLink}`}>
                {tr ? "Yeni belge" : "New document"}
              </button>
              <button
                type="button"
                onClick={onContinue}
                className="btn-cat-primary inline-flex items-center gap-2 h-11 px-6 text-[15px] font-medium focus-ring"
              >
                {tr ? "Devam et" : "Continue"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}

        <header className="space-y-3 text-center">
          <h1 className="font-display text-[clamp(2.25rem,4vw+0.5rem,3.75rem)] text-foreground">
            {t.modePickerTitle}
          </h1>
          <p className="text-lg text-muted-foreground">{t.modePickerSubtitle}</p>
        </header>

        <div className="grid gap-6 sm:grid-cols-2">
          <Card onClick={onPickWizard} title={t.modeWizardTitle} desc={t.modeWizardDesc} badge={t.modeWizardBadge} ok cta={t.modeWizardCta} delay={0} />
          <Card onClick={onPickChat} title={t.modeChatTitle} desc={t.modeChatDesc} badge={t.modeChatBadge} cta={t.modeChatCta} delay={0.06} />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[15px]">
          <button type="button" onClick={onSample} className={quietLink}>
            {tr ? "Örnek bir belgeye göz at" : "Look at a sample document"}
          </button>
          <span aria-hidden="true" className="text-muted-foreground/60">·</span>
          <ImportJsonButton lang={lang} onImport={onImport} className={quietLink}>
            {tr ? "Kayıtlı belgeni yükle (JSON)" : "Load a saved document (JSON)"}
          </ImportJsonButton>
        </div>
      </div>

      <footer className="pt-8 text-sm text-muted-foreground flex flex-col items-center text-center gap-3 sm:flex-row sm:flex-wrap sm:justify-between sm:text-left sm:gap-x-6 sm:gap-y-2">
        <p>
          {tr
            ? "Hesap yok. Belgen de AI anahtarın da yalnızca bu tarayıcıda kalır."
            : "No account. Your document and your AI key stay in this browser only."}
        </p>
        <nav aria-label={tr ? "Bağlantılar" : "Links"} className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <PrivacyFooterLink lang={lang} className={quietLink}>
            {tr ? "Gizlilik" : "Privacy"}
          </PrivacyFooterLink>
          <ChangelogDialog lang={lang} className={`tabular-nums ${quietLink}`} />
          <a href={GITHUB_URL} target="_blank" rel="noreferrer" className={quietLink}>
            GitHub
          </a>
          <a href="https://yunusatalay.com" target="_blank" rel="noreferrer" className={quietLink}>
            Yunus Atalay
          </a>
        </nav>
      </footer>
    </div>
  );
};

const Card = ({
  onClick, title, desc, badge, ok = false, cta, delay,
}: {
  onClick: () => void;
  title: string;
  desc: string;
  /** What it needs: a green dot when it works as is, coral when it needs AI. */
  badge: string;
  ok?: boolean;
  cta: string;
  delay: number;
}) => (
  <motion.button
    type="button"
    onClick={onClick}
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.42, delay, ease: [0.16, 1, 0.3, 1] }}
    className="group flex flex-col text-left rounded-[20px] border border-border hover:border-teal-soft bg-background/80 hover:shadow-paper hover:-translate-y-0.5 active:translate-y-0 transition-[border-color,box-shadow,transform] duration-200 ease-smooth p-8 sm:p-10 gap-3 focus-ring"
  >
    <span className="font-display text-[1.95rem] text-foreground">{title}</span>
    <span className="text-base text-muted-foreground leading-relaxed">{desc}</span>
    <span className="flex items-baseline gap-2 text-sm text-ink2 flex-1">
      <span aria-hidden="true" className={`h-2 w-2 rounded-full shrink-0 -translate-y-px ${ok ? "bg-ok" : "bg-coral"}`} />
      {badge}
    </span>
    <span className="pt-4 inline-flex items-center gap-1.5 text-base font-medium text-coral group-hover:gap-2.5 transition-all">
      {cta}
      <ArrowRight className="h-4 w-4" />
    </span>
  </motion.button>
);
