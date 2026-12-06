export type CellBoardFamily = "grid_3x3" | "connect_four" | "square_board" | "go_board" | "hex_board";

export type CellBoardFrame = {
  readonly kind: "cells";
  readonly family: CellBoardFamily;
  readonly rows: number;
  readonly cols: number;
  /**
   * One token per cell, row-major from the first seat's view (row 0 at the top);
   * length must equal rows * cols. Empty cells are ".", "" or whitespace (null and
   * undefined are also tolerated at runtime). Tokens are explicit per family:
   * - grid_3x3: "X" | "O"
   * - connect_four: "R" | "Y"
   * - square_board: chess letters "KQRBNP" / "kqrbnp" when `chess`; checkers men
   *   "r" | "b" and kings "R" | "B" when `variant: "checkers"` (or the tokens can only
   *   be checkers); otherwise discs "B" | "W" (Othello, Pentago)
   * - go_board: "B" | "W"
   * - hex_board: "R" | "B"
   * Board renders the "Unsupported board state" placeholder (naming the family) for an
   * unknown token, a cell-count mismatch or non-positive dimensions; it never guesses a
   * side. `normalizeCellToken` / `boardFrameFromCells` / `boardFrameFromDisplayFrame`
   * from `@electronicslams/pachisi/game/board-adapter` map other spellings first.
   */
  readonly cells: readonly string[];
  /** Square boards draw chess pieces instead of discs. */
  readonly chess?: boolean;
  /**
   * Square boards without `chess`: "checkers" reads r/b men and R/B kings, "discs"
   * reads B/W discs. Omitted: inferred from the tokens ("B" alone is a disc).
   */
  readonly variant?: "discs" | "checkers" | "pentago";
  /** Last-move cells (one, or from/to for a moved piece). */
  readonly last?: readonly number[];
  /** Winning line, highlighted on completed games. */
  readonly line?: readonly number[];
  /**
   * Which seat sits at the bottom. "second-seat-bottom" turns square, Go and Hex boards
   * 180 degrees (the black seat's chess view). Cells stay row-major from the first
   * seat's view either way. Ignored by grid_3x3 and connect_four (gravity).
   */
  readonly orientation?: "first-seat-bottom" | "second-seat-bottom";
  /** Cells to ring as threatened, e.g. a king in check. */
  readonly check?: readonly number[];
  /** The seat to move (host seat id or label); shown and announced. */
  readonly toMove?: string | null;
  /** Final result; `winner: null` is a draw. Shown and announced instead of `toMove`. */
  readonly result?: { readonly winner: string | null; readonly reason: string } | null;
  /** Rank and file labels on square and Go boards. */
  readonly coordinates?: boolean;
};

export type CardBoardFrame = {
  readonly kind: "cards";
  /** The far seat's hand; null renders a card back. */
  readonly top: readonly (string | null)[];
  /** The near seat's hand, face up. */
  readonly bottom: readonly (string | null)[];
  /** Cards played this round, by seat; null when not yet revealed. */
  readonly played: { readonly top: string | null; readonly bottom: string | null };
  /** The centre card (prize, community card) and its mono caption; null draws an empty slot. */
  readonly centre: { readonly rank: string; readonly caption: string } | null;
  readonly winner?: "top" | "bottom" | null;
};

export type PlaceholderBoardFrame = {
  readonly kind: "placeholder";
  readonly family: string;
  readonly label: string;
};

export type BoardFrame = CellBoardFrame | CardBoardFrame | PlaceholderBoardFrame;

/** A standard playing card written as rank plus suit letter, for example "QH" or "10C". */
export type CardCode = string;

/**
 * TableFrame: the typed public frame for card and dice tables (register 3.8, proposed in
 * docs/contracts.md). React-free and serialisable. Drawn by the boards in src/ui/boards/.
 *
 * Hidden information rule: a TableFrame describes ONE public position. Hands, hole cards and
 * dice that are not public appear only as counts. The optional `own` field carries the
 * viewer's private items and is present only in play mode, for the person's own seat; a
 * spectator frame never has it. Reasoning never enters a frame.
 */
export type TableFrameSeat = {
  /** Host seat id. */
  readonly id: string;
  /** Display name (model or person). */
  readonly name: string;
  /** Short seat tag drawn in the square mark, for example "1" or "A". */
  readonly tag?: string;
  /** Cards held, as a count only. */
  readonly handCount: number;
  readonly folded?: boolean;
  /** The seat that moved into this position (replay) or is to act (play). */
  readonly acting?: boolean;
  /** Per-game figures as label and value, for example stack, tricks, penalty points. */
  readonly figures?: readonly { readonly label: string; readonly value: string | number }[];
};

export type TableFrame = {
  readonly seats: readonly TableFrameSeat[];
  /** Public cards in the middle: community cards, the current trick, a discard top. */
  readonly board?: readonly CardCode[];
  /** Discard pile, oldest first, only as far as it is public. */
  readonly discards?: readonly CardCode[];
  readonly deckCount?: number;
  readonly pot?: number;
  /** Chips committed this street by seat index. */
  readonly commitments?: readonly number[];
  readonly turn?: { readonly seat: number | null; readonly label: string } | null;
  /** Play mode only: the person's own private items. Never present for spectators. */
  readonly own?: { readonly seat: number; readonly cards: readonly CardCode[] } | null;
};
