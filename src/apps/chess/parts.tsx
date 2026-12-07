"use client";

import { Fragment, useId, type ChangeEvent } from "react";
import { AppSheet } from "../kit/overlays";
import { CapturedTray, type NameBarProps } from "../kit/play";
import { NamedToken, NotationCell, NotationList, ReplayStepHeader } from "../kit/replay";
import { AppButton } from "../kit/shell";
import { ChessPiece, pieceFromLetter, piecesInWords, sortPieces, type ChessColour } from "./pieces";
import { moveLabel, moveNumber, moveSpoken, plySide, SIDE_LABELS, type ChessSide } from "./copy";

/* Chess parts built on the kit: the score, the captured row, the promotion chooser, the replay step
   header and the model's words with the squares it names. */

export type ChessMoveListProps = {
  /** Every half-move played so far, in standard notation. */
  readonly sans: readonly string[];
  /** The half-move on the board now (1-based); 0 for the start. Default: the last one. */
  readonly current?: number;
  /** The model is to move: the next cell is open and pulses. */
  readonly pending?: boolean;
  /** The person is to move: the next cell is underlined. */
  readonly next?: boolean;
  /** Replays: true where the model spoke on that half-move. Never passed during play. */
  readonly words?: readonly boolean[];
  /** Makes each played cell a control that goes to that position. */
  readonly onSelect?: (ply: number) => void;
  /** Show only this many rows, ending at the current one. Default: every row. */
  readonly window?: number;
  /** Scroll after this many rows. */
  readonly maxRows?: number;
  readonly label?: string;
};

type Row = { readonly number: number };

/** The number column: room for the longest move number and its full stop plus the padding, so "10." never wraps. */
const moveColumns = (rows: number) => `calc(${String(Math.max(1, rows)).length + 1.5}ch + 0.75rem + 0.4em) minmax(0, 1fr) minmax(0, 1fr)`;

/** The moves: numbered rows of White and Black moves in the scoresheet grid. */
export function ChessMoveList({ sans, current = sans.length, pending = false, next = false, words = [], onSelect, window, maxRows, label = "Moves" }: ChessMoveListProps) {
  const played = sans.length;
  const open = pending || next ? played + 1 : 0;
  const lastRow = Math.ceil(Math.max(played, open) / 2);
  const focusRow = current < played ? Math.max(1, Math.ceil(Math.max(current, 1) / 2)) : lastRow;
  const endRow = window ? Math.min(lastRow, Math.max(window, focusRow + (current < played ? 1 : 0))) : lastRow;
  const firstRow = window ? Math.max(1, endRow - window + 1) : 1;
  const rows: Row[] = [];
  for (let n = firstRow; n <= endRow; n += 1) rows.push({ number: n });
  const cell = (ply: number) => {
    if (ply <= played) {
      const san = sans[ply - 1] ?? "";
      const hasWords = words[ply - 1] ?? false;
      const spoken = moveSpoken(ply, san, hasWords);
      if (onSelect) {
        return (
          <NotationCell key={ply} current={ply === current} hasWords={hasWords} label={spoken} onSelect={() => onSelect(ply)}>
            {san}
          </NotationCell>
        );
      }
      return <NotationCell key={ply} current={ply === current} hasWords={hasWords} label={spoken}>{san}</NotationCell>;
    }
    if (ply === open) {
      const spoken = `Move ${moveNumber(ply)}, ${SIDE_LABELS[plySide(ply)]}, not played yet`;
      return <NotationCell key={ply} pending={pending} next={next} label={spoken}>{pending ? "\u2026" : ""}</NotationCell>;
    }
    return <span key={ply} className="app-notation__cell" />;
  };
  return (
    <div className="app-chess-moves">
      <NotationList
        items={rows}
      getKey={(row) => String(row.number)}
        columns={moveColumns(lastRow)}
        label={label}
        emptyLine="No moves yet."
        maxRows={maxRows}
        renderRow={(row) => (
          <>
            <NotationCell kind="number">{`${row.number}.`}</NotationCell>
            {cell(row.number * 2 - 1)}
            {cell(row.number * 2)}
          </>
        )}
      />
    </div>
  );
}

/** Captured pieces for a name bar: on the theme's captured ground, with the material lead after them. */
export function CapturedRow({ letters, lead = 0 }: { readonly letters: readonly string[]; readonly lead?: number }) {
  if (!letters.length && lead <= 0) return null;
  const sorted = sortPieces(letters);
  const colour: ChessColour = sorted[0] && sorted[0] === sorted[0].toUpperCase() ? "white" : "black";
  const items = sorted.map((letter, index) => {
    const piece = pieceFromLetter(letter);
    return piece ? <ChessPiece key={index} kind={piece.kind} colour={piece.colour} size="small" /> : null;
  });
  const spoken = `Captured ${piecesInWords(sorted)}${lead > 0 ? `, ahead by ${lead}` : ""}`;
  return <CapturedTray items={items} colour={colour === "white" ? "light" : "dark"} size={sorted.length > 6 ? "sm" : "md"} label={spoken} figure={lead > 0 ? `+${lead}` : undefined} />;
}

/** One side's name bar contents for a chess game. */
export function chessNameBar({ name, side, toMove, captured, lead }: { readonly name: string; readonly side: ChessSide; readonly toMove: boolean; readonly captured: readonly string[]; readonly lead: number }): NameBarProps {
  return { name, toMove, fact: SIDE_LABELS[side], detail: captured.length || lead > 0 ? <CapturedRow letters={captured} lead={lead} /> : undefined };
}

export type PromotionChoice = "q" | "r" | "b" | "n";
const PROMOTION_LABELS: Readonly<Record<PromotionChoice, string>> = { q: "Queen", r: "Rook", b: "Bishop", n: "Knight" };
const PUT_BACK_LABEL = "Put the pawn back";

export type PromotionSheetProps = {
  readonly colour: ChessColour;
  /** The choice that has the focus border: the queen to begin with. */
  readonly focus?: PromotionChoice;
  readonly onChoose: (choice: PromotionChoice) => void;
  readonly onCancel: () => void;
  readonly inline?: boolean;
};

/**
 * "Promote to": four choices, one tap chooses and plays. The queen has the focus border to begin with.
 * Plain buttons: one press plays. On the wall (inline) "Put the pawn back" is the one way out; in the app the
 * sheet's own close control carries that label instead, so it appears once either way.
 */
export function PromotionSheet({ colour, focus = "q", onChoose, onCancel, inline = false }: PromotionSheetProps) {
  return (
    <AppSheet open inline={inline} title="Promote to" onClose={onCancel} closeLabel={PUT_BACK_LABEL}>
      <div className="app-chess-promotion">
        <div className="app-chess-promotion__grid">
          {(["q", "r", "b", "n"] as const).map((choice) => (
            <button key={choice} type="button" className={`app-chess-promotion__choice${choice === focus ? " app-chess-promotion__choice--on" : ""}`} onClick={() => onChoose(choice)}>
              <span className="app-chess-promotion__tile"><ChessPiece kind={choice} colour={colour} size="large" /></span>
              <span>{PROMOTION_LABELS[choice]}</span>
            </button>
          ))}
        </div>
      </div>
      {inline ? <AppButton variant="link" onPress={() => onCancel()}>{PUT_BACK_LABEL}</AppButton> : null}
    </AppSheet>
  );
}

/** The replay step: visible "53. Ke6" and the mover, read aloud in the one spoken form. */
export function ChessStepHeader({ ply, san, who = "", count, hasWords }: { readonly ply: number; readonly san: string; readonly who?: string; readonly count: number; readonly hasWords: boolean }) {
  return (
    <div className="app-chess-step">
      <span className="app-sr">{moveSpoken(ply, san, hasWords)}</span>
      <div aria-hidden="true">
        <ReplayStepHeader label={ply === 0 ? "Start" : moveLabel(ply, san)} who={who} position={`${ply} of ${count}`} />
      </div>
    </div>
  );
}

/* A move token inside a model's words: "Nf3", "Qxd5+", "c5xd4", "b8=Q", "e7e5". */
const TOKEN = /(?<![A-Za-z0-9])((?:[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?))(?![A-Za-z0-9])/u;

/** Splits a model's words into plain text and move tokens. */
export function splitWords(words: string): { readonly text: string; readonly token: boolean }[] {
  return words.split(TOKEN).map((text, index) => ({ text, token: index % 2 === 1 })).filter((part) => part.text);
}

/** Every square the model named in its words, in order, once each. */
export function namedSquares(words: string | null | undefined): string[] {
  if (!words) return [];
  const squares = splitWords(words).filter((part) => part.token).flatMap((part) => part.text.match(/[a-h][1-8]/gu) ?? []);
  return [...new Set(squares)];
}

/** The model's words with the moves and squares it named underlined. Goes inside ReasoningPanel words. */
export function ChessWords({ words }: { readonly words: string }) {
  return <>{splitWords(words).map((part, index) => (part.token ? <NamedToken key={index}>{part.text}</NamedToken> : <Fragment key={index}>{part.text}</Fragment>))}</>;
}

/** An optional text field with its label (bio, location on the setup page). The kit has no plain text field. */
export function ChessOptionalField({ label, optionalLabel, value, onChange }: { readonly label: string; readonly optionalLabel: string; readonly value: string; readonly onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div className="app-form">
      <label className="app-label" htmlFor={id}>{label}<span className="app-chess-optional"> {optionalLabel}</span></label>
      <input id={id} className="app-input" type="text" value={value} autoCapitalize="none" spellCheck={false} onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)} />
    </div>
  );
}
