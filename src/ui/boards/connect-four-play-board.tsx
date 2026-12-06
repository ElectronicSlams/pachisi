"use client";
import { useRef, useState, type KeyboardEvent } from "react";

export type ConnectFourDisc = "R" | "Y";

export type ConnectFourPlayPosition = {
  /** 42 tokens, row-major with the top row first: "R", "Y" or "." for empty. */
  readonly cells: readonly string[];
  /** Index of the newest disc. */
  readonly last?: number | null;
  /** Winning line indices, outlined on a finished game. */
  readonly line?: readonly number[];
};

export type ConnectFourPlayBoardProps = {
  readonly position: ConnectFourPlayPosition;
  /** Columns the host says are legal (0 to 6), with their tokens. Nothing else is pressable. */
  readonly legalColumns: readonly { readonly column: number; readonly token: string }[];
  /** Reports exactly one chosen token. */
  readonly onMove: (token: string) => void;
  /** The person's colour: red discs are solid, yellow discs carry a ring. */
  readonly side: ConnectFourDisc;
  /** Holds the board while a move is confirmed or the model plays. */
  readonly disabled?: boolean;
  readonly label?: string;
};

const ROWS = 6;
const COLS = 7;

/**
 * Connect Four board for play: one button per column, a ghost disc above the focused
 * column, and the host's legal columns as the only targets. Left and Right move, Enter or
 * Space drops, keys 1 to 7 drop straight into that column. A full column is disabled and
 * says so.
 *
 * Hidden information: none in this game; the board draws only the position passed.
 */
export function ConnectFourPlayBoard({ position, legalColumns, onMove, side, disabled = false, label }: ConnectFourPlayBoardProps) {
  const [focus, setFocus] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const colour = side === "R" ? "red" : "yellow";
  const tokenFor = (column: number) => legalColumns.find((c) => c.column === column)?.token;
  const valid = position.cells.length === ROWS * COLS;
  if (!valid) return <div className="ui-c4-play-board ui-c4-play-board--invalid" role="note">Unsupported board state</div>;
  const enabled = Array.from({ length: COLS }, (_, c) => c).filter((c) => !disabled && tokenFor(c) !== undefined);
  const current = focus !== null && enabled.includes(focus) ? focus : (enabled[0] ?? 0);
  const drop = (column: number) => {
    const token = tokenFor(column);
    if (disabled || token === undefined) return;
    onMove(token);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, column: number) => {
    const at = enabled.indexOf(column);
    let next: number | undefined;
    if (event.key === "ArrowRight") next = enabled[Math.min(enabled.length - 1, at + 1)];
    else if (event.key === "ArrowLeft") next = enabled[Math.max(0, at - 1)];
    else if (event.key === "Home") next = enabled[0];
    else if (event.key === "End") next = enabled[enabled.length - 1];
    else if (/^[1-7]$/.test(event.key)) { event.preventDefault(); drop(Number(event.key) - 1); return; }
    if (next === undefined) return;
    event.preventDefault();
    setFocus(next);
    root.current?.querySelector<HTMLButtonElement>(`[data-column="${next}"]`)?.focus();
  };
  const line = new Set(position.line ?? []);
  return (
    <div className="ui-c4-play-board" data-side={colour}>
      <div className="ui-c4-play-board__grid" role="group" aria-label={label ?? `Your game. Your move as ${side === "R" ? "Red" : "Yellow"}.`} ref={root} onMouseLeave={() => setHover(null)}>
        {Array.from({ length: COLS }, (_, c) => {
          let filled = 0;
          const discs = Array.from({ length: ROWS }, (_, r) => {
            const index = r * COLS + c;
            const t = position.cells[index];
            if (t === "R" || t === "Y") filled++;
            const cls = ["ui-c4-play-board__disc", t === "R" ? "ui-c4-play-board__disc--red" : t === "Y" ? "ui-c4-play-board__disc--yellow" : "", line.has(index) ? "ui-c4-play-board__disc--win" : "", position.last === index ? "ui-c4-play-board__disc--last" : ""].filter(Boolean).join(" ");
            return <span key={r} className={cls} />;
          });
          const full = filled === ROWS;
          const canDrop = enabled.includes(c);
          const name = `Column ${c + 1}, ${full ? "full" : filled === 0 ? "empty" : `${filled} of 6 filled`}${canDrop ? `. Drop a ${colour} disc here` : ""}`;
          const on = canDrop && (hover === c || focus === c);
          return (
            <button
              key={c}
              type="button"
              className="ui-c4-play-board__col"
              data-column={c}
              data-on={on ? "" : undefined}
              aria-label={name}
              disabled={!canDrop}
              tabIndex={c === current ? 0 : -1}
              onFocus={() => setFocus(c)}
              onBlur={() => setFocus(null)}
              onMouseEnter={() => setHover(c)}
              onKeyDown={(event) => onKeyDown(event, c)}
              onClick={() => drop(c)}
            >
              {discs}
            </button>
          );
        })}
      </div>
      <div className="ui-c4-play-board__nums" aria-hidden="true">{Array.from({ length: COLS }, (_, c) => <span key={c}>{c + 1}</span>)}</div>
    </div>
  );
}
