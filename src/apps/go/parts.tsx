"use client";

import { Fragment } from "react";
import { CapturedTray, type NameBarProps } from "../kit/play";
import { NamedToken, NotationCell, NotationList, ReplayStepHeader } from "../kit/replay";
import { capturedSpoken, moveSpoken, moveText, SIDE_LABELS } from "./copy";
import { count as countBoard, GO_POINTS, GO_SIZE, moverOf, otherColour, pointName, pointsText, type GoColour, type GoCount, type GoMove, type GoOwner } from "./rules";
import { GoStone } from "./stones";

/* Go parts built on the kit: the move list, the name bar slot, the count, the replay step header and the model's words
   with the points it names. */

export type GoMoveListProps = {
  /** Every move played so far: points or "pass". */
  readonly moves: readonly GoMove[];
  /** The move on the board now (1-based); 0 for the start. Default: the last one. */
  readonly current?: number;
  /** The model is to move: the next cell is open and pulses. */
  readonly pending?: boolean;
  /** The person is to move: the next cell is underlined. */
  readonly next?: boolean;
  /** Replays: true where the model spoke on that move. Never passed during play. */
  readonly words?: readonly boolean[];
  /** Makes each played cell a control that goes to that position. */
  readonly onSelect?: (ply: number) => void;
  /** Show only this many rows, ending at the current one. Default: every row. */
  readonly window?: number;
  readonly maxRows?: number;
  readonly label?: string;
};

/** The move list: rows of Black's move and White's move, numbered by Black's move, each with its stone. */
export function GoMoveList({ moves, current = moves.length, pending = false, next = false, words = [], onSelect, window, maxRows, label = "Moves" }: GoMoveListProps) {
  const played = moves.length;
  const open = pending || next ? played + 1 : 0;
  const lastRow = Math.ceil(Math.max(played, open) / 2);
  const focusRow = current < played ? Math.max(1, Math.ceil(Math.max(current, 1) / 2)) : lastRow;
  const endRow = window ? Math.min(lastRow, Math.max(window, focusRow + (current < played ? 1 : 0))) : lastRow;
  const firstRow = window ? Math.max(1, endRow - window + 1) : 1;
  const rows: number[] = [];
  for (let n = firstRow; n <= endRow; n += 1) rows.push(n);
  const cell = (ply: number) => {
    const colour = moverOf(ply);
    if (ply <= played) {
      const move = moves[ply - 1]!;
      const hasWords = words[ply - 1] ?? false;
      const spoken = moveSpoken(ply, move, hasWords);
      const body = <><GoStone colour={colour} size="small" /><span>{moveText(move)}</span></>;
      return <NotationCell key={ply} current={ply === current} hasWords={hasWords} label={spoken} onSelect={onSelect ? () => onSelect(ply) : undefined}><span className="app-go-cell">{body}</span></NotationCell>;
    }
    if (ply === open) return <NotationCell key={ply} pending={pending} next={next} label={`Move ${ply}, ${SIDE_LABELS[colour]}, not played yet`}>{pending ? "…" : ""}</NotationCell>;
    return <span key={ply} className="app-notation__cell" />;
  };
  return (
    <div className="app-go-moves">
    <NotationList
      items={rows}
      getKey={(row) => String(row)}
      columns="3em minmax(4ch, 1fr) minmax(4ch, 1fr)"
      label={label}
      emptyLine="No moves yet."
      maxRows={maxRows}
      renderRow={(row) => (
        <>
          <NotationCell kind="number">{String(row * 2 - 1)}</NotationCell>
          {cell(row * 2 - 1)}
          {cell(row * 2)}
        </>
      )}
    />
    </div>
  );
}

/** Stones captured by one side, for a name bar: one stone of the captured colour and the count. */
export function CapturesRow({ count, colour }: { readonly count: number; readonly colour: GoColour }) {
  return (
    <span className="app-go-captures">
      <CapturedTray items={[<GoStone key="s" colour={colour} size="small" />]} colour={colour === "white" ? "light" : "dark"} label={capturedSpoken(count, colour)} figure={String(count)} />
    </span>
  );
}

/** One side's name bar for a Go game: colour, captures and a mark when that side just passed, on the name line so the bar
    stays one line where it fits and wraps where it does not. Komi is on the start screen, the rules and the count. */
export function goNameBar({ name, colour, toMove, captures, passed = false }: { readonly name: string; readonly colour: GoColour; readonly toMove: boolean; readonly captures: number; readonly passed?: boolean }): NameBarProps {
  return {
    name,
    toMove,
    fact: (
      <span className="app-go-bar">
        <span>{SIDE_LABELS[colour]}</span>
        <CapturesRow count={captures} colour={otherColour(colour)} />
        {passed ? <span className="app-go-chip app-go-chip--pass">Passed</span> : null}
      </span>
    ),
  };
}

/** Who each empty point counts for, as the board's area prop: null on stones. */
export function areaOf(board: string): (GoOwner | null)[] {
  const { owner } = countBoard(board);
  return Array.from({ length: GO_POINTS }, (_, p) => owner.get(p) ?? null);
}

/** The move that placed each stone still on the board after `upTo` moves, as the board's numbers prop. */
export function moveNumbers(board: string, moves: readonly GoMove[], upTo = moves.length): (number | null)[] {
  const out: (number | null)[] = Array.from({ length: GO_POINTS }, () => null);
  for (let i = 0; i < upTo; i += 1) { const m = moves[i]; if (typeof m === "number") out[m] = i + 1; }
  return out.map((n, p) => (board[p] === "." ? null : n));
}

/** The count of a finished board: stones, territory, komi and score for each side, and the points that count for nobody. */
export function GoCountTable({ count }: { readonly count: GoCount }) {
  const rows: readonly [string, string, string][] = [
    ["Stones", String(count.black.stones), String(count.white.stones)],
    ["Territory", String(count.black.territory), String(count.white.territory)],
    ["Komi", "", pointsText(count.white.komi)],
  ];
  return (
    <div className="app-go-count-wrap">
    <table className="app-go-count" aria-label="Count">
      <thead>
        <tr>
          <td />
          <th scope="col"><span className="app-go-count__side"><GoStone colour="black" size="small" />Black</span></th>
          <th scope="col"><span className="app-go-count__side"><GoStone colour="white" size="small" />White</span></th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, black, white]) => <tr key={label}><th scope="row">{label}</th><td>{black}</td><td>{white}</td></tr>)}
        <tr className="app-go-count__total"><th scope="row">Score</th><td>{pointsText(count.black.total)}</td><td>{pointsText(count.white.total)}</td></tr>
        <tr className="app-go-count__nobody"><th scope="row"><span className="app-go-count__side"><span className="app-go-key-cross" aria-hidden="true" />Nobody</span></th><td colSpan={2}>{count.neutral}</td></tr>
      </tbody>
    </table>
    </div>
  );
}

/** Both totals and the points for nobody on one line, for the last replay step: the count in scaled text. */
export function GoTotals({ count }: { readonly count: GoCount }) {
  const spoken = `Black ${pointsText(count.black.total)}, White ${pointsText(count.white.total)}, nobody ${count.neutral}`;
  return (
    <p className="app-go-totals">
      <span className="app-sr">{spoken}</span>
      <span className="app-go-totals__side" aria-hidden="true"><GoStone colour="black" size="small" /><span className="app-mono">{pointsText(count.black.total)}</span></span>
      <span className="app-go-totals__side" aria-hidden="true"><GoStone colour="white" size="small" /><span className="app-mono">{pointsText(count.white.total)}</span></span>
      <span className="app-go-totals__side" aria-hidden="true"><span className="app-go-key-cross" /><span className="app-mono">{count.neutral}</span></span>
    </p>
  );
}

/** The replay step: visible "12 A4" and the mover, read aloud in the one spoken form. */
export function GoStepHeader({ ply, move, who, count, hasWords }: { readonly ply: number; readonly move: GoMove | null; readonly who: string; readonly count: number; readonly hasWords: boolean }) {
  return (
    <div className="app-go-step">
      <span className="app-sr">{moveSpoken(ply, move, hasWords)}</span>
      <div aria-hidden="true">
        <ReplayStepHeader label={ply === 0 || move === null ? "Start" : `${ply} ${moveText(move)}`} who={who} position={`${ply} of ${count}`} />
      </div>
    </div>
  );
}

/*
 * Points inside a model's words. Two forms are read, each proven against the sample game in tests/apps-go.test.tsx:
 * - a point number after "at", "point" or "position", or alone in brackets ("(0)"): the platform's own numbers, and every
 *   one in the sample is the move played;
 * - the platform's label "row 5, column 7", counted from ROW_COLUMN_BASE (0) at the top left: every sample move whose words
 *   give both a point number and a row and column agrees with base 0.
 * Not read, because the sample contradicts every reading of them: letter coordinates ("E6" for 45, "G7" for 60) and pairs
 * such as "(3,4)". A "Move 64" is a move number, never a point. Unread text gets no mark and no arrow, so the replay never
 * shows a mismatch the model did not make.
 */
export const ROW_COLUMN_BASE = 0;
const POINT_TOKEN = /(row [0-8], column [0-8])|((?<=(?:\bat|\bpoint|\bposition) )\d{1,2}(?![\d.,]?\d)(?![A-Za-z]))|((?<=\()\d{1,2}(?=\)))/gu;

/** "row 5, column 7" to the point, read from ROW_COLUMN_BASE; null when it falls off the board. */
export function rowColumnPoint(text: string): number | null {
  const [r, c] = (text.match(/\d/gu) ?? []).map(Number);
  if (r === undefined || c === undefined) return null;
  const row = r - ROW_COLUMN_BASE, col = c - ROW_COLUMN_BASE;
  return row >= 0 && row < GO_SIZE && col >= 0 && col < GO_SIZE ? row * GO_SIZE + col : null;
}

export type WordPart = { readonly text: string; readonly point: number | null };

/** Splits a model's words into plain text and the points it names. */
export function splitWords(words: string): WordPart[] {
  const out: WordPart[] = [];
  let at = 0;
  for (const match of words.matchAll(POINT_TOKEN)) {
    const text = match[0];
    let point: number | null = null;
    if (match[1]) point = rowColumnPoint(text);
    else { const n = Number(text); point = n < GO_POINTS ? n : null; }
    if (point === null) continue;
    if (match.index > at) out.push({ text: words.slice(at, match.index), point: null });
    out.push({ text, point });
    at = match.index + text.length;
  }
  if (at < words.length) out.push({ text: words.slice(at), point: null });
  return out;
}

/** Every point the model named, in order, once each, with the words it used. */
export function namedPoints(words: string | null | undefined): { readonly text: string; readonly point: number }[] {
  if (!words) return [];
  const seen = new Set<string>();
  const out: { text: string; point: number }[] = [];
  for (const part of splitWords(words)) {
    if (part.point === null || seen.has(part.text)) continue;
    seen.add(part.text);
    out.push({ text: part.text, point: part.point });
  }
  return out;
}

/** The model's words with the points it named underlined. Goes inside ReasoningPanel words. */
export function GoWords({ words }: { readonly words: string }) {
  return <>{splitWords(words).map((part, index) => (part.point !== null ? <NamedToken key={index}>{part.text}</NamedToken> : <Fragment key={index}>{part.text}</Fragment>))}</>;
}

/**
 * The points named, each as written and as the board's coordinate: "45 → A4", "row 5, column 7 → H4". `except` leaves out
 * the move just played, which the step header already names, so the line shows only points other than the move.
 */
export function GoNamedLine({ words, except = null }: { readonly words: string | null | undefined; readonly except?: number | null }) {
  const named = namedPoints(words).filter(({ point }) => point !== except);
  if (!named.length) return null;
  return (
    <ul className="app-go-named" aria-label="Points named">
      {named.map(({ text, point }) => {
        const name = pointName(point);
        const same = text === name;
        return (
          <li key={text} className="app-go-named__item">
            <span className="app-sr">{same ? name : `${text} is ${name}`}</span>
            <span aria-hidden="true">{same ? name : <>{text}<span className="app-go-named__arrow">{"→"}</span>{name}</>}</span>
          </li>
        );
      })}
    </ul>
  );
}
