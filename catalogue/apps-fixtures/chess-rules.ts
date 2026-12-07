/* A small chess rules checker for the chess app fixtures and tests only. The app itself has no
   rules: legal moves come from the server. This replays the real sample games move by move so
   every position, move label, captured set and material figure on the wall is computed, then
   checked against the sample file by tests/apps-chess.test.tsx. */

export type Colour = "w" | "b";
export type Position = {
  /** 64 squares, a8 first, h1 last; "" for empty. */
  readonly board: readonly string[];
  readonly turn: Colour;
  readonly castling: string;
  /** The square a pawn skipped on the last move, or null. */
  readonly ep: string | null;
  readonly halfmove: number;
  readonly fullmove: number;
};
export type Move = { readonly from: string; readonly to: string; readonly promotion?: "q" | "r" | "b" | "n" };

const FILES = "abcdefgh";
const index = (sq: string) => (8 - Number(sq[1])) * 8 + FILES.indexOf(sq[0] ?? "a");
const square = (i: number) => `${FILES[i % 8]}${8 - Math.floor(i / 8)}`;
const colourOf = (piece: string): Colour | null => (piece ? (piece === piece.toUpperCase() ? "w" : "b") : null);
const onBoard = (file: number, rank: number) => file >= 0 && file < 8 && rank >= 0 && rank < 8;

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export function parseFen(fen: string): Position {
  const [placement = "", turn = "w", castling = "-", ep = "-", half = "0", full = "1"] = fen.trim().split(/\s+/u);
  const board: string[] = [];
  for (const ch of placement.replace(/\//gu, "")) {
    if (/[1-8]/u.test(ch)) for (let k = 0; k < Number(ch); k += 1) board.push("");
    else board.push(ch);
  }
  if (board.length !== 64) throw Error(`Bad FEN ${fen}`);
  return { board, turn: turn === "b" ? "b" : "w", castling: castling === "-" ? "" : castling, ep: ep === "-" ? null : ep, halfmove: Number(half), fullmove: Number(full) };
}

export function placementOf(board: readonly string[]): string {
  let out = "";
  for (let r = 0; r < 8; r += 1) {
    let empty = 0;
    for (let f = 0; f < 8; f += 1) {
      const piece = board[r * 8 + f] ?? "";
      if (!piece) { empty += 1; continue; }
      if (empty) { out += String(empty); empty = 0; }
      out += piece;
    }
    if (empty) out += String(empty);
    if (r < 7) out += "/";
  }
  return out;
}

/** Full FEN. The en passant field is written only when a legal capture exists (as the platform does). */
export function fenOf(position: Position): string {
  const epLegal = position.ep && legalMoves(position).some((m) => m.to === position.ep && /p/iu.test(position.board[index(m.from)] ?? ""));
  return `${placementOf(position.board)} ${position.turn} ${position.castling || "-"} ${epLegal ? position.ep : "-"} ${position.halfmove} ${position.fullmove}`;
}

/** True if a piece of `by` attacks square i. */
function attacked(board: readonly string[], i: number, by: Colour): boolean {
  const file = i % 8, rank = Math.floor(i / 8);
  const is = (f: number, r: number, piece: string) => onBoard(f, r) && board[r * 8 + f] === piece;
  const own = (p: string) => (by === "w" ? p.toUpperCase() : p.toLowerCase());
  const pawnRank = by === "w" ? rank + 1 : rank - 1;
  if (is(file - 1, pawnRank, own("p")) || is(file + 1, pawnRank, own("p"))) return true;
  for (const [df, dr] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] as const) if (is(file + df, rank + dr, own("n"))) return true;
  for (let df = -1; df <= 1; df += 1) for (let dr = -1; dr <= 1; dr += 1) if ((df || dr) && is(file + df, rank + dr, own("k"))) return true;
  const rays: readonly (readonly [number, number, string])[] = [
    [1, 0, "rq"], [-1, 0, "rq"], [0, 1, "rq"], [0, -1, "rq"], [1, 1, "bq"], [1, -1, "bq"], [-1, 1, "bq"], [-1, -1, "bq"],
  ];
  for (const [df, dr, kinds] of rays) {
    let f = file + df, r = rank + dr;
    while (onBoard(f, r)) {
      const piece = board[r * 8 + f] ?? "";
      if (piece) {
        if (colourOf(piece) === by && kinds.includes(piece.toLowerCase())) return true;
        break;
      }
      f += df; r += dr;
    }
  }
  return false;
}

export function inCheck(position: Position, colour: Colour = position.turn): boolean {
  const king = position.board.indexOf(colour === "w" ? "K" : "k");
  return king >= 0 && attacked(position.board, king, colour === "w" ? "b" : "w");
}

/** The king's square if the side to move is in check, else null. */
export function checkSquare(position: Position): string | null {
  return inCheck(position) ? square(position.board.indexOf(position.turn === "w" ? "K" : "k")) : null;
}

function pseudoMoves(position: Position): Move[] {
  const { board, turn } = position;
  const out: Move[] = [];
  const enemy: Colour = turn === "w" ? "b" : "w";
  for (let i = 0; i < 64; i += 1) {
    const piece = board[i] ?? "";
    if (colourOf(piece) !== turn) continue;
    const kind = piece.toLowerCase();
    const file = i % 8, rank = Math.floor(i / 8);
    const add = (to: number) => {
      if (kind === "p" && (Math.floor(to / 8) === 0 || Math.floor(to / 8) === 7)) {
        for (const promotion of ["q", "r", "b", "n"] as const) out.push({ from: square(i), to: square(to), promotion });
      } else out.push({ from: square(i), to: square(to) });
    };
    if (kind === "p") {
      const dir = turn === "w" ? -1 : 1;
      const one = (rank + dir) * 8 + file;
      if (onBoard(file, rank + dir) && !board[one]) {
        add(one);
        const startRank = turn === "w" ? 6 : 1;
        const two = (rank + 2 * dir) * 8 + file;
        if (rank === startRank && !board[two]) add(two);
      }
      for (const df of [-1, 1]) {
        if (!onBoard(file + df, rank + dir)) continue;
        const to = (rank + dir) * 8 + file + df;
        if (colourOf(board[to] ?? "") === enemy || (position.ep && square(to) === position.ep)) add(to);
      }
      continue;
    }
    const steps: Record<string, readonly (readonly [number, number])[]> = {
      n: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]],
      k: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]],
      b: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
      r: [[1, 0], [-1, 0], [0, 1], [0, -1]],
      q: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]],
    };
    const slides = kind === "b" || kind === "r" || kind === "q";
    for (const [df, dr] of steps[kind] ?? []) {
      let f = file + df, r = rank + dr;
      while (onBoard(f, r)) {
        const target = board[r * 8 + f] ?? "";
        if (colourOf(target) === turn) break;
        add(r * 8 + f);
        if (target || !slides) break;
        f += df; r += dr;
      }
    }
    if (kind === "k") {
      const home = turn === "w" ? 60 : 4;
      if (i === home && !attacked(board, i, enemy)) {
        const [kingSide, queenSide] = turn === "w" ? ["K", "Q"] : ["k", "q"];
        if (position.castling.includes(kingSide) && !board[i + 1] && !board[i + 2] && !attacked(board, i + 1, enemy) && !attacked(board, i + 2, enemy)) out.push({ from: square(i), to: square(i + 2) });
        if (position.castling.includes(queenSide) && !board[i - 1] && !board[i - 2] && !board[i - 3] && !attacked(board, i - 1, enemy) && !attacked(board, i - 2, enemy)) out.push({ from: square(i), to: square(i - 2) });
      }
    }
  }
  return out;
}

export type Applied = { readonly position: Position; readonly captured: string | null };

/** Plays one move (no legality check). Returns the new position and the captured piece, if any. */
export function applyMove(position: Position, move: Move): Applied {
  const board = [...position.board];
  const from = index(move.from), to = index(move.to);
  let piece = board[from] ?? "";
  const kind = piece.toLowerCase();
  let captured: string | null = board[to] || null;
  if (kind === "p" && move.to === position.ep && !board[to]) {
    const victim = to + (position.turn === "w" ? 8 : -8);
    captured = board[victim] || null;
    board[victim] = "";
  }
  if (kind === "k" && Math.abs(to - from) === 2) {
    const rookFrom = to > from ? to + 1 : to - 2, rookTo = to > from ? to - 1 : to + 1;
    board[rookTo] = board[rookFrom] ?? "";
    board[rookFrom] = "";
  }
  if (move.promotion) piece = position.turn === "w" ? move.promotion.toUpperCase() : move.promotion;
  board[to] = piece;
  board[from] = "";
  let castling = position.castling;
  const strip = (sq: string, rights: string) => { if (move.from === sq || move.to === sq) castling = castling.replace(new RegExp(`[${rights}]`, "gu"), ""); };
  strip("e1", "KQ"); strip("e8", "kq"); strip("h1", "K"); strip("a1", "Q"); strip("h8", "k"); strip("a8", "q");
  const ep = kind === "p" && Math.abs(to - from) === 16 ? square((to + from) / 2) : null;
  return {
    position: {
      board, castling, ep,
      turn: position.turn === "w" ? "b" : "w",
      halfmove: kind === "p" || captured ? 0 : position.halfmove + 1,
      fullmove: position.turn === "b" ? position.fullmove + 1 : position.fullmove,
    },
    captured,
  };
}

export function legalMoves(position: Position): Move[] {
  return pseudoMoves(position).filter((move) => !inCheck(applyMove(position, move).position, position.turn));
}

export function parseUci(uci: string): Move {
  const promotion = uci[4] as Move["promotion"];
  return promotion ? { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion } : { from: uci.slice(0, 2), to: uci.slice(2, 4) };
}

/** Standard notation for a legal move in a position, with check and mate marks. */
export function sanOf(position: Position, move: Move): string {
  const piece = position.board[index(move.from)] ?? "";
  const kind = piece.toLowerCase();
  const next = applyMove(position, move);
  const suffix = inCheck(next.position) ? (legalMoves(next.position).length ? "+" : "#") : "";
  if (kind === "k" && Math.abs(index(move.to) - index(move.from)) === 2) return (move.to[0] === "g" ? "O-O" : "O-O-O") + suffix;
  const capture = next.captured !== null;
  if (kind === "p") return `${capture ? `${move.from[0]}x` : ""}${move.to}${move.promotion ? `=${move.promotion.toUpperCase()}` : ""}${suffix}`;
  const rivals = legalMoves(position).filter((m) => m.to === move.to && m.from !== move.from && position.board[index(m.from)] === piece);
  let from = "";
  if (rivals.length) {
    if (!rivals.some((m) => m.from[0] === move.from[0])) from = move.from[0] ?? "";
    else if (!rivals.some((m) => m.from[1] === move.from[1])) from = move.from[1] ?? "";
    else from = move.from;
  }
  return `${kind.toUpperCase()}${from}${capture ? "x" : ""}${move.to}${suffix}`;
}

const VALUE: Readonly<Record<string, number>> = { q: 9, r: 5, b: 3, n: 3, p: 1, k: 0 };
/** Material on the board, White minus Black, in pawn points (a promoted pawn counts as its new piece). */
export function materialBalance(board: readonly string[]): number {
  return board.reduce((sum, piece) => sum + (piece ? (colourOf(piece) === "w" ? 1 : -1) * (VALUE[piece.toLowerCase()] ?? 0) : 0), 0);
}

export type Replayed = {
  readonly position: Position;
  readonly fen: string;
  /** Pieces White has taken (black pieces, lower case) and Black has taken (white pieces, upper case), from the move history. */
  readonly takenByWhite: readonly string[];
  readonly takenByBlack: readonly string[];
  readonly last: { readonly from: string; readonly to: string } | null;
  readonly sans: readonly string[];
};

/** Replays `plies` UCI moves from the start, checking each is legal. Throws on an illegal move. */
export function replay(uci: readonly string[], plies = uci.length): Replayed {
  let position = parseFen(START_FEN);
  const takenByWhite: string[] = [], takenByBlack: string[] = [], sans: string[] = [];
  let last: Replayed["last"] = null;
  for (const token of uci.slice(0, plies)) {
    const move = parseUci(token);
    const legal = legalMoves(position).some((m) => m.from === move.from && m.to === move.to && m.promotion === move.promotion);
    if (!legal) throw Error(`Illegal move ${token} in ${fenOf(position)}`);
    sans.push(sanOf(position, move));
    const mover = position.turn;
    const applied = applyMove(position, move);
    if (applied.captured) (mover === "w" ? takenByWhite : takenByBlack).push(applied.captured);
    position = applied.position;
    last = { from: move.from, to: move.to };
  }
  return { position, fen: fenOf(position), takenByWhite, takenByBlack, last, sans };
}

/** Legal targets of the piece on `from`, for selection fixtures: each with whether it captures. */
export function targetsFrom(position: Position, from: string): { readonly square: string; readonly capture: boolean }[] {
  const seen = new Map<string, boolean>();
  for (const move of legalMoves(position)) {
    if (move.from !== from) continue;
    const capture = Boolean(position.board[index(move.to)]) || (position.ep === move.to && /p/iu.test(position.board[index(from)] ?? ""));
    seen.set(move.to, capture);
  }
  return [...seen].map(([sq, capture]) => ({ square: sq, capture })).sort((a, b) => a.square.localeCompare(b.square));
}
