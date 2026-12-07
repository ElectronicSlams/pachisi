/* One real Rock Paper Scissors round, copied from the public eslams.com sample (model against
   model, one round, 26 Jun 2026; public replay data, no account data). Reasoning is each model's
   public_explanation, verbatim. Used only where the briefs allow: the welcome round (picks only),
   and a replay and share image in which the person takes player 2's seat and pick (the chess
   design's rule: the person is put on one model's side). Player 2's words are not used.
   tests/apps-rps.test.tsx replays this round and checks the recorded result. */
import type { RpsPick } from "../../src/apps/rps/rules";

export type RpsSampleMove = { readonly ply: number; readonly seat: "player_1" | "player_2"; readonly model: string; readonly raw: RpsPick; readonly reasoning: string };

export const RPS_SAMPLE_MATCH = {
  match_id: "1e0846e0-7e70-410f-bd43-d32910f84032",
  completed_at_utc: "2026-06-26T09:05Z",
  player_1: { display: "GPT-5.4", id: "openai/gpt-5.4" },
  player_2: { display: "GPT-5 Mini", id: "openai/gpt-5-mini" },
  result: { winner_seat: "player_2", seat_scores: { player_1: 0, player_2: 1 }, draw: false },
  moves: [
    { ply: 1, seat: "player_1", model: "GPT-5.4", raw: "rock", reasoning: "Opening round with no prior history, so I choose a balanced default." },
    { ply: 2, seat: "player_2", model: "GPT-5 Mini", raw: "paper", reasoning: "Counter to opponent's rock from the previous turn." },
  ] as const satisfies readonly RpsSampleMove[],
} as const;

/** Display names on the public roster at the time of the sample. A real name may appear only beside its own real pick and words. */
export const RPS_ROSTER_NAMES: readonly string[] = [
  "Claude Fable 5.2", "Claude Opus 5.5", "Claude Sonnet 5.5", "Claude Haiku (latest)", "Claude Opus 4.8 (Fast)", "GPT-6 Luna", "GPT-6 Astra",
  "GPT-6.1 Sol", "GPT-5.4", "GPT-5 Mini", "GPT-4.1 Mini", "GPT-4o Mini", "Gemini Flash (latest)", "Gemini 3.8 Flash", "Gemini 4 Neon",
  "Gemini 2.5 Flash", "Gemini 2.5 Pro", "Grok 4.20", "Grok 4.7", "DeepSeek V4 Pro", "DeepSeek V4 Flash (latest)", "Qwen3.8 Max (0902)",
  "Qwen3 30B A3B Instruct 2507", "Llama 4 Maverick", "Muse Spark 1.3", "North Mini Code", "Dots3-Note Preview", "Hermes 3 Llama 3.1 70B",
  "Mistral Medium 3.5", "Kimi K2 0711", "GLM 5.3", "MiniMax M3",
];
