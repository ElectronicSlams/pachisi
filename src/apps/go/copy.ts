/* The Go app's words and platform numbers, in one place so every screen says each thing one way. */
import { ENDED_BY_YOU, RULE_TERMS, SHARED_RULE_LINES } from "../kit/copy";
import type { ResultOutcome } from "../kit/result";
import { GO_KOMI, GO_MOVE_CAP, moverOf, pointName, pointsText, type GoColour, type GoMove, type GoRefusal } from "./rules";

export const SIDE_LABELS: Readonly<Record<GoColour, string>> = { black: "Black", white: "White" };

/** Model wait thresholds in seconds (platform, as chess): thinking at 10, keep waiting at 30, claim the win at 120. */
export const GO_WAIT = { thinking: 10, keepWaiting: 30, claim: 120 } as const;
export type GoWaitStage = "to-move" | "thinking" | "keep-or-leave" | "keep-or-claim";
export function waitStage(seconds: number): GoWaitStage {
  if (seconds >= GO_WAIT.claim) return "keep-or-claim";
  if (seconds >= GO_WAIT.keepWaiting) return "keep-or-leave";
  if (seconds >= GO_WAIT.thinking) return "thinking";
  return "to-move";
}

/** A move as notation: "E5" or "Pass". */
export function moveText(move: GoMove): string {
  return move === "pass" ? "Pass" : pointName(move);
}

/**
 * The one spoken form of a move, used by the record, the strip and the replay header alike:
 * "Move 12, White, A4", "Move 56, White, pass", with ", has reasoning" when the model's words are on it (replays only).
 */
export function moveSpoken(ply: number, move: GoMove | null | undefined, hasWords = false): string {
  if (ply <= 0 || move === null || move === undefined) return "Start position";
  return `Move ${ply}, ${SIDE_LABELS[moverOf(ply)]}, ${move === "pass" ? "pass" : pointName(move)}${hasWords ? ", has reasoning" : ""}`;
}

/** Short labels for a refused point: status fragments, not sentences. */
export const REFUSAL_LABELS: Readonly<Record<GoRefusal, string>> = {
  occupied: "Occupied",
  suicide: "No liberties",
  superko: "Repeats a position",
};

/** "Captured 3 white stones". */
export function capturedSpoken(count: number, colour: GoColour): string {
  return `Captured ${count} ${SIDE_LABELS[colour].toLowerCase()} ${count === 1 ? "stone" : "stones"}`;
}

export const KOMI_TEXT = `Komi ${pointsText(GO_KOMI)}`;

/** How a game ended. Each has its own result sentence. */
export type GoEnding = "won-count" | "lost-count" | "won-cap" | "lost-cap" | "resigned" | "win-claimed" | "ended";

export type GoEndingCopy = {
  readonly outcome: ResultOutcome;
  /** The result sentence. Voice lives here. The margin is the count's, with komi. */
  readonly sentence: (opponent: string, margin: number) => string;
  /** How it ended, as a fact, before the move number: "Two passes". */
  readonly how: string;
  /** Ended by counting the board: the count shows. */
  readonly counted: boolean;
  /** Added to the person's record. Unconfirmed for the last two; they show no record row. */
  readonly recorded: boolean;
};

export const GO_ENDINGS: Readonly<Record<GoEnding, GoEndingCopy>> = {
  "won-count": { outcome: "won", sentence: (_, margin) => `You won by ${pointsText(margin)}. Nobody needs to argue about it.`, how: "Two passes", counted: true, recorded: true },
  "lost-count": { outcome: "lost", sentence: (_, margin) => `You lost by ${pointsText(margin)}.`, how: "Two passes", counted: true, recorded: true },
  "won-cap": { outcome: "won", sentence: (_, margin) => `You won by ${pointsText(margin)}. The board ran out of patience first.`, how: "Move limit", counted: true, recorded: true },
  "lost-cap": { outcome: "lost", sentence: (_, margin) => `You lost by ${pointsText(margin)} at the move limit.`, how: "Move limit", counted: true, recorded: true },
  resigned: { outcome: "lost", sentence: () => "You resigned.", how: "Resignation", counted: false, recorded: true },
  "win-claimed": { outcome: "won", sentence: (opponent) => `Win claimed. ${opponent} went two minutes without a move.`, how: "Win claimed", counted: false, recorded: false },
  ended: { outcome: "no-result", sentence: () => ENDED_BY_YOU, how: "Ended by you", counted: false, recorded: false },
};

/** "Two passes, move 57." */
export function endingLine(ending: GoEnding, plies: number): string {
  return plies > 0 ? `${GO_ENDINGS[ending].how}, move ${plies}.` : `${GO_ENDINGS[ending].how}.`;
}

/** The rules page: rules only, one line each. Shared terms and lines come from the kit. */
export const GO_RULES: readonly { readonly term: string; readonly line: string }[] = [
  { term: RULE_TERMS.game, line: "Go on a 9 by 9 board, you against one model." },
  { term: "First move.", line: "Black plays first." },
  { term: "Komi.", line: `White adds ${pointsText(GO_KOMI)} points to its score.` },
  { term: "Captures.", line: "Stones left with no liberties come off the board." },
  { term: "Suicide.", line: "A stone may not take its own last liberty unless it captures." },
  { term: "Ko.", line: "No move may repeat an earlier position of the whole board." },
  { term: "Passing.", line: "You may pass on any turn." },
  { term: RULE_TERMS.endings, line: "Two passes in a row end the game." },
  { term: "Dead stones.", line: "Nothing is taken off at the end: every stone on the board counts for its owner." },
  { term: "Counting.", line: "Your score is your stones plus the empty points only your stones surround." },
  { term: "Shared points.", line: "Empty points that touch both colours count for nobody." },
  { term: RULE_TERMS.moveLimit, line: `A game is counted at ${GO_MOVE_CAP} moves.` },
  { term: RULE_TERMS.resigning, line: SHARED_RULE_LINES.resigning },
  { term: RULE_TERMS.longWaits, line: "After two minutes without a move from the model you may claim the win." },
  { term: RULE_TERMS.oneGame, line: SHARED_RULE_LINES.oneGame },
  { term: RULE_TERMS.reasoning, line: SHARED_RULE_LINES.reasoning },
];
