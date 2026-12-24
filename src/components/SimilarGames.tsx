import { useEffect, useRef, useState, useCallback } from "react";
import { motion } from "motion/react";
import { RefreshCw, Sparkles, CircleExclamationPoint } from "lucide-react";
import { GddState } from "@/lib/gddTypes";
import { Lang, dicts } from "@/lib/i18n";
import { SimilarGame, fetchSimilarGames } from "@/lib/similarGames";
import { AiError } from "@/lib/ai/client";
import { useHasAi } from "@/hooks/use-ai-settings";
import { openAiSettings } from "@/lib/ai/events";

interface Props {
  gdd: GddState;
  lang: Lang;
}

export const SimilarGames = ({ gdd, lang }: Props) => {
  const aiOn = useHasAi();
  const [games, setGames] = useState<SimilarGame[]>([]);
  // A list is fetched as soon as AI is available, so it starts out loading.
  const [loading, setLoading] = useState(aiOn);
  const [error, setError] = useState<string | null>(null);
  const [wasAiOn, setWasAiOn] = useState(aiOn);
  if (aiOn !== wasAiOn) {
    setWasAiOn(aiOn);
    if (aiOn) {
      setLoading(true);
      setError(null);
    }
  }

  const tr = lang === "tr";

  const fetchGames = useCallback(
    (signal?: AbortSignal) =>
      fetchSimilarGames(gdd, lang, signal)
        .then(
          (list) => {
            if (!signal?.aborted) setGames(list);
          },
          (e) => {
            if (signal?.aborted) return;
            console.error(e);
            const kind = e instanceof AiError ? e.kind : "unknown";
            setError(
              kind === "exhausted"
                ? tr
                  ? "Bağlı AI sağlayıcılarının hepsi şu an sınıra takıldı. Birazdan tekrar dene."
                  : "Every connected AI provider is at its limit. Try again shortly."
                : kind === "unreachable"
                  ? dicts[lang].aiErrUnreachable
                  : kind === "rejected"
                  ? dicts[lang].aiErrRejected
                  : tr
                  ? "Benzer oyunlar şu an alınamadı. Birazdan tekrar dene."
                  : "Couldn't fetch similar games right now. Try again shortly.",
            );
          },
        )
        .finally(() => {
          if (!signal?.aborted) setLoading(false);
        }),
    [gdd, lang, tr],
  );

  // Leaving step 9 cancels the request, so it can't pause the connection after the fact.
  const ctrlRef = useRef<AbortController | null>(null);
  const start = () => {
    ctrlRef.current?.abort();
    ctrlRef.current = new AbortController();
    fetchGames(ctrlRef.current.signal);
  };

  const refresh = () => {
    setLoading(true);
    setError(null);
    start();
  };

  useEffect(() => {
    if (!aiOn) return;
    start();
    return () => ctrlRef.current?.abort();
    // Fetch once when AI becomes available, not on every GDD edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiOn]);

  const simLabel = (s: SimilarGame["similarity"]) =>
    tr
      ? `Benzerlik: ${{ low: "düşük", medium: "orta", high: "yüksek" }[s]}`
      : `Similarity: ${{ low: "low", medium: "medium", high: "high" }[s]}`;

  if (!aiOn) {
    return (
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-[13px] cat-accent-text font-bold">
          <Sparkles className="h-3 w-3" />
          {tr ? "Benzer oyunlar (AI)" : "Similar games (AI)"}
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {tr
            ? "Kendi ücretsiz AI anahtarını bağlarsan GDD'nin hangi oyunlara benzediğini burada görebilirsin."
            : "Connect your own free AI key to see which games your GDD resembles."}
        </p>
        <button
          type="button"
          onClick={openAiSettings}
          className="text-[13px] inline-flex items-center gap-1.5 h-8 px-3 border border-border rounded-sm hover:text-foreground text-muted-foreground"
        >
          <Sparkles className="h-3 w-3" />
          {tr ? "AI bağla" : "Connect AI"}
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[13px] cat-accent-text font-bold mb-2">
            <Sparkles className="h-3 w-3" />
            {tr ? "Benzer oyunlar (AI)" : "Similar games (AI)"}
          </div>
          <h3 className="font-display text-xl font-bold tracking-tight">
            {tr ? "GDD'n hangi oyunlara benziyor?" : "Which games does your GDD resemble?"}
          </h3>
        </div>
        <button
          onClick={refresh}
          disabled={loading}
          className="text-[13px] text-muted-foreground hover:text-foreground disabled:opacity-40 inline-flex items-center gap-1.5 h-8 px-3 border border-border rounded-sm"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
          {tr ? "Yenile" : "Refresh"}
        </button>
      </div>

      <div className="flex gap-2 items-start rounded-sm border border-border bg-card/40 p-3 text-[11px] text-muted-foreground leading-relaxed">
        <CircleExclamationPoint className="h-3.5 w-3.5 mt-0.5 shrink-0" />
        <span>
          {tr
            ? "Bu liste bir AI tahminidir; kesin bir sınıflandırma değil, ilham amaçlıdır."
            : "This list is an AI estimate. It is not an authoritative classification, just inspiration."}
        </span>
      </div>

      {loading && games.length === 0 && (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 rounded-sm bg-card animate-pulse" />
          ))}
        </div>
      )}

      {error && (
        <div className="text-sm text-destructive">{error}</div>
      )}

      {games.length > 0 && (
        <ul className="grid grid-cols-1 gap-2">
          {games.map((g, i) => (
            <motion.li
              key={`${g.title}-${i}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="rounded-sm border border-border bg-card p-3 flex items-start gap-3"
            >
              <div className="flex-1 min-w-0">
                <div className="font-display font-bold text-base text-foreground">{g.title}</div>
                <div className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{g.reason}</div>
              </div>
              <span
                className={`shrink-0 text-[13px] px-2 py-1 rounded-sm ${
                  g.similarity === "high"
                    ? "cat-accent-bg-soft cat-accent-text"
                    : g.similarity === "medium"
                      ? "bg-secondary text-foreground"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {simLabel(g.similarity)}
              </span>
            </motion.li>
          ))}
        </ul>
      )}
    </section>
  );
};
