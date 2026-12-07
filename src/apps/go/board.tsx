"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { SIDE_LABELS } from "./copy";
import { GO_COLUMNS, GO_POINTS, GO_SIZE, STAR_POINTS, colourOf, pointName, type GoColour, type GoOwner, type GoRefusal } from "./rules";
import { GoStone } from "./stones";

/*
 * The playable 9x9 board. pachisi has only a read-only Go board (src/game/board.tsx, which draws third-party stone art and
 * takes no input), so this one is built here. It is controlled: the host passes every mark and receives every press.
 * Lines and star points are one SVG under a 9 by 9 grid of points; stones and marks sit in the points, so both layers
 * scale with the board and stay aligned at any width.
 */

const REFUSAL_SPOKEN: Readonly<Record<GoRefusal, string>> = {
  occupied: "occupied",
  suicide: "not allowed, no liberties",
  superko: "not allowed, repeats a position",
};

export type GoChosen = {
  readonly point: number;
  /** The colour of the stone about to be placed. */
  readonly colour: GoColour;
  /** Set when the point cannot take it. */
  readonly refusal?: GoRefusal | null;
};

export type GoBoardProps = {
  /** 81 characters, row 1 (the top) first: "." empty, "B", "W". */
  readonly board: string;
  /** The point of the last stone placed: a ring on the stone. */
  readonly last?: number | null;
  /** Points the last move cleared: a faint dashed ring where the stones were. */
  readonly removed?: readonly number[];
  /** A point the person has chosen and not yet placed. */
  readonly chosen?: GoChosen | null;
  /** Empty points the side to move may not play, and why: a small cross on each. Only on the person's turn. */
  readonly refused?: Readonly<Record<number, GoRefusal>>;
  /** Points the model named in its words (replays only): dashed square. */
  readonly named?: readonly number[];
  /** Who each empty point counts for (index = point; null on stones): small squares, a cross for nobody. */
  readonly area?: readonly (GoOwner | null)[] | null;
  /** The move that placed each stone (index = point): numbers on the stones, as a printed record. */
  readonly numbers?: readonly (number | null)[] | null;
  readonly coordinates?: boolean;
  /** Paused (offline, signed out): faded and not interactive. */
  readonly dim?: boolean;
  /** Points are buttons. Only on the person's turn. */
  readonly interactive?: boolean;
  /** Read each point aloud (default). Off for thumbnails, which are one image. */
  readonly labelPoints?: boolean;
  /** Accessible name of the board: "Go board. You are Black." */
  readonly label: string;
  readonly onPoint?: (point: number) => void;
};

/** The spoken name of one point: "E5, black stone, last move". One wording everywhere. */
export function pointLabel(point: number, cell: string, marks: {
  readonly last?: boolean; readonly chosen?: GoChosen | null; readonly refusal?: GoRefusal | null; readonly named?: boolean;
  readonly owner?: GoOwner | null; readonly number?: number | null; readonly removed?: boolean;
}): string {
  const parts = [pointName(point)];
  if (cell === "B" || cell === "W") parts.push(`${SIDE_LABELS[colourOf(cell)].toLowerCase()} stone`);
  else if (marks.chosen && marks.chosen.point === point && !marks.chosen.refusal) parts.push(`${SIDE_LABELS[marks.chosen.colour].toLowerCase()} stone to place`);
  else parts.push("empty");
  if (marks.number) parts.push(`move ${marks.number}`);
  if (marks.last) parts.push("last move");
  if (marks.removed) parts.push("captured");
  if (marks.refusal) parts.push(REFUSAL_SPOKEN[marks.refusal]);
  if (marks.owner) parts.push(marks.owner === "nobody" ? "counts for nobody" : `counts for ${SIDE_LABELS[marks.owner]}`);
  if (marks.named) parts.push("named by the model");
  return parts.join(", ");
}

/** The grid lines and star points, in board units (a point is one unit). */
function Lines() {
  const lo = 0.5, hi = GO_SIZE - 0.5;
  return (
    <svg className="app-go-board__lines" viewBox={`0 0 ${GO_SIZE} ${GO_SIZE}`} aria-hidden="true" focusable="false" preserveAspectRatio="none">
      <rect className="app-go-board__edge" x={lo} y={lo} width={hi - lo} height={hi - lo} />
      {Array.from({ length: GO_SIZE - 2 }, (_, i) => i + 1.5).map((at) => (
        <g key={at}>
          <line x1={lo} x2={hi} y1={at} y2={at} />
          <line y1={lo} y2={hi} x1={at} x2={at} />
        </g>
      ))}
      {STAR_POINTS.map((p) => <circle key={p} className="app-go-board__star" cx={(p % GO_SIZE) + 0.5} cy={Math.floor(p / GO_SIZE) + 0.5} r={0.09} />)}
    </svg>
  );
}

export function GoBoard({
  board, last = null, removed = [], chosen = null, refused = {}, named = [], area = null, numbers = null, coordinates = true, dim = false,
  interactive = false, labelPoints = true, label, onPoint,
}: GoBoardProps) {
  const [focus, setFocus] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const live = interactive && !dim;
  const namedSet = new Set(named);
  const removedSet = new Set(removed);
  const focused = focus ?? chosen?.point ?? 40;

  const move = (event: KeyboardEvent<HTMLElement>, point: number) => {
    const row = Math.floor(point / GO_SIZE), col = point % GO_SIZE;
    const next = ({ ArrowUp: [row - 1, col], ArrowDown: [row + 1, col], ArrowLeft: [row, col - 1], ArrowRight: [row, col + 1], Home: [row, 0], End: [row, GO_SIZE - 1] } as Record<string, [number, number]>)[event.key];
    if (!next) return;
    event.preventDefault();
    const p = Math.min(GO_SIZE - 1, Math.max(0, next[0])) * GO_SIZE + Math.min(GO_SIZE - 1, Math.max(0, next[1]));
    setFocus(p);
    root.current?.querySelector<HTMLElement>(`[data-point="${p}"]`)?.focus();
  };

  const points = Array.from({ length: GO_POINTS }, (_, point) => {
    const cell = board[point] ?? ".";
    const stone = cell === "B" || cell === "W" ? colourOf(cell) : null;
    const isChosen = chosen?.point === point;
    const refusal = isChosen ? chosen?.refusal ?? null : stone ? null : refused[point] ?? null;
    const owner = !stone && area ? area[point] ?? null : null;
    const number = stone && numbers ? numbers[point] ?? null : null;
    const marks = { last: last === point, chosen, refusal, named: namedSet.has(point), owner, number, removed: removedSet.has(point) && !stone };
    const className = [
      "app-go-pt",
      last === point ? "app-go-pt--last" : "",
      isChosen ? `app-go-pt--chosen${chosen?.refusal ? " app-go-pt--refused" : ""}` : "",
    ].filter(Boolean).join(" ");
    const inner = (
      <>
        {stone ? <GoStone colour={stone} /> : null}
        {!stone && isChosen && !chosen?.refusal ? <GoStone colour={chosen.colour} ghost /> : null}
        {stone && last === point ? <span className={`app-go-last app-go-last--on-${stone}`} aria-hidden="true" /> : null}
        {number ? <span className={`app-go-number app-go-number--on-${stone}`} aria-hidden="true">{number}</span> : null}
        {marks.removed ? <span className="app-go-removed" aria-hidden="true" /> : null}
        {refusal && !(isChosen && refusal === "occupied") ? <span className={`app-go-cross${isChosen ? " app-go-cross--chosen" : ""}`} aria-hidden="true" /> : null}
        {owner && owner !== "nobody" ? <span className={`app-go-area app-go-area--${owner}`} aria-hidden="true" /> : null}
        {owner === "nobody" ? <span className="app-go-cross app-go-cross--nobody" aria-hidden="true" /> : null}
        {marks.named ? <span className="app-go-named-mark" aria-hidden="true" /> : null}
      </>
    );
    if (live) {
      return (
        <button
          key={point}
          type="button"
          className={className}
          data-point={point}
          aria-label={pointLabel(point, cell, marks)}
          aria-pressed={isChosen}
          tabIndex={point === focused ? 0 : -1}
          onFocus={() => setFocus(point)}
          onKeyDown={(event) => move(event, point)}
          onClick={() => onPoint?.(point)}
        >
          {inner}
        </button>
      );
    }
    if (!labelPoints) return <span key={point} className={className} data-point={point}>{inner}</span>;
    return <span key={point} className={className} data-point={point} role="img" aria-label={pointLabel(point, cell, marks)}>{inner}</span>;
  });

  return (
    <div className={`app-go-board${coordinates ? " app-go-board--coords" : ""}${dim ? " app-go-board--dim" : ""}${live ? " app-go-board--live" : ""}`}>
      <div ref={root} className="app-go-board__grid" role={labelPoints ? "group" : "img"} aria-label={label} aria-disabled={interactive && dim ? true : undefined}>
        <Lines />
        {points}
      </div>
      {coordinates ? (
        <>
          <span className="app-go-board__rows" aria-hidden="true">{Array.from({ length: GO_SIZE }, (_, i) => <span key={i}>{GO_SIZE - i}</span>)}</span>
          <span className="app-go-board__cols" aria-hidden="true">{[...GO_COLUMNS].map((c) => <span key={c}>{c}</span>)}</span>
        </>
      ) : null}
    </div>
  );
}
