"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ChessPiece, pieceFromLetter, pieceName } from "./pieces";

/*
 * The chess board for the app. Built here rather than on src/ui/boards/chess-play-board.tsx because
 * that board draws symbol-font glyphs, keeps selection and promotion in its own state (so a wall
 * cannot show a chosen piece or a lifted one), has no drag, no named-square marks for replays and
 * no dimmed state. This one is controlled: the host passes every mark and receives every press.
 */

const FILES = "abcdefgh";

export type ChessTarget = { readonly square: string; readonly capture: boolean };

export type ChessBoardProps = {
  /** FEN piece placement, rank 8 first. */
  readonly placement: string;
  /** The side at the bottom. "black" turns the board round. */
  readonly orientation?: "white" | "black";
  /** The move that led here: both squares tinted and outlined. */
  readonly last?: { readonly from: string; readonly to: string } | null;
  /** The square of a king in check: double ring and a plus sign, never colour alone. */
  readonly check?: string | null;
  /** The chosen piece's square. */
  readonly selected?: string | null;
  /** Legal targets of the chosen piece: a dot on empty squares, a ring on captures. */
  readonly targets?: readonly ChessTarget[];
  /** A piece being dragged: drawn lifted above the thumb. */
  readonly lifted?: string | null;
  /** The square under the finger during a drag. */
  readonly over?: string | null;
  /** Squares the model named in its words (replays only): dashed outline. */
  readonly named?: readonly string[];
  readonly coordinates?: boolean;
  /** Paused (offline, signed out): faded and not interactive. */
  readonly dim?: boolean;
  /** Squares are buttons. Off for replays, results and thumbnails. */
  readonly interactive?: boolean;
  /** Read each square aloud (default). Off for small thumbnails, which are one image. */
  readonly labelSquares?: boolean;
  /** Accessible name of the board: "Chess board. You are White." */
  readonly label: string;
  readonly onSquare?: (square: string) => void;
  readonly onDragStart?: (square: string) => void;
  readonly onDragOver?: (square: string | null) => void;
  readonly onDrop?: (square: string | null) => void;
};

/** Parses FEN piece placement into 64 letters ("" for empty), a8 first. */
export function placementSquares(placement: string): string[] {
  const out: string[] = [];
  for (const ch of (placement.split(" ")[0] ?? "").replace(/\//gu, "")) {
    if (/[1-8]/u.test(ch)) for (let k = 0; k < Number(ch); k += 1) out.push("");
    else out.push(ch);
  }
  return out.length === 64 ? out : Array.from({ length: 64 }, () => "");
}

/** The spoken name of one square: "e4, white pawn, last move". One wording everywhere. */
export function squareLabel(square: string, piece: string, marks: { readonly last?: boolean; readonly selected?: boolean; readonly named?: boolean; readonly check?: boolean; readonly target?: ChessTarget | null }): string {
  const parts = [square, piece ? pieceName(piece) : "empty"];
  if (marks.last) parts.push("last move");
  if (marks.selected) parts.push("selected");
  if (marks.named) parts.push("named by the model");
  if (marks.check) parts.push("in check");
  if (marks.target) parts.push(marks.target.capture ? "can capture here" : "can move here");
  return parts.join(", ");
}

export function ChessBoard({
  placement, orientation = "white", last = null, check = null, selected = null, targets = [], lifted = null, over = null,
  named = [], coordinates = true, dim = false, interactive = false, labelSquares = true, label, onSquare, onDragStart, onDragOver, onDrop,
}: ChessBoardProps) {
  const grid = placementSquares(placement);
  const flip = orientation === "black";
  const [focus, setFocus] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const live = interactive && !dim;
  const targetBySquare = new Map(targets.map((target) => [target.square, target]));
  const namedSet = new Set(named);
  const at = (visualIndex: number) => {
    const i = flip ? 63 - visualIndex : visualIndex;
    return { i, sq: `${FILES[i % 8]}${8 - Math.floor(i / 8)}` };
  };
  const focused = focus ?? selected ?? at(56).sq;

  const squareFromPoint = (event: PointerEvent<HTMLDivElement>): string | null => {
    const box = root.current?.getBoundingClientRect();
    if (!box) return null;
    const col = Math.floor(((event.clientX - box.left) / box.width) * 8), row = Math.floor(((event.clientY - box.top) / box.height) * 8);
    if (col < 0 || col > 7 || row < 0 || row > 7) return null;
    return at(row * 8 + col).sq;
  };
  const move = (event: KeyboardEvent<HTMLElement>, visualIndex: number) => {
    const row = Math.floor(visualIndex / 8), col = visualIndex % 8;
    const next = ({ ArrowUp: [row - 1, col], ArrowDown: [row + 1, col], ArrowLeft: [row, col - 1], ArrowRight: [row, col + 1], Home: [row, 0], End: [row, 7] } as Record<string, [number, number]>)[event.key];
    if (!next) return;
    event.preventDefault();
    const [r, c] = [Math.min(7, Math.max(0, next[0])), Math.min(7, Math.max(0, next[1]))];
    const sq = at(r * 8 + c).sq;
    setFocus(sq);
    root.current?.querySelector<HTMLElement>(`[data-square="${sq}"]`)?.focus();
  };

  const cells = Array.from({ length: 64 }, (_, visualIndex) => {
    const { i, sq } = at(visualIndex);
    const letter = grid[i] ?? "";
    const piece = pieceFromLetter(letter);
    const fileIndex = i % 8, rankIndex = Math.floor(i / 8);
    const tone = (fileIndex + rankIndex) % 2 === 0 ? "light" : "dark";
    const target = targetBySquare.get(sq) ?? null;
    const isLast = last ? last.from === sq || last.to === sq : false;
    const marks = { last: isLast, selected: selected === sq, named: namedSet.has(sq), check: check === sq, target };
    const className = [
      "app-chess-sq", `app-chess-sq--${tone}`,
      isLast ? "app-chess-sq--last" : "", selected === sq ? "app-chess-sq--selected" : "", over === sq ? "app-chess-sq--over" : "",
      namedSet.has(sq) ? "app-chess-sq--named" : "", check === sq ? "app-chess-sq--check" : "", lifted === sq ? "app-chess-sq--lifted" : "",
    ].filter(Boolean).join(" ");
    const showRank = coordinates && visualIndex % 8 === 0;
    const showFile = coordinates && visualIndex >= 56;
    const inner = (
      <>
        {piece ? <ChessPiece kind={piece.kind} colour={piece.colour} className={lifted === sq ? "app-chess-piece--lift" : ""} /> : null}
        {target ? <span className={target.capture ? "app-chess-ring" : "app-chess-dot"} aria-hidden="true" /> : null}
        {check === sq ? <span className="app-chess-check-mark" aria-hidden="true">+</span> : null}
        {showRank ? <span className="app-chess-coord app-chess-coord--rank" aria-hidden="true">{8 - rankIndex}</span> : null}
        {showFile ? <span className="app-chess-coord app-chess-coord--file" aria-hidden="true">{FILES[fileIndex]}</span> : null}
      </>
    );
    if (live) {
      return (
        <button
          key={sq}
          type="button"
          className={className}
          data-square={sq}
          aria-label={squareLabel(sq, letter, marks)}
          aria-pressed={selected === sq}
          tabIndex={sq === focused ? 0 : -1}
          onFocus={() => setFocus(sq)}
          onKeyDown={(event) => move(event, visualIndex)}
          onClick={() => onSquare?.(sq)}
        >
          {inner}
        </button>
      );
    }
    if (!labelSquares) return <span key={sq} className={className} data-square={sq}>{inner}</span>;
    return <span key={sq} className={className} data-square={sq} role="img" aria-label={squareLabel(sq, letter, marks)}>{inner}</span>;
  });

  return (
    <div
      ref={root}
      className={`app-chess-board${dim ? " app-chess-board--dim" : ""}${live ? " app-chess-board--live" : ""}`}
      role={labelSquares ? "group" : "img"}
      aria-label={label}
      aria-disabled={interactive && dim ? true : undefined}
      data-orientation={orientation}
      onPointerDown={live && onDragStart ? (event) => {
        const sq = squareFromPoint(event);
        if (!sq || !grid[(8 - Number(sq[1])) * 8 + FILES.indexOf(sq[0] ?? "a")]) return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        onDragStart(sq);
      } : undefined}
      onPointerMove={live && lifted && onDragOver ? (event) => onDragOver(squareFromPoint(event)) : undefined}
      onPointerUp={live && lifted && onDrop ? (event) => onDrop(squareFromPoint(event)) : undefined}
    >
      {cells}
    </div>
  );
}
