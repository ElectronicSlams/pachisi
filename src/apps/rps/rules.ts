/* Rock Paper Scissors: the rules as code. Scoring, the round verdict, the series tally, the one
   spoken form per round and the person's tendencies. Pure functions; no React. */
import type { RpsThrow } from "../../ui/boards/rps-board";

/** One of the three picks. The same values the server takes: rock, paper, scissors. */
export type RpsPick = RpsThrow;
export const RPS_PICKS: readonly RpsPick[] = ["rock", "paper", "scissors"];
export const RPS_PICK_WORDS: Readonly<Record<RpsPick, string>> = { rock: "Rock", paper: "Paper", scissors: "Scissors" };

/** One revealed round of the person's game. `words` is the model's own reasoning (replays only). */
export type RpsRound = {
  readonly you: RpsPick;
  readonly model: RpsPick;
  readonly words?: string | null;
};

/**
 * A revealed round as the play screen holds it: both picks and nothing else. `words` is typed `never`,
 * so a round carrying the model's reasoning cannot be passed to play; use `picksOnly` first.
 */
export type RpsPlayedRound = {
  readonly you: RpsPick;
  readonly model: RpsPick;
  readonly words?: never;
};

/**
 * Compile-time check, run by `pnpm typecheck`: a round that may carry words is not a played round.
 * If RpsPlayedRound ever accepted words, this line would stop compiling.
 */
export const RPS_PLAYED_ROUND_HAS_NO_WORDS: RpsRound extends RpsPlayedRound ? never : true = true;

/** Strips everything but the two picks from each round, for the play screen. */
export function picksOnly(rounds: readonly Pick<RpsRound, "you" | "model">[]): RpsPlayedRound[] {
  return rounds.map(({ you, model }) => ({ you, model }));
}

/** Who took a round, from the person's side. */
export type RpsRoundWinner = "you" | "model" | "draw";

const BEATS: Readonly<Record<RpsPick, RpsPick>> = { rock: "scissors", scissors: "paper", paper: "rock" };
const VERB: Readonly<Record<RpsPick, string>> = { rock: "blunts", scissors: "cut", paper: "covers" };

/** True when `a` beats `b`: rock beats scissors, scissors beats paper, paper beats rock. */
export function beats(a: RpsPick, b: RpsPick): boolean {
  return BEATS[a] === b;
}

/** The pick that beats this one. */
export function counterOf(pick: RpsPick): RpsPick {
  return RPS_PICKS.find((candidate) => BEATS[candidate] === pick) ?? "paper";
}

export function roundWinner(round: Pick<RpsRound, "you" | "model">): RpsRoundWinner {
  if (round.you === round.model) return "draw";
  return beats(round.you, round.model) ? "you" : "model";
}

/** The round in words, the same whoever picked what: "Paper covers rock.", "Rock each." */
export function verdictLine(round: Pick<RpsRound, "you" | "model">): string {
  if (round.you === round.model) return `${RPS_PICK_WORDS[round.you]} each.`;
  const [win, lose] = beats(round.you, round.model) ? [round.you, round.model] : [round.model, round.you];
  return `${RPS_PICK_WORDS[win]} ${VERB[win]} ${lose}.`;
}

/** Series lengths the platform accepts: one round, or 3 to 60 in steps of 3. */
export const RPS_SERIES_LENGTHS: readonly number[] = [1, ...Array.from({ length: 20 }, (_, index) => (index + 1) * 3)];

export function isSeriesLength(length: number): boolean {
  return RPS_SERIES_LENGTHS.includes(length);
}

/** Totals in half points (a win is 2, a draw 1 each), so sums stay exact. */
export type RpsTally = { readonly you: number; readonly model: number };

export function tally(rounds: readonly Pick<RpsRound, "you" | "model">[]): RpsTally {
  let you = 0;
  let model = 0;
  for (const round of rounds) {
    const winner = roundWinner(round);
    if (winner === "you") you += 2;
    else if (winner === "model") model += 2;
    else { you += 1; model += 1; }
  }
  return { you, model };
}

/** Half points as the scoresheet writes them: 0, ½, 1, 4½. */
export function pointsText(halfPoints: number): string {
  const whole = Math.floor(halfPoints / 2);
  const half = halfPoints % 2 === 1;
  if (!half) return String(whole);
  return whole === 0 ? "½" : `${whole}½`;
}

/** Spoken points with their noun: "0 points", "half a point", "1 point", "1 and a half points", "4 points". */
export function pointsSpoken(halfPoints: number): string {
  const whole = Math.floor(halfPoints / 2);
  if (halfPoints % 2 === 1) return whole === 0 ? "half a point" : `${whole} and a half points`;
  return whole === 1 ? "1 point" : `${whole} points`;
}

/** "4½–3½", the person first. An en dash, never an em dash. */
export function scoreText(score: RpsTally): string {
  return `${pointsText(score.you)}–${pointsText(score.model)}`;
}

export type RpsSeriesOutcome = "won" | "lost" | "drawn";

export function seriesOutcome(score: RpsTally): RpsSeriesOutcome {
  if (score.you === score.model) return "drawn";
  return score.you > score.model ? "won" : "lost";
}

/**
 * The series is settled before its last round: the lead is larger than the points still to play.
 * Each remaining round can move the difference by one point (two half points) at most.
 */
export function decidedWith(rounds: readonly Pick<RpsRound, "you" | "model">[], length: number): RpsRoundWinner | null {
  const left = length - rounds.length;
  if (left <= 0) return null;
  const score = tally(rounds);
  const lead = score.you - score.model;
  if (Math.abs(lead) <= left * 2) return null;
  return lead > 0 ? "you" : "model";
}

/** "Round 4 of 9"; a one-round game is "Round 1 of 1". Digits, always. */
export function roundLabel(round: number, length: number): string {
  return `Round ${round} of ${length}`;
}

/**
 * The one spoken form of a round, used by the strip, the record and the replay header:
 * "Round 4, your rock against Atlas 2's scissors, you won".
 */
export function spokenRound(round: Pick<RpsRound, "you" | "model">, number: number, modelName: string): string {
  const winner = roundWinner(round);
  const outcome = winner === "draw" ? "drawn" : winner === "you" ? "you won" : `${modelName} won`;
  return `Round ${number}, your ${round.you} against ${modelName}'s ${round.model}, ${outcome}`;
}

/** How often each pick, in total and by what happened the round before. Counts only. */
export type RpsCounts = Readonly<Record<RpsPick, number>>;
export type RpsTendencies = {
  readonly all: RpsCounts;
  readonly first: RpsCounts;
  readonly afterWin: RpsCounts;
  readonly afterLoss: RpsCounts;
  readonly afterDraw: RpsCounts;
};

const zero = (): Record<RpsPick, number> => ({ rock: 0, paper: 0, scissors: 0 });

/**
 * A side's tendencies across the person's own series: every pick, the first pick of each series,
 * and the pick after that side won, lost or drew the round before.
 */
export function tendencies(series: readonly (readonly Pick<RpsRound, "you" | "model">[])[], side: "you" | "model"): RpsTendencies {
  const all = zero(), first = zero(), afterWin = zero(), afterLoss = zero(), afterDraw = zero();
  for (const rounds of series) {
    rounds.forEach((round, index) => {
      const pick = round[side];
      all[pick] += 1;
      if (index === 0) { first[pick] += 1; return; }
      const before = roundWinner(rounds[index - 1]!);
      const sideWon = before === side;
      if (before === "draw") afterDraw[pick] += 1;
      else if (sideWon) afterWin[pick] += 1;
      else afterLoss[pick] += 1;
    });
  }
  return { all, first, afterWin, afterLoss, afterDraw };
}

/** True when every round so far has the same pick from this side (two rounds or more). */
export function samePickThroughout(rounds: readonly Pick<RpsRound, "you" | "model">[], side: "you" | "model"): boolean {
  return rounds.length > 1 && rounds.every((round) => round[side] === rounds[0]![side]);
}
