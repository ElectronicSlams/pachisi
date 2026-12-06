"use client";
import { useRef, useState, type KeyboardEvent } from "react";

export type ChessPromotionPiece = "q" | "r" | "b" | "n";

export type ChessPlayPosition = {
  /** FEN field 1, piece placement from rank 8 to rank 1 ("rnbqkbnr/pppppppp/8/..."). */
  readonly placement: string;
  /** The move that led here, for the last-move tint. */
  readonly last?: { readonly from: string; readonly to: string } | null;
  /** The square of a king in check. */
  readonly check?: string | null;
};

export type ChessLegalMove = {
  readonly from: string;
  readonly to: string;
  /** The host's own legal-action token, reported unchanged ("c2c3", "e7e8q"). */
  readonly token: string;
  readonly promotion?: ChessPromotionPiece;
};

export type ChessPlayBoardProps = {
  readonly position: ChessPlayPosition;
  /** Legal moves from the host. The board marks these and nothing else; it never decides legality. */
  readonly legalMoves: readonly ChessLegalMove[];
  /** Reports exactly one chosen token. */
  readonly onMove: (token: string) => void;
  /** The person's side sits at the bottom. Default "white". */
  readonly orientation?: "white" | "black";
  /** Holds the board while a move is confirmed or the model plays. */
  readonly disabled?: boolean;
  /** Accessible name of the board. Default "Chess board. Your move as White." (or Black). */
  readonly label?: string;
};

const GLYPH: Record<string, string> = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
const PIECE: Record<string, string> = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };
const PROMOTION_NAME: Record<ChessPromotionPiece, string> = { q: "Queen", r: "Rook", b: "Bishop", n: "Knight" };
const FILES = "abcdefgh";

/** Parses FEN piece placement into 8 rows of 8 ("" for empty); null when malformed. */
export function parsePlacement(placement: string): string[][] | null {
  const rows = placement.trim().split(" ")[0]?.split("/") ?? [];
  if (rows.length !== 8) return null;
  const grid: string[][] = [];
  for (const row of rows) {
    const out: string[] = [];
    for (const ch of row) {
      if (/[1-8]/.test(ch)) for (let k = 0; k < Number(ch); k++) out.push("");
      else if (/[kqrbnpKQRBNP]/.test(ch)) out.push(ch);
      else return null;
    }
    if (out.length !== 8) return null;
    grid.push(out);
  }
  return grid;
}

/**
 * Chess board for play: the person's position plus the host's legal moves; reports one
 * chosen move token. Tap a piece, then tap a target (no drag needed). Arrow keys move across
 * squares, Enter or Space selects then confirms, Escape clears. Each square is named
 * ("c3, empty, legal move"). Promotion opens a chooser of the pieces the host allows.
 *
 * Hidden information: chess has none; the board draws only the position passed and never
 * receives reasoning. Replay frames use pachisi's Board, not this component.
 */
export function ChessPlayBoard({ position, legalMoves, onMove, orientation = "white", disabled = false, label }: ChessPlayBoardProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [promotion, setPromotion] = useState<readonly ChessLegalMove[] | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const grid = parsePlacement(position.placement);
  const flip = orientation === "black";
  const boardLabel = label ?? `Chess board. Your move as ${orientation === "white" ? "White" : "Black"}.`;
  if (!grid) {
    return <div className="ui-chess-play-board ui-chess-play-board--invalid" role="note">Unsupported board state</div>;
  }
  const targets = selected ? legalMoves.filter((m) => m.from === selected) : [];
  const targetSquares = new Set(targets.map((m) => m.to));
  const movable = new Set(legalMoves.map((m) => m.from));
  const squareAt = (vr: number, vf: number) => {
    const r = flip ? 7 - vr : vr;
    const f = flip ? 7 - vf : vf;
    return { r, f, sq: `${FILES[f]}${8 - r}` };
  };
  const focused = focus ?? selected ?? squareAt(7, 0).sq;

  const press = (sq: string) => {
    if (disabled) return;
    if (selected && targetSquares.has(sq)) {
      const moves = targets.filter((m) => m.to === sq);
      if (moves.length > 1 || moves[0]?.promotion) {
        setPromotion(moves);
        return;
      }
      const move = moves[0];
      if (!move) return;
      setSelected(null);
      onMove(move.token);
      return;
    }
    if (movable.has(sq)) {
      setSelected(selected === sq ? null : sq);
      setPromotion(null);
      return;
    }
    setSelected(null);
    setPromotion(null);
  };
  const choosePromotion = (move: ChessLegalMove) => {
    setPromotion(null);
    setSelected(null);
    onMove(move.token);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, vr: number, vf: number) => {
    let nr = vr;
    let nf = vf;
    if (event.key === "ArrowUp") nr = Math.max(0, vr - 1);
    else if (event.key === "ArrowDown") nr = Math.min(7, vr + 1);
    else if (event.key === "ArrowLeft") nf = Math.max(0, vf - 1);
    else if (event.key === "ArrowRight") nf = Math.min(7, vf + 1);
    else if (event.key === "Home") nf = 0;
    else if (event.key === "End") nf = 7;
    else if (event.key === "Escape") { setSelected(null); setPromotion(null); return; }
    else return;
    event.preventDefault();
    const next = squareAt(nr, nf).sq;
    setFocus(next);
    root.current?.querySelector<HTMLButtonElement>(`[data-square="${next}"]`)?.focus();
  };

  const cells = [];
  for (let vr = 0; vr < 8; vr++) {
    for (let vf = 0; vf < 8; vf++) {
      const { r, f, sq } = squareAt(vr, vf);
      const pc = grid[r]?.[f] ?? "";
      const white = pc !== "" && pc === pc.toUpperCase();
      const isTarget = targetSquares.has(sq);
      const isLast = position.last ? position.last.from === sq || position.last.to === sq : false;
      const isCheck = position.check === sq;
      const isSelected = selected === sq;
      const name = `${sq}, ${pc ? `${white ? "white" : "black"} ${PIECE[pc.toLowerCase()]}` : "empty"}${isSelected ? ", selected" : ""}${isTarget ? ", legal move" : ""}${isCheck ? ", in check" : ""}`;
      cells.push(
        <button
          key={sq}
          type="button"
          className="ui-chess-play-board__square"
          data-square={sq}
          data-tone={(r + f) % 2 === 0 ? "light" : "dark"}
          data-last={isLast ? "" : undefined}
          data-selected={isSelected ? "" : undefined}
          data-target={isTarget ? (pc ? "capture" : "move") : undefined}
          data-check={isCheck ? "" : undefined}
          aria-label={name}
          aria-pressed={isSelected}
          disabled={disabled}
          tabIndex={sq === focused ? 0 : -1}
          onFocus={() => setFocus(sq)}
          onKeyDown={(event) => onKeyDown(event, vr, vf)}
          onClick={() => press(sq)}
        >
          {pc ? <span className={`ui-chess-play-board__piece ui-chess-play-board__piece--${white ? "white" : "black"}`} aria-hidden="true">{`${GLYPH[pc.toLowerCase()]}︎`}</span> : null}
          {vf === 0 ? <span className="ui-chess-play-board__rank" aria-hidden="true">{8 - r}</span> : null}
          {vr === 7 ? <span className="ui-chess-play-board__file" aria-hidden="true">{FILES[f]}</span> : null}
        </button>,
      );
    }
  }
  return (
    <div className="ui-chess-play-board">
      <div className="ui-chess-play-board__grid" role="group" aria-label={boardLabel} ref={root}>{cells}</div>
      {promotion ? (
        <div className="ui-chess-play-board__promotion" role="group" aria-label="Promote the pawn to">
          <span className="ui-board-lab">Promote to</span>
          {promotion.map((m) => (
            <button key={m.token} type="button" className="ui-chess-play-board__promote" onClick={() => choosePromotion(m)}>
              {m.promotion ? PROMOTION_NAME[m.promotion] : m.token}
            </button>
          ))}
          <button type="button" className="ui-chess-play-board__promote" onClick={() => setPromotion(null)}>Cancel</button>
        </div>
      ) : null}
    </div>
  );
}
