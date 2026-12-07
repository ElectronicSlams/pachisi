"use client";

import type { CSSProperties } from "react";

/*
 * The eSlams Chess piece set: original vector silhouettes from the December 2026 chess app design,
 * drawn for this repo (no third-party art). Each piece is a body path and a detail path on a
 * 48 by 48 grid. Standalone copies live in assets/apps/chess/.
 */

export type ChessPieceKind = "k" | "q" | "r" | "b" | "n" | "p";
export type ChessColour = "white" | "black";

const FOOT = "M13 35h22l1.5 4h-25zM10 39h28v4.5H10z";

/** Body and detail paths per piece, on a 48 by 48 grid. */
export const CHESS_PIECE_PATHS: Readonly<Record<ChessPieceKind, { readonly body: string; readonly detail: string }>> = {
  p: { body: `M24 9a6.5 6.5 0 1 1 0 13a6.5 6.5 0 1 1 0-13zM18 22h12v3H18zM20.5 25h7L32 35H16z${FOOT}`, detail: "" },
  r: { body: `M14 8h5v3.5h3V8h4v3.5h3V8h5v9l-3 3H17l-3-3zM17.5 20h13L32 35H16z${FOOT}`, detail: "M17.6 24h12.8" },
  b: { body: `M24 3.5a2.2 2.2 0 1 1 0 4.4a2.2 2.2 0 1 1 0-4.4zM24 7c5 5 8 9.5 8 13.5a8 8 0 0 1-16 0c0-4 3-8.5 8-13.5zM17 28h14v3H17zM20 31h8l4 4H16z${FOOT}`, detail: "M27 12.5l-5 7.5" },
  n: { body: `M34 35c1-12-1-21-9-27l-1-4l-4 5l-9 9c-1.5 1.5-1.5 4 0 5.5l3 2l6-3c1 4-3 7-5 12.5z${FOOT}`, detail: "M18.2 14a1.2 1.2 0 1 1 0 2.4a1.2 1.2 0 1 1 0-2.4zM30.5 31c.5-8-1-14-5.5-18.5" },
  q: { body: `M11 11.6a1.9 1.9 0 1 1 0 3.8a1.9 1.9 0 1 1 0-3.8zM17.5 7.6a1.9 1.9 0 1 1 0 3.8a1.9 1.9 0 1 1 0-3.8zM24 6.1a1.9 1.9 0 1 1 0 3.8a1.9 1.9 0 1 1 0-3.8zM30.5 7.6a1.9 1.9 0 1 1 0 3.8a1.9 1.9 0 1 1 0-3.8zM37 11.6a1.9 1.9 0 1 1 0 3.8a1.9 1.9 0 1 1 0-3.8zM11 15l4.5 8l2-12l3.5 11l3-12.5l3 12.5l3.5-11l2 12l4.5-8L33.5 31h-19zM15 31h18v4H15z${FOOT}`, detail: "M16 27h16" },
  k: { body: `M22.5 3.5h3v3h3v3h-3v4h-3v-4h-3v-3h3zM13 16.5c0-2 3-3.5 6-3.5h10c3 0 6 1.5 6 3.5c0 5-1.5 9.5-3.5 14.5h-15C14.5 26 13 21.5 13 16.5zM15 31h18v4H15z${FOOT}`, detail: "M16.5 27h15M24 17v6.5" },
};

export const CHESS_PIECE_NAMES: Readonly<Record<ChessPieceKind, string>> = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };

/** "K" is a white king, "k" a black king (FEN letters). */
export function pieceFromLetter(letter: string): { readonly kind: ChessPieceKind; readonly colour: ChessColour } | null {
  const kind = letter.toLowerCase();
  if (!(kind in CHESS_PIECE_PATHS)) return null;
  return { kind: kind as ChessPieceKind, colour: letter === letter.toUpperCase() ? "white" : "black" };
}

/** "white knight". */
export function pieceName(letter: string): string {
  const piece = pieceFromLetter(letter);
  return piece ? `${piece.colour} ${CHESS_PIECE_NAMES[piece.kind]}` : "";
}

export type ChessPieceProps = {
  readonly kind: ChessPieceKind;
  readonly colour: ChessColour;
  /**
   * "board": on a square (outline about 1.7 px at a 40 px square). "small": captured rows and
   * other sizes near 18 px, with a heavier outline so 1.5 px shows outside the fill. "large":
   * choosers and sheets.
   */
  readonly size?: "board" | "small" | "large";
  readonly className?: string;
  readonly style?: CSSProperties;
};

/** One piece. Always decorative: the square or row around it carries the spoken name. */
export function ChessPiece({ kind, colour, size = "board", className = "", style }: ChessPieceProps) {
  const paths = CHESS_PIECE_PATHS[kind];
  return (
    <svg
      className={`app-chess-piece app-chess-piece--${colour} app-chess-piece--${size} ${className}`.trim()}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      style={style}
      data-piece={colour === "white" ? kind.toUpperCase() : kind}
    >
      <path className="app-chess-piece__body" d={paths.body} />
      {paths.detail ? <path className="app-chess-piece__detail" d={paths.detail} /> : null}
    </svg>
  );
}

const ORDER = "qrbnp";
/** Sorts FEN letters queen first, pawns last. */
export function sortPieces(letters: readonly string[]): string[] {
  return [...letters].sort((a, b) => ORDER.indexOf(a.toLowerCase()) - ORDER.indexOf(b.toLowerCase()));
}

const COUNT_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
const PLURAL: Readonly<Record<ChessPieceKind, string>> = { k: "kings", q: "queens", r: "rooks", b: "bishops", n: "knights", p: "pawns" };

/** "two pawns and a knight", for spoken summaries of captured pieces. */
export function piecesInWords(letters: readonly string[]): string {
  const counts = new Map<ChessPieceKind, number>();
  for (const letter of sortPieces(letters)) {
    const piece = pieceFromLetter(letter);
    if (piece) counts.set(piece.kind, (counts.get(piece.kind) ?? 0) + 1);
  }
  const parts = [...counts].map(([kind, n]) => (n === 1 ? `a ${CHESS_PIECE_NAMES[kind]}` : `${COUNT_WORDS[n] ?? String(n)} ${PLURAL[kind]}`));
  if (!parts.length) return "nothing";
  if (parts.length === 1) return parts[0] ?? "";
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}
