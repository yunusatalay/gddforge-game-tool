import { GddState } from "./gddTypes";
import { genreForAi } from "./genre";
import { Lang } from "./i18n";
import { completeJson, parseJsonResult } from "./ai/client";

export interface SimilarGame {
  title: string;
  reason: string;
  similarity: "low" | "medium" | "high";
}

const TOOL = {
  type: "function",
  function: {
    name: "report_similar_games",
    description: "Return 3-5 similar games with rationale.",
    parameters: {
      type: "object",
      properties: {
        games: {
          type: "array",
          minItems: 3,
          maxItems: 5,
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              reason: { type: "string" },
              similarity: { type: "string", enum: ["low", "medium", "high"] },
            },
            required: ["title", "reason", "similarity"],
            additionalProperties: false,
          },
        },
      },
      required: ["games"],
      additionalProperties: false,
    },
  },
};

/** Model output is untrusted: keep known fields, cap lengths, at most 5. */
export function cleanSimilarGames(data: unknown): SimilarGame[] {
  const parsed = parseJsonResult(data);
  const list = Array.isArray(parsed?.games) ? (parsed!.games as unknown[]) : [];
  return list
    .filter((g): g is Record<string, unknown> => !!g && typeof g === "object")
    .map((g) => ({
      title: String(g.title ?? "").trim().slice(0, 200),
      reason: String(g.reason ?? "").trim().slice(0, 500),
      similarity: (["low", "medium", "high"].includes(String(g.similarity))
        ? String(g.similarity)
        : "medium") as SimilarGame["similarity"],
    }))
    .filter((g) => g.title)
    .slice(0, 5);
}

export async function fetchSimilarGames(gdd: GddState, lang: Lang, signal?: AbortSignal): Promise<SimilarGame[]> {
  const tr = lang === "tr";
  const cap = (v: string, n: number) => (v || "").slice(0, n);
  const system = tr
    ? `Sen oyun referansları konusunda uzman bir oyun tasarım danışmanısın. Verilen GDD özetine bakarak benzeyen 3-5 oyun öner. Bu sadece spekülatif bir referanstır; kesin sınıflandırma değildir. Her oyun için kısa bir gerekçe (1 cümle, TR) ve "low" | "medium" | "high" benzerlik düzeyi belirt. Sadece JSON döndür: {"games":[{"title":"...","reason":"...","similarity":"medium"}]}.`
    : `You are an expert game design consultant skilled in referential analysis. Given the GDD summary, suggest 3-5 similar existing games. This is speculative reference, not authoritative classification. For each game include a short reason (1 sentence, EN) and a similarity level of "low" | "medium" | "high". Return JSON only: {"games":[{"title":"...","reason":"...","similarity":"medium"}]}.`;
  const user = `${tr ? "GDD Özeti" : "GDD Summary"}:
- Name: ${cap(gdd.gameName, 120) || "(unnamed)"}
- Category: ${gdd.category ? genreForAi(gdd) : "(none)"}
- Vision: ${cap(gdd.vision, 600)}
- Mechanics: ${cap(gdd.mechanics, 600)}
- Story: ${cap(gdd.story, 400)}
- Audience: ${gdd.tech.audience}
- Engine: ${gdd.tech.engine}`;

  const data = await completeJson(
    {
      max_tokens: 1500,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      tools: [TOOL],
      tool_choice: { type: "function", function: { name: "report_similar_games" } },
    },
    { signal },
  );
  return cleanSimilarGames(data);
}
