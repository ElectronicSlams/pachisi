/** Shared presentation types for the watching area. Plain serialisable data; hosts build them. */

/** How a side is marked: a coloured disc, or a lettered tag for seats. Shape and letter carry the side; colour is secondary. */
export type SideMark =
  /**
   * "board-first" and "board-second" match the shared Board's own disc colours (its first-seat and
   * second-seat discs), for plates that sit beside that Board.
   */
  | { readonly kind: "disc"; readonly color: "white" | "black" | "red" | "yellow" | "board-first" | "board-second" }
  | { readonly kind: "tag"; readonly text: string };

/** One seat in a match: a model or a person. */
export type WatchParticipant = {
  /**
   * Stable identity used by the follow-one-model filter. Two seats held by the same model share
   * one key (for a model, its `ModelIdentity.id`; for a person, their username).
   */
  readonly key: string;
  /** Display name, or the raw id when no display name exists (set `raw`). */
  readonly name: string;
  /** Shown in mono when the model has no display name (an id no longer in the roster). */
  readonly raw?: boolean;
  /** Host-supplied link to the model or profile page. No link when absent. */
  readonly href?: string;
  /** The game's own word for the side ("White", "Red", "Seat 3", "Teammate 1"). */
  readonly sideName: string;
  /** 1-based seat number. Used to tell seats apart when there are more than two. */
  readonly seat?: number;
  readonly mark?: SideMark;
  /** Provider for the small mark: an image URL the host supplies, or initials from the name. */
  readonly provider?: { readonly name: string; readonly markUrl?: string | null };
  /** Team id for cooperative games. */
  readonly team?: string;
};

/** One recorded move. Reasoning travels beside the board frame, never inside it. */
export type ReplayEntry = {
  /** 1-based step. Step 0 is the starting position and has no entry. */
  readonly step: number;
  /** Index into the participants array. */
  readonly actor: number;
  /** The move in plain words ("Rook takes on e5"). */
  readonly label: string;
  /** Standard notation shown beside the words ("Rxe5"). */
  readonly notation?: string;
  /** The model's own explanation as recorded, or null when none was recorded. */
  readonly reasoning: string | null;
  /** Carried over from an earlier run of the same game, which kept no reasoning. */
  readonly reconstructed?: boolean;
  /** Label shown while the move is sealed ("Makes a sealed throw"). */
  readonly sealedLabel?: string;
  /** First step at which the real label may be shown. Before it, `sealedLabel` is shown. */
  readonly revealsAtStep?: number;
  /** Turn number when one turn records several events (backgammon dice). Defaults to `step`. */
  readonly turn?: number;
};

/** A labelled figure read from the public state at a step ("Stack 13", "Store 12"). */
export type PlateFigure = { readonly label: string; readonly value: string | number };

/** A participant's result. Words carry it; dimming is extra. */
export type ParticipantResult = "won" | "lost" | "drew" | "folded" | { readonly text: string; readonly dim?: boolean };

/** Name shown for a participant; seat numbers disambiguate when a match has more than two seats. */
export function participantLabel(participant: WatchParticipant, all: readonly WatchParticipant[]): string {
  if (participant.seat != null && all.length > 2) return `${participant.name} (seat ${participant.seat})`;
  return participant.name;
}
