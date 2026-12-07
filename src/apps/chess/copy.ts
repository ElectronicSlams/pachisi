/* The chess app's words and platform numbers, in one place so every screen says each thing one way. */
import { ENDED_BY_YOU, RULE_TERMS, SHARED_RULE_LINES } from "../kit/copy";
import type { ResultOutcome } from "../kit/result";

export type ChessSide = "white" | "black";
export const SIDE_LABELS: Readonly<Record<ChessSide, string>> = { white: "White", black: "Black" };
export const otherSide = (side: ChessSide): ChessSide => (side === "white" ? "black" : "white");

/** Model wait thresholds in seconds (platform): thinking at 10, keep waiting at 30, claim the win at 120. */
export const CHESS_WAIT = { thinking: 10, keepWaiting: 30, claim: 120 } as const;
export type ChessWaitStage = "to-move" | "thinking" | "keep-or-leave" | "keep-or-claim";
export function waitStage(seconds: number): ChessWaitStage {
  if (seconds >= CHESS_WAIT.claim) return "keep-or-claim";
  if (seconds >= CHESS_WAIT.keepWaiting) return "keep-or-leave";
  if (seconds >= CHESS_WAIT.thinking) return "thinking";
  return "to-move";
}

/** The game ends drawn at this many half-moves (the platform's move limit). */
export const CHESS_MOVE_LIMIT = 240;
/** A game with no move from the person for this many days is closed (platform). */
export const CHESS_IDLE_DAYS = 7;
/** The same number in words, as the screens print it. */
export const CHESS_IDLE_DAYS_WORDS = "seven";

/** Whose half-move: ply 1 is White's first. */
export const plySide = (ply: number): ChessSide => (ply % 2 === 1 ? "white" : "black");
/** Move number of a half-move: plies 1 and 2 are move 1. */
export const moveNumber = (ply: number) => Math.ceil(ply / 2);

/** The visible move label: "12. Nf3" for White, "12... Nf6" for Black. */
export function moveLabel(ply: number, san: string): string {
  return `${moveNumber(ply)}${plySide(ply) === "white" ? "." : "..."} ${san}`;
}

/**
 * The one spoken form of a move, used by the score, the strip and the replay header alike:
 * "Move 12, Black, Nf6", with ", has reasoning" when the model's words are on it (replays only).
 */
export function moveSpoken(ply: number, san: string, hasWords = false): string {
  if (ply <= 0) return "Start position";
  return `Move ${moveNumber(ply)}, ${SIDE_LABELS[plySide(ply)]}, ${san}${hasWords ? ", has reasoning" : ""}`;
}

/** How a game ended. Twelve endings, each with its own result sentence. */
export type ChessEnding =
  | "won-checkmate" | "lost-checkmate" | "stalemate" | "insufficient" | "repetition" | "move-rule" | "move-limit"
  | "resigned" | "win-claimed" | "model-unavailable" | "abandoned" | "ended";

export type ChessEndingCopy = {
  readonly outcome: ResultOutcome;
  /** The result sentence. Voice lives here. */
  readonly sentence: (opponent: string) => string;
  /** How it ended, as a fact, before the move number: "Checkmate". */
  readonly how: string;
  /** Shows the record row. False for the last four: whether they count is unconfirmed, so no record is shown. */
  readonly counted: boolean;
};

export const CHESS_ENDINGS: Readonly<Record<ChessEnding, ChessEndingCopy>> = {
  "won-checkmate": { outcome: "won", sentence: () => "You won. Somewhere, a datacenter is embarrassed.", how: "Checkmate", counted: true },
  "lost-checkmate": { outcome: "lost", sentence: () => "You lost.", how: "Checkmate", counted: true },
  stalemate: { outcome: "drawn", sentence: () => "Drawn. Stalemate.", how: "Stalemate", counted: true },
  insufficient: { outcome: "drawn", sentence: () => "Drawn. Not enough pieces left to finish the job.", how: "Insufficient material", counted: true },
  repetition: { outcome: "drawn", sentence: () => "Drawn. The same position, again and again.", how: "Repetition", counted: true },
  "move-rule": { outcome: "drawn", sentence: () => "Drawn. Too many moves without a capture or a pawn move.", how: "Move rule", counted: true },
  "move-limit": { outcome: "drawn", sentence: () => `Drawn. The game reached ${CHESS_MOVE_LIMIT} half-moves.`, how: "Move limit", counted: true },
  resigned: { outcome: "lost", sentence: () => "You resigned.", how: "Resignation", counted: true },
  "win-claimed": { outcome: "won", sentence: (opponent) => `Win claimed. ${opponent} went two minutes without a move.`, how: "Win claimed", counted: false },
  "model-unavailable": { outcome: "no-result", sentence: () => "No result.", how: "Model unavailable", counted: false },
  abandoned: { outcome: "no-result", sentence: () => "Game closed. Seven days passed without a move from you.", how: "Closed after seven days", counted: false },
  ended: { outcome: "no-result", sentence: () => ENDED_BY_YOU, how: "Ended by you", counted: false },
};

/** "Checkmate, move 22." */
export function endingLine(ending: ChessEnding, plies: number): string {
  return plies > 0 ? `${CHESS_ENDINGS[ending].how}, move ${moveNumber(plies)}.` : `${CHESS_ENDINGS[ending].how}.`;
}

/** The rules page: rules only, one line each. Shared terms and lines come from the kit. */
export const CHESS_RULES: readonly { readonly term: string; readonly line: string }[] = [
  { term: RULE_TERMS.game, line: "Standard chess." },
  { term: RULE_TERMS.endings, line: "Checkmate, stalemate, insufficient material, the 75-move rule and fivefold repetition end a game." },
  { term: "Draw claims.", line: "Threefold repetition and the 50-move rule are draws only when claimed." },
  { term: RULE_TERMS.moveLimit, line: `A game is drawn at ${CHESS_MOVE_LIMIT} half-moves.` },
  { term: RULE_TERMS.resigning, line: SHARED_RULE_LINES.resigning },
  { term: RULE_TERMS.longWaits, line: "After two minutes without a move from the model you may claim the win." },
  { term: RULE_TERMS.closing, line: `A game with no move from you for ${CHESS_IDLE_DAYS_WORDS} days is closed.` },
  { term: RULE_TERMS.oneGame, line: SHARED_RULE_LINES.oneGame },
  { term: RULE_TERMS.notHere, line: "No draw offers and no takebacks." },
  { term: RULE_TERMS.reasoning, line: SHARED_RULE_LINES.reasoning },
];
