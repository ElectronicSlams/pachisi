"use client";

import { MoveLabel } from "./move-label";
import { SideMarkGlyph } from "./participant-plate";
import { participantLabel, type ReplayEntry, type WatchParticipant } from "./types";

export type MoveListProps = {
  readonly participants: readonly WatchParticipant[];
  readonly entries: readonly Pick<ReplayEntry, "step" | "actor" | "label" | "notation" | "sealedLabel" | "revealsAtStep" | "turn">[];
  /** The step the board is on; that move is marked current. */
  readonly step: number;
  /** Choosing a move seeks to it. Without it the list is read-only. */
  readonly onSeek?: (step: number) => void;
  /** Show moves after the current step (greyed). Off by default so a replay never shows what is still to come. */
  readonly showAhead?: boolean;
  /** Accessible name of the list. */
  readonly label?: string;
  readonly className?: string;
};

/** Every move in plain words, selectable, in step with the board. Multi-event turns share one turn number. */
export function MoveList({ participants, entries, step, onSeek, showAhead = false, label = "Moves", className = "" }: MoveListProps) {
  const visible = entries.filter((entry) => showAhead || entry.step <= step);
  if (visible.length === 0) {
    return <p className={`ui-move-list ui-move-list--empty ${className}`.trim()}>No moves yet.</p>;
  }
  return (
    <ol aria-label={label} className={`ui-move-list ${className}`.trim()}>
      {visible.map((entry, index) => {
        const turn = entry.turn ?? entry.step;
        const previous = visible[index - 1];
        const sameTurn = previous != null && (previous.turn ?? previous.step) === turn;
        const actor = participants[entry.actor];
        const isCurrent = entry.step === step;
        const content = (
          <>
            <span className="ui-move-list__num">{sameTurn ? "" : turn}</span>
            <span className="ui-move-list__who">{actor ? <><SideMarkGlyph mark={actor.mark} />{participantLabel(actor, participants)}</> : null}</span>
            <MoveLabel className="ui-move-list__label" currentStep={step} entry={entry} />
          </>
        );
        return (
          <li className={`ui-move-list__item${isCurrent ? " is-current" : ""}${entry.step > step ? " is-ahead" : ""}`} key={entry.step}>
            {onSeek ? (
              <button aria-current={isCurrent ? "step" : undefined} className="ui-move-list__move" onClick={() => onSeek(entry.step)} type="button">{content}</button>
            ) : (
              <span aria-current={isCurrent ? "step" : undefined} className="ui-move-list__move">{content}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
