/*
 * The Go rules the app works out for itself, on the platform's rule set: 9x9, komi 6.5, area scoring, dead stones never
 * removed, positional superko, suicide not allowed unless it captures. Pure functions, no state. The platform sends the
 * legal points each turn; the app uses this to say why a point is not legal and to count the final board.
 *
 * A board is 81 characters, row 1 (the top) first: "." empty, "B" black, "W" white. Points are the platform's numbers,
 * 0 (top left) to 80 (bottom right), counted along rows.
 */

export type GoColour = "black" | "white";
export type GoStone = "B" | "W";
export type GoMove = number | "pass";
/** Why a point cannot take a stone now. */
export type GoRefusal = "occupied" | "suicide" | "superko";

export const GO_SIZE = 9;
export const GO_POINTS = GO_SIZE * GO_SIZE;
export const GO_KOMI = 6.5;
/** The game is counted at this many moves (platform cap). */
export const GO_MOVE_CAP = 180;
export const EMPTY_BOARD = ".".repeat(GO_POINTS);
/** The five star points of a 9x9 board: C7, G7, E5, C3, G3. */
export const STAR_POINTS: readonly number[] = [20, 24, 40, 56, 60];

export const stoneOf = (colour: GoColour): GoStone => (colour === "black" ? "B" : "W");
export const colourOf = (stone: GoStone): GoColour => (stone === "B" ? "black" : "white");
export const otherColour = (colour: GoColour): GoColour => (colour === "black" ? "white" : "black");
/** Move 1 is Black's. */
export const moverOf = (ply: number): GoColour => (ply % 2 === 1 ? "black" : "white");

/** Column letters as Go players write them: A to J, no I. */
export const GO_COLUMNS = "ABCDEFGHJ";

/** The one coordinate form: column letter A to J (no I) from the left, row 1 to 9 from the bottom. Point 40 is "E5". */
export function pointName(point: number): string {
  const row = Math.floor(point / GO_SIZE), col = point % GO_SIZE;
  return `${GO_COLUMNS[col]}${GO_SIZE - row}`;
}

/** "E5" to 40; null for anything that is not a point. */
export function pointFromName(name: string): number | null {
  const match = /^([A-HJ])([1-9])$/u.exec(name.trim().toUpperCase());
  if (!match) return null;
  return (GO_SIZE - Number(match[2])) * GO_SIZE + GO_COLUMNS.indexOf(match[1]!);
}

export function neighbours(point: number): number[] {
  const row = Math.floor(point / GO_SIZE), col = point % GO_SIZE;
  const out: number[] = [];
  if (row > 0) out.push(point - GO_SIZE);
  if (row < GO_SIZE - 1) out.push(point + GO_SIZE);
  if (col > 0) out.push(point - 1);
  if (col < GO_SIZE - 1) out.push(point + 1);
  return out;
}

/** The chain of stones through a point and its liberties. */
export function chainAt(board: string, point: number): { readonly stones: number[]; readonly liberties: number[] } {
  const colour = board[point];
  if (colour !== "B" && colour !== "W") return { stones: [], liberties: [] };
  const seen = new Set<number>([point]);
  const liberties = new Set<number>();
  const stack = [point];
  while (stack.length) {
    const p = stack.pop()!;
    for (const n of neighbours(p)) {
      const c = board[n];
      if (c === ".") liberties.add(n);
      else if (c === colour && !seen.has(n)) { seen.add(n); stack.push(n); }
    }
  }
  return { stones: [...seen].sort((a, b) => a - b), liberties: [...liberties].sort((a, b) => a - b) };
}

const setAt = (board: string, point: number, value: string) => board.slice(0, point) + value + board.slice(point + 1);

export type GoPlayResult =
  | { readonly ok: true; readonly board: string; readonly captured: readonly number[] }
  | { readonly ok: false; readonly refusal: GoRefusal };

/**
 * Places a stone. `history` holds every earlier whole-board position (the start included); a move that recreates one
 * is refused (positional superko). Captures come off before suicide is judged.
 */
export function play(board: string, point: number, colour: GoColour, history: ReadonlySet<string> = new Set()): GoPlayResult {
  if (board[point] !== ".") return { ok: false, refusal: "occupied" };
  const own = stoneOf(colour), foe = stoneOf(otherColour(colour));
  let next = setAt(board, point, own);
  const captured: number[] = [];
  for (const n of neighbours(point)) {
    if (next[n] !== foe) continue;
    const chain = chainAt(next, n);
    if (chain.liberties.length) continue;
    for (const s of chain.stones) { next = setAt(next, s, "."); captured.push(s); }
  }
  if (!chainAt(next, point).liberties.length) return { ok: false, refusal: "suicide" };
  if (history.has(next)) return { ok: false, refusal: "superko" };
  return { ok: true, board: next, captured: captured.sort((a, b) => a - b) };
}

/** Every empty point the side to move may not play, and why. Occupied points are left out. */
export function refusals(board: string, colour: GoColour, history: ReadonlySet<string>): Map<number, GoRefusal> {
  const out = new Map<number, GoRefusal>();
  for (let p = 0; p < GO_POINTS; p += 1) {
    if (board[p] !== ".") continue;
    const result = play(board, p, colour, history);
    if (!result.ok) out.set(p, result.refusal);
  }
  return out;
}

/** Why a point is refused, or null if the stone may go there. */
export function refusalAt(board: string, point: number, colour: GoColour, history: ReadonlySet<string>): GoRefusal | null {
  const result = play(board, point, colour, history);
  return result.ok ? null : result.refusal;
}

export type GoPosition = {
  /** Moves played so far. */
  readonly ply: number;
  readonly board: string;
  /** The point of the last stone, or "pass", or null at the start. */
  readonly last: GoMove | null;
  /** Points cleared by the last move. */
  readonly removed: readonly number[];
  /** Stones each side has captured so far. */
  readonly captures: { readonly black: number; readonly white: number };
  /** Every whole-board position so far, the start and this one included. */
  readonly history: ReadonlySet<string>;
  /** Passes in a row at the end of the moves so far. */
  readonly passes: number;
};

/** Plays the moves from an empty board and returns the position after `upTo` of them. Throws on an illegal move. */
export function replay(moves: readonly GoMove[], upTo = moves.length): GoPosition {
  let board = EMPTY_BOARD;
  const history = new Set<string>([board]);
  const captures = { black: 0, white: 0 };
  let last: GoMove | null = null, removed: readonly number[] = [], passes = 0;
  for (let i = 0; i < upTo; i += 1) {
    const move = moves[i]!;
    const colour = moverOf(i + 1);
    if (move === "pass") { last = "pass"; removed = []; passes += 1; continue; }
    const result = play(board, move, colour, history);
    if (!result.ok) throw new Error(`Move ${i + 1} at ${pointName(move)} refused: ${result.refusal}`);
    board = result.board;
    history.add(board);
    captures[colour] += result.captured.length;
    last = move; removed = result.captured; passes = 0;
  }
  return { ply: upTo, board, last, removed, captures: { ...captures }, history, passes };
}

export type GoOwner = GoColour | "nobody";

export type GoCount = {
  /** For each empty point: who it counts for. Stones always count for their owner. */
  readonly owner: ReadonlyMap<number, GoOwner>;
  readonly black: { readonly stones: number; readonly territory: number; readonly total: number };
  readonly white: { readonly stones: number; readonly territory: number; readonly komi: number; readonly total: number };
  /** Empty points that count for nobody. */
  readonly neutral: number;
  readonly winner: GoColour;
  /** Winning margin, with komi: 9.5. */
  readonly margin: number;
};

/**
 * Area count of the board as it stands, nothing removed: every stone counts for its owner, and an empty region counts for
 * a side only if every stone bordering it is that side's. A region touching both colours, or none, counts for nobody.
 */
export function count(board: string, komi = GO_KOMI): GoCount {
  const owner = new Map<number, GoOwner>();
  for (let p = 0; p < GO_POINTS; p += 1) {
    if (board[p] !== "." || owner.has(p)) continue;
    const region: number[] = [];
    const borders = new Set<string>();
    const stack = [p];
    const seen = new Set<number>([p]);
    while (stack.length) {
      const q = stack.pop()!;
      region.push(q);
      for (const n of neighbours(q)) {
        const c = board[n]!;
        if (c === ".") { if (!seen.has(n)) { seen.add(n); stack.push(n); } } else borders.add(c);
      }
    }
    const who: GoOwner = borders.size === 1 ? colourOf([...borders][0] as GoStone) : "nobody";
    for (const q of region) owner.set(q, who);
  }
  const stones = (s: GoStone) => [...board].filter((c) => c === s).length;
  const territory = (c: GoColour) => [...owner.values()].filter((o) => o === c).length;
  const black = { stones: stones("B"), territory: territory("black"), total: 0 };
  black.total = black.stones + black.territory;
  const white = { stones: stones("W"), territory: territory("white"), komi, total: 0 };
  white.total = white.stones + white.territory + komi;
  const winner: GoColour = black.total > white.total ? "black" : "white";
  return { owner, black, white, neutral: [...owner.values()].filter((o) => o === "nobody").length, winner, margin: Math.abs(black.total - white.total) };
}

/** "9.5": margins and komi print without a trailing ".0". */
export const pointsText = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** SGF for a finished game: the record a person copies. */
export function toSgf(moves: readonly GoMove[], meta: { readonly black: string; readonly white: string; readonly date: string; readonly result?: string }): string {
  const sgfPoint = (p: number) => `${"abcdefghi"[p % GO_SIZE]}${"abcdefghi"[Math.floor(p / GO_SIZE)]}`;
  const esc = (s: string) => s.replace(/[\]\\]/gu, (c) => `\\${c}`);
  const head = `(;GM[1]FF[4]SZ[9]KM[${GO_KOMI}]RU[Area, no dead stone removal, positional superko]PB[${esc(meta.black)}]PW[${esc(meta.white)}]DT[${meta.date}]${meta.result ? `RE[${meta.result}]` : ""}`;
  return `${head}${moves.map((m, i) => `;${moverOf(i + 1) === "black" ? "B" : "W"}[${m === "pass" ? "" : sgfPoint(m)}]`).join("")})`;
}
