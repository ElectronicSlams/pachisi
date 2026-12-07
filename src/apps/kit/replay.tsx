"use client";

import type { ChangeEvent, CSSProperties, ReactNode } from "react";
import { REASONING_MORE_LABEL } from "./copy";
import { AppIcon } from "./icons";
import { IconButton } from "./shell";

export type ReplayControlsProps = {
  readonly onFirst: () => void;
  readonly onPrevious: () => void;
  readonly onNext: () => void;
  readonly onLast: () => void;
  /** Omit to hide play and pause. */
  readonly onTogglePlay?: () => void;
  readonly playing?: boolean;
  readonly atStart?: boolean;
  readonly atEnd?: boolean;
  /** What one step is: "move" (default), "round", "action". */
  readonly unit?: string;
  /** Tighter buttons, for <ReplayFooter>. Default false. */
  readonly compact?: boolean;
};

/** Step controls. Put them in <AppShell footer>, within thumb reach. */
export function ReplayControls({ onFirst, onPrevious, onNext, onLast, onTogglePlay, playing = false, atStart = false, atEnd = false, unit = "move", compact = false }: ReplayControlsProps) {
  return (
    <div className={`app-replay-controls${compact ? " app-replay-controls--compact" : ""}`} role="group" aria-label="Replay">
      <IconButton icon="first" label="Go to the start" disabled={atStart} onPress={() => onFirst()} />
      <IconButton icon="previous" label={`Back one ${unit}`} disabled={atStart} onPress={() => onPrevious()} />
      {onTogglePlay ? (
        <span className="app-replay-controls__play">
          <IconButton icon={playing ? "pause" : "play"} label={playing ? "Pause" : "Play"} disabled={atEnd && !playing} onPress={() => onTogglePlay()} />
        </span>
      ) : null}
      <IconButton icon="next" label={`Forward one ${unit}`} disabled={atEnd} onPress={() => onNext()} />
      <IconButton icon="last" label="Go to the end" disabled={atEnd} onPress={() => onLast()} />
    </div>
  );
}

export type PositionStripProps = {
  /** Number of steps (moves, rounds, actions). Positions run 0 (start) to count. */
  readonly count: number;
  readonly index: number;
  /** One entry per step, true where a model said something. Drawn as tall marks. */
  readonly words: readonly boolean[];
  readonly onSeek: (index: number) => void;
  /** Spoken position: "Move 12, Atlas 2, Nf3". One wording per game, used everywhere. */
  readonly valueText: (index: number) => string;
  readonly label?: string;
};

/** A scrubber over a strip of marks: short for a step without words, tall where a model spoke. */
export function PositionStrip({ count, index, words, onSeek, valueText, label = "Position in the game" }: PositionStripProps) {
  const steps = Math.max(0, count);
  const at = Math.min(Math.max(0, index), steps);
  return (
    <div className="app-strip">
      <div className="app-strip__marks" aria-hidden="true">
        {Array.from({ length: steps }, (_, step) => (
          <span key={step} className={`app-strip__mark${words[step] ? " app-strip__mark--words" : ""}${step + 1 === at ? " app-strip__mark--current" : ""}`} />
        ))}
      </div>
      <input
        className="app-strip__input"
        type="range"
        min={0}
        max={steps}
        step={1}
        value={at}
        aria-label={label}
        aria-valuetext={valueText(at)}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onSeek(Number(event.target.value))}
      />
    </div>
  );
}

/** The one line for a step with no words, the same every time: "No reasoning recorded for this move." */
export function noReasoningLine(unit = "move"): string {
  return `No reasoning recorded for this ${unit}.`;
}

export type ReasoningPanelProps = {
  /**
   * "words": a model's own words. "none": a model's step without words (the fixed line).
   * "person": the person's own step. "start": before the first step.
   */
  readonly kind: "words" | "none" | "person" | "start";
  /** Whose words: the model's display name. Shown above the words. */
  readonly speaker?: string;
  /** The model's words, verbatim. Never edited. */
  readonly words?: ReactNode;
  readonly unit?: string;
  readonly personLine?: string;
  readonly startLine?: string;
  /** One control, such as "Go to the next move with words". */
  readonly action?: ReactNode;
  /**
   * Small-screen layout (inside <AppShell fit>): the panel takes the height left under the board, never
   * less than the first two lines of words plus the "more" cue, and the words scroll inside it.
   * The speaker line is dropped (the step header names who spoke; the panel keeps it as its spoken name).
   */
  readonly fit?: boolean;
  /** With `fit`: the "more" cue under the words opens them in full (the game decides how). Pass it when the words run past two lines. */
  readonly onMore?: () => void;
  /** Label of the "more" cue. Default REASONING_MORE_LABEL, "Read the rest". */
  readonly moreLabel?: string;
};

/** The model's words for one step. Scrolls inside itself; never cut mid-sentence. */
export function ReasoningPanel({ kind, speaker, words, unit = "move", personLine = "Your move.", startLine = "The start position.", action, fit = false, onMore, moreLabel = REASONING_MORE_LABEL }: ReasoningPanelProps) {
  return (
    <section className={`app-reasoning app-reasoning--${kind}${fit ? " app-reasoning--fit" : ""}`} aria-live="polite" aria-label={speaker && kind === "words" ? speaker : undefined}>
      {kind === "words" ? (
        <>
          {speaker && !fit ? <p className="app-reasoning__speaker">{speaker}</p> : null}
          <div className="app-reasoning__scroll" tabIndex={0}>
            <blockquote className="app-reasoning__words" data-reasoning="true">{words}</blockquote>
          </div>
          {fit && onMore ? (
            <button type="button" className="app-reasoning__more" onClick={() => onMore()}>
              <span>{moreLabel}</span><AppIcon name="down" />
            </button>
          ) : null}
        </>
      ) : null}
      {kind === "none" ? <p className="app-reasoning__line">{noReasoningLine(unit)}</p> : null}
      {kind === "person" ? <p className="app-reasoning__line">{personLine}</p> : null}
      {kind === "start" ? <p className="app-reasoning__line">{startLine}</p> : null}
      {action ? <div className="app-reasoning__action">{action}</div> : null}
    </section>
  );
}

export type ReplayFooterProps = {
  /** <PositionStrip>, above the row. Optional. */
  readonly strip?: ReactNode;
  /** <ReplayControls compact>. */
  readonly controls: ReactNode;
  /** <ViewSwitch> between the board and the record. Optional. */
  readonly view?: ReactNode;
  /** The share control: <IconButton icon="share" label={REPLAY_SHARE_LABEL}>. Optional. */
  readonly share?: ReactNode;
};

/**
 * The compact replay footer: the strip, then transport, view switch and share in one row that wraps
 * only when it must (a 320 px phone at large text). Put it in <AppShell footer>.
 */
export function ReplayFooter({ strip, controls, view, share }: ReplayFooterProps) {
  return (
    <div className="app-replay-footer">
      {strip}
      <div className="app-replay-footer__row">
        <div className="app-replay-footer__controls">{controls}</div>
        {view || share ? <div className="app-replay-footer__extra">{view}{share}</div> : null}
      </div>
    </div>
  );
}

/** A squares/points/cards token the model named inside its words, underlined in the mark colour. */
export function NamedToken({ children }: { readonly children: ReactNode }) {
  return <em className="app-named-token">{children}</em>;
}

export type ReplayStepHeaderProps = {
  /** The step in notation: "12. Nf3", "D4", "Round 3", "Flop". */
  readonly label: string;
  /** Who made it: a display name or "You". */
  readonly who: string;
  /** "12 of 43". */
  readonly position?: string;
};

/** The step being shown: notation, mover, place in the game. Wraps at large text. */
export function ReplayStepHeader({ label, who, position }: ReplayStepHeaderProps) {
  return (
    <div className="app-step-header">
      <span className="app-step-header__label">{label}</span>
      <span className="app-step-header__who">{who}</span>
      {position ? <span className="app-step-header__position">{position}</span> : null}
    </div>
  );
}

export type NotationListProps<T> = {
  readonly items: readonly T[];
  readonly getKey: (item: T, index: number) => string;
  /** Returns the row's cells: usually a number cell and one or more <NotationCell>s. */
  readonly renderRow: (item: T, index: number) => ReactNode;
  /** CSS grid columns for a row: "3.5em 1fr 1fr" for chess pairs, "3em 1fr 1fr 4em" for rounds. */
  readonly columns: string;
  /** Accessible name: "Moves", "Rounds", "Streets". */
  readonly label: string;
  /** One line when there are no items: "No moves yet." */
  readonly emptyLine: string;
  /** Scroll after this many rows (long games). Default: grow with the page. */
  readonly maxRows?: number;
};

/** The game record: ruled rows in a grid, any number of columns. Scrolls when long. */
export function NotationList<T>({ items, getKey, renderRow, columns, label, emptyLine, maxRows }: NotationListProps<T>) {
  if (!items.length) return <p className="app-notation__empty" role="status">{emptyLine}</p>;
  const style = { "--app-notation-columns": columns, ...(maxRows ? { "--app-notation-rows": String(maxRows) } : {}) } as CSSProperties;
  return (
    <div className={`app-notation${maxRows ? " app-notation--scroll" : ""}`} style={style} tabIndex={maxRows ? 0 : undefined} role="region" aria-label={label}>
      <ol className="app-notation__list">
        {items.map((item, index) => <li className="app-notation__row" key={getKey(item, index)}>{renderRow(item, index)}</li>)}
      </ol>
    </div>
  );
}

export type NotationCellProps = {
  readonly children?: ReactNode;
  /** The step on the board now. */
  readonly current?: boolean;
  /** The next step to play (live game). */
  readonly next?: boolean;
  /** The open cell while a model is to move. Pulses unless motion is reduced. */
  readonly pending?: boolean;
  /** A model spoke on this step: adds a quote mark. */
  readonly hasWords?: boolean;
  /** Spoken label: one wording per game, the same as the strip's valueText. */
  readonly label?: string;
  readonly onSelect?: () => void;
  /** A leading number or label cell. */
  readonly kind?: "step" | "number";
  /** Extra class names, for the game's own styling. */
  readonly className?: string;
  /** Columns this cell spans in the row's grid, such as a street name across a Hold'em row. Default 1. */
  readonly span?: number;
};

/** One cell of the notation grid. */
export function NotationCell({ children, current = false, next = false, pending = false, hasWords = false, label, onSelect, kind = "step", className: extra, span }: NotationCellProps) {
  const style = span && span > 1 ? ({ gridColumn: `span ${Math.floor(span)}` } as CSSProperties) : undefined;
  const more = extra ? ` ${extra}` : "";
  if (kind === "number") return <span className={`app-notation__number${more}`} style={style}>{children}</span>;
  const className = `app-notation__cell${current ? " app-notation__cell--current" : ""}${next ? " app-notation__cell--next" : ""}${pending ? " app-notation__cell--pending app-pending" : ""}${more}`;
  const inner = <>{children}{hasWords ? <span className="app-notation__quote" aria-hidden="true">{"“"}</span> : null}</>;
  if (onSelect) return <button type="button" className={className} style={style} aria-label={label} aria-current={current ? "step" : undefined} onClick={onSelect}>{inner}</button>;
  if (!label) return <span className={className} style={style}>{inner}</span>;
  return <span className={className} style={style}><span className="app-sr">{label}</span><span aria-hidden="true">{inner}</span></span>;
}
