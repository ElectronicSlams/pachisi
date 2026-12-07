"use client";
/* The Rock Paper Scissors game surface: the duel (two slots that open together), the picker,
   the round record on the kit's notation rows, the tendency table, the length picker and the
   share tape. Presentational only. */
import type { ChangeEvent, CSSProperties, ReactNode } from "react";
import { NotationCell, NotationList } from "../kit/replay";
import { RpsGlyph, RpsSealedGlyph } from "./glyphs";
import {
  RPS_PICKS, RPS_PICK_WORDS, RPS_SERIES_LENGTHS, pointsSpoken, pointsText, roundWinner, scoreText, spokenRound, tally,
  type RpsCounts, type RpsPick, type RpsRound, type RpsTendencies,
} from "./rules";

/* ---------- The duel ---------- */

/** The person's slot before the reveal. Their own pick is theirs to see. */
export type RpsOwnSlot =
  | { readonly state: "open" }
  | { readonly state: "sending"; readonly pick: RpsPick }
  | { readonly state: "sealed"; readonly pick: RpsPick };

/**
 * Before the reveal the model's slot can only be open or sealed: the type has no place for its
 * pick, so nothing here can draw it early. After the reveal both picks arrive together.
 */
export type RpsDuelProps = {
  readonly modelName: string;
  /** "Round 4 of 9": spoken with the duel. */
  readonly roundLabel: string;
} & (
  | { readonly phase: "open"; readonly model: "open" | "sealed"; readonly you: RpsOwnSlot }
  | { readonly phase: "revealed"; readonly round: Pick<RpsRound, "you" | "model"> }
);

export function describeDuel(props: RpsDuelProps): string {
  if (props.phase === "revealed") return `${props.roundLabel}. You picked ${props.round.you}. ${props.modelName} picked ${props.round.model}.`;
  const model = props.model === "sealed" ? `${props.modelName} has picked` : `${props.modelName} has not picked`;
  const you = props.you.state === "open" ? "You have not picked" : props.you.state === "sending" ? `Your ${props.you.pick} is being sent` : `Your ${props.you.pick} is sealed`;
  return `${props.roundLabel}. ${model}. ${you}.`;
}

/**
 * Two slots across one rule: the model's above, the person's below, as their name bars sit.
 * The reveal is one element changing state, so both picks appear in the same frame.
 */
export function RpsDuel(props: RpsDuelProps) {
  const label = describeDuel(props);
  if (props.phase === "revealed") {
    const winner = roundWinner(props.round);
    return (
      <div className="app-rps-duel app-rps-duel--revealed app-reveal" role="img" aria-label={label} data-winner={winner}>
        <span className="app-rps-duel__slot" data-side="model" data-state="revealed" data-won={winner === "model" ? "true" : undefined}>
          <RpsGlyph pick={props.round.model} variant={winner === "model" ? "solid" : "outline"} className={winner === "you" ? "app-rps-glyph--lost" : ""} />
        </span>
        <span className="app-rps-duel__rule" />
        <span className="app-rps-duel__slot" data-side="you" data-state="revealed" data-won={winner === "you" ? "true" : undefined}>
          <RpsGlyph pick={props.round.you} variant={winner === "you" ? "solid" : "outline"} className={winner === "model" ? "app-rps-glyph--lost" : ""} />
        </span>
      </div>
    );
  }
  const you = props.you;
  return (
    <div className="app-rps-duel" role="img" aria-label={label}>
      <span className="app-rps-duel__slot" data-side="model" data-state={props.model}>
        {props.model === "sealed" ? <RpsSealedGlyph /> : null}
      </span>
      <span className="app-rps-duel__rule" />
      <span className="app-rps-duel__slot" data-side="you" data-state={you.state}>
        {you.state === "open" ? null : (
          <>
            <RpsGlyph pick={you.pick} />
            <RpsSealedGlyph className={`app-rps-duel__seal${you.state === "sending" ? " app-pending" : ""}`} />
          </>
        )}
      </span>
    </div>
  );
}

/* ---------- Two picks side by side ---------- */

export type RpsPairSide = {
  readonly name: string;
  /** null: no pick shown yet (before the first round of a replay). */
  readonly pick: RpsPick | null;
  /** Points after this round, in half points. */
  readonly points?: number;
};

type PairSides = { readonly first: RpsPairSide; readonly second: RpsPairSide };

function pairSides({ first, second }: PairSides) {
  const both = first.pick !== null && second.pick !== null;
  const winner = both ? roundWinner({ you: first.pick!, model: second.pick! }) : null;
  return { both, sides: [{ side: first, won: winner === "you", lost: winner === "model" }, { side: second, won: winner === "model", lost: winner === "you" }] };
}

/**
 * The two picks of a revealed round in two square slots, side by side, filling the box they are given
 * (each slot is the largest square that fits its half). Both picks are drawn together or not at all.
 * Inside a <FitSurface> in the replay; inside <RpsPair> elsewhere.
 */
export function RpsPairSlots(props: PairSides) {
  const { both, sides } = pairSides(props);
  return (
    <div className={`app-rps-pair__slots${both ? " app-reveal" : ""}`}>
      {sides.map(({ side, won, lost }, index) => (
        <div key={index} className="app-rps-pair__cell">
          <span className="app-rps-pair__slot" data-state={both ? "revealed" : "open"} data-won={won ? "true" : undefined}>
            {both ? <RpsGlyph pick={side.pick!} variant={won ? "solid" : "outline"} className={lost ? "app-rps-glyph--lost" : ""} label={RPS_PICK_WORDS[side.pick!]} /> : null}
          </span>
        </div>
      ))}
    </div>
  );
}

/** The two names (and points) under <RpsPairSlots>, one under each slot. */
export function RpsPairNames(props: PairSides) {
  const { sides } = pairSides(props);
  return (
    <div className="app-rps-pair__names">
      {sides.map(({ side, won }, index) => (
        <p key={index} className="app-rps-pair__side" data-won={won ? "true" : undefined}>
          <span className="app-rps-pair__name">{side.name}</span>
          {side.points !== undefined ? <RpsPoints halfPoints={side.points} /> : null}
        </p>
      ))}
    </div>
  );
}

export type RpsPairProps = PairSides & {
  /** The round in words, under the pair: "Paper covers rock." */
  readonly verdict?: string;
  /** Fill the height it is given (the share image), the slots shrinking to make room for the names. */
  readonly fill?: boolean;
};

/** A revealed round across two columns: each side's pick, then its name and points. The welcome and the one-round share image. */
export function RpsPair({ first, second, verdict, fill = false }: RpsPairProps) {
  return (
    <div className={`app-rps-pair${fill ? " app-rps-pair--fill" : ""}`}>
      <RpsPairSlots first={first} second={second} />
      <RpsPairNames first={first} second={second} />
      {verdict ? <p className="app-rps-pair__verdict">{verdict}</p> : null}
    </div>
  );
}

/* ---------- The picker ---------- */

export type RpsPickerProps = {
  /** "choose": the three picks take a tap. "sending" and "sealed": the chosen one is held. "off": no pick now. */
  readonly state: "choose" | "sending" | "sealed" | "off";
  readonly chosen?: RpsPick | null;
  readonly onPick?: (pick: RpsPick) => void;
};

/** Three picks under the thumb. One tap seals; a sealed pick cannot change. */
export function RpsPicker({ state, chosen = null, onPick }: RpsPickerProps) {
  return (
    <div className="app-rps-picker" role="group" aria-label="Your pick">
      {RPS_PICKS.map((pick) => {
        const held = chosen === pick && (state === "sending" || state === "sealed");
        return (
          <button
            key={pick}
            type="button"
            className={`app-rps-pick${held ? " app-rps-pick--held" : ""}`}
            disabled={state !== "choose"}
            aria-pressed={held}
            aria-label={RPS_PICK_WORDS[pick]}
            aria-busy={held && state === "sending" ? true : undefined}
            onClick={() => onPick?.(pick)}
          >
            <RpsGlyph pick={pick} variant={held ? "solid" : "outline"} />
            <span className="app-rps-pick__word">{RPS_PICK_WORDS[pick]}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Scores ---------- */

/** A side's points, as the scoresheet writes them and as they are spoken. */
export function RpsPoints({ halfPoints }: { readonly halfPoints: number }) {
  return <span className="app-rps-points"><span className="app-sr">{pointsSpoken(halfPoints)}</span><span aria-hidden="true">{pointsText(halfPoints)}</span></span>;
}

/* ---------- The record ---------- */

export type RpsPendingRound = {
  /** The person's own pick once sealed. */
  readonly you: RpsPick | null;
  readonly model: "open" | "sealed";
};

export type RpsRecordProps = {
  readonly rounds: readonly RpsRound[];
  readonly modelName: string;
  /** The round being played, drawn as the open row. Never carries the model's pick. */
  readonly pending?: RpsPendingRound | null;
  /** Replay: index of the round on screen (1-based); 0 is the start. */
  readonly current?: number;
  /** Replay: makes each round a control. */
  readonly onSelect?: (round: number) => void;
  /** Show the quote mark where the model said something (replays only). */
  readonly showWords?: boolean;
  /** Scroll after this many rows. */
  readonly maxRows?: number;
  readonly label?: string;
};

const RECORD_COLUMNS = "2.6em minmax(0, 1fr) minmax(0, 1fr) 5.2em";

/** Both picks of one row, side by side in the cell that spans the two pick columns. */
function pairCell(you: ReactNode, model: ReactNode) {
  return <span className="app-rps-record__picks"><span>{you}</span><span>{model}</span></span>;
}

/**
 * The scoresheet of the series: number, both picks (the winner filled), score after the round.
 * The head names the two columns: "You", then the model's name over its picks and the score, so a long
 * name has two columns' width to wrap in.
 */
export function RpsRecord({ rounds, modelName, pending = null, current, onSelect, showWords = false, maxRows, label = "Rounds" }: RpsRecordProps) {
  type Row = { readonly kind: "round"; readonly round: RpsRound; readonly number: number } | { readonly kind: "pending"; readonly number: number; readonly pending: RpsPendingRound };
  const rows: Row[] = rounds.map((round, index) => ({ kind: "round", round, number: index + 1 }));
  if (pending) rows.push({ kind: "pending", number: rounds.length + 1, pending });
  const style = { "--app-rps-record-columns": RECORD_COLUMNS } as CSSProperties;
  return (
    <div className="app-rps-record" style={style}>
      <div className="app-rps-record__head" aria-hidden="true">
        <span />
        <span>You</span>
        <span>{modelName}</span>
      </div>
      <NotationList
        label={label}
        emptyLine="No rounds yet."
        columns={RECORD_COLUMNS}
        maxRows={maxRows}
        items={rows}
        getKey={(row) => String(row.number)}
        renderRow={(row) => {
          if (row.kind === "pending") {
            const own = row.pending.you;
            const spoken = `Round ${row.number}, ${own ? `your ${own} sealed` : "your pick"}, ${row.pending.model === "sealed" ? `${modelName} has picked` : `${modelName} to pick`}`;
            return (
              <>
                <NotationCell kind="number">{row.number}</NotationCell>
                <NotationCell next span={2} className="app-rps-record__pair" label={spoken}>
                  {pairCell(
                    own ? <RpsGlyph pick={own} /> : <span className="app-rps-record__open" />,
                    row.pending.model === "sealed" ? <RpsSealedGlyph /> : <span className="app-rps-record__open app-pending" />,
                  )}
                </NotationCell>
                <span className="app-rps-record__score" />
              </>
            );
          }
          const { round, number } = row;
          const winner = roundWinner(round);
          const after = tally(rounds.slice(0, number));
          return (
            <>
              <NotationCell kind="number">{number}</NotationCell>
              <NotationCell
                span={2}
                className="app-rps-record__pair"
                label={spokenRound(round, number, modelName)}
                current={current === number}
                hasWords={showWords && !!round.words}
                onSelect={onSelect ? () => onSelect(number) : undefined}
              >
                {pairCell(
                  <RpsGlyph pick={round.you} variant={winner === "you" ? "solid" : "outline"} className={winner === "model" ? "app-rps-glyph--lost" : ""} />,
                  <RpsGlyph pick={round.model} variant={winner === "model" ? "solid" : "outline"} className={winner === "you" ? "app-rps-glyph--lost" : ""} />,
                )}
              </NotationCell>
              <span className="app-rps-record__score" aria-hidden="true">{scoreText(after)}</span>
            </>
          );
        }}
      />
    </div>
  );
}

/* ---------- Tendencies ---------- */

export type RpsTendencyTableProps = {
  readonly tendencies: RpsTendencies;
  /** Accessible name; the visible title is a SectionHeader above. */
  readonly label: string;
};

const TENDENCY_ROWS: readonly { readonly key: keyof RpsTendencies; readonly label: string }[] = [
  { key: "all", label: "All rounds" },
  { key: "first", label: "First round" },
  { key: "afterWin", label: "After a win" },
  { key: "afterLoss", label: "After a loss" },
  { key: "afterDraw", label: "After a draw" },
];

const countTotal = (counts: RpsCounts) => counts.rock + counts.paper + counts.scissors;

/** Counts of each pick, in all and by what happened the round before. Counts only, no verdicts. */
export function RpsTendencyTable({ tendencies, label }: RpsTendencyTableProps) {
  return (
    <table className="app-rps-tendency" aria-label={label}>
      <thead>
        <tr>
          <td />
          {RPS_PICKS.map((pick) => <th key={pick} scope="col"><RpsGlyph pick={pick} label={RPS_PICK_WORDS[pick]} /></th>)}
        </tr>
      </thead>
      <tbody>
        {TENDENCY_ROWS.filter((row) => countTotal(tendencies[row.key]) > 0 || row.key === "all").map((row) => {
          const counts = tendencies[row.key];
          const top = Math.max(counts.rock, counts.paper, counts.scissors);
          /* Marked only when one pick is strictly the most frequent: a tie marks nothing. */
          const unique = RPS_PICKS.filter((pick) => counts[pick] === top).length === 1;
          return (
            <tr key={row.key}>
              <th scope="row">{row.label}</th>
              {RPS_PICKS.map((pick) => <td key={pick} data-most={top > 0 && unique && counts[pick] === top ? "true" : undefined}>{counts[pick]}</td>)}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/* ---------- Series length ---------- */

export type RpsLengthPickerProps = {
  readonly value: number;
  readonly onChange?: (length: number) => void;
  readonly disabled?: boolean;
};

export function lengthText(length: number): string {
  return length === 1 ? "1 round" : `${length} rounds`;
}

function StepIcon({ kind }: { readonly kind: "fewer" | "more" }) {
  return (
    <svg className="app-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={kind === "fewer" ? "M5 12h14" : "M5 12h14M12 5v14"} />
    </svg>
  );
}

/** How many rounds: one, or 3 to 60 in steps of 3. A stepper and a slider over the same values. */
export function RpsLengthPicker({ value, onChange, disabled = false }: RpsLengthPickerProps) {
  const index = Math.max(0, RPS_SERIES_LENGTHS.indexOf(value));
  const set = (next: number) => onChange?.(RPS_SERIES_LENGTHS[Math.min(Math.max(0, next), RPS_SERIES_LENGTHS.length - 1)]!);
  const last = RPS_SERIES_LENGTHS.length - 1;
  return (
    <div className="app-rps-length">
      <p className="app-rps-length__value" aria-hidden="true"><span className="app-rps-length__number">{value}</span> {value === 1 ? "round" : "rounds"}</p>
      <div className="app-rps-length__controls">
        <button type="button" className="app-icon-button app-icon-button--outlined" aria-label="Fewer rounds" disabled={disabled || index === 0} onClick={() => set(index - 1)}><StepIcon kind="fewer" /></button>
        <input
          className="app-rps-length__range"
          type="range"
          min={0}
          max={last}
          step={1}
          value={index}
          disabled={disabled}
          aria-label="Rounds"
          aria-valuetext={lengthText(value)}
          onChange={(event: ChangeEvent<HTMLInputElement>) => set(Number(event.target.value))}
        />
        <button type="button" className="app-icon-button app-icon-button--outlined" aria-label="More rounds" disabled={disabled || index === last} onClick={() => set(index + 1)}><StepIcon kind="more" /></button>
      </div>
    </div>
  );
}

/* ---------- Share tape ---------- */

/** Two letters for a side on the share tape: the first letters of the first two words ("steady-scissors-311" SS, "Atlas 2" A2), else the first two letters. */
export function tapeInitials(name: string): string {
  const words = name.trim().split(/[\s-]+/u).filter(Boolean);
  const letters = words.length >= 2 ? `${words[0]![0]}${words[1]![0]}` : (words[0] ?? "").slice(0, 2);
  return letters.toUpperCase();
}

/** A small initials mark for a side on the share image, so each line of picks has an owner without a name that could wrap. */
function TapeMark({ name }: { readonly name: string }) {
  return <span className="app-rps-tape__mark" aria-hidden="true">{tapeInitials(name)}</span>;
}

export type RpsTapeProps = {
  readonly rounds: readonly Pick<RpsRound, "you" | "model">[];
  /** The person's handle (the image leaves the app, so never "You"). */
  readonly personName: string;
  readonly modelName: string;
};

/**
 * The whole series as two lines of picks for the share image: the person above, the model below, each
 * line led by its side's initials. Fills the box it is given: the picks shrink to fit its height.
 */
export function RpsTape({ rounds, personName, modelName }: RpsTapeProps) {
  const perLine = rounds.length <= 12 ? rounds.length : rounds.length <= 30 ? 15 : 20;
  const blocks: Pick<RpsRound, "you" | "model">[][] = [];
  for (let start = 0; start < rounds.length; start += perLine) blocks.push(rounds.slice(start, start + perLine));
  const score = tally(rounds);
  const style = { "--app-rps-tape-columns": String(perLine), "--app-rps-tape-blocks": String(blocks.length) } as CSSProperties;
  return (
    <div className="app-rps-tape" role="img" aria-label={`${lengthText(rounds.length)}, ${personName} ${pointsSpoken(score.you)}, ${modelName} ${pointsSpoken(score.model)}`} style={style}>
      {blocks.map((block, blockIndex) => (
        <div key={blockIndex} className="app-rps-tape__block">
          {(["you", "model"] as const).map((side) => (
            <div key={side} className="app-rps-tape__line">
              <TapeMark name={side === "you" ? personName : modelName} />
              {block.map((round, index) => {
                const winner = roundWinner(round);
                return <RpsGlyph key={index} pick={round[side]} variant={winner === side ? "solid" : "outline"} className={winner !== side && winner !== "draw" ? "app-rps-glyph--lost" : ""} />;
              })}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
