"use client";

import { ModelAvatar, modelDisplayName } from "./identity";
import { RuledRow } from "./rows";
import type { AppDate, AppGameOutcome, AppModel } from "./types";

export const OUTCOME_LABELS: Readonly<Record<AppGameOutcome, string>> = {
  won: "Won",
  lost: "Lost",
  drawn: "Drawn",
  "no-result": "No result",
  "your-move": "Your move",
  "their-move": "Their move",
};

export type GameSummaryRowProps = {
  readonly opponent: AppModel;
  readonly outcome: AppGameOutcome;
  /** Override the outcome word. Default from OUTCOME_LABELS. */
  readonly outcomeLabel?: string;
  /** How it ended or where it stands, game-specific: "Checkmate, move 43", "Round 9 of 12", "Hand 4 of 6". */
  readonly detail?: string;
  /** The person's side or colour, if the game has one: "White", "Black". */
  readonly side?: string;
  readonly date: AppDate;
  /** The phone is offline and this game is not stored on it: the row cannot open. */
  readonly offline?: boolean;
  /** Label for the offline mark. Default "Offline". */
  readonly offlineLabel?: string;
  readonly onPress?: () => void;
  readonly href?: string;
};

/** One of the person's own games in a list: opponent, outcome, detail, date. */
export function GameSummaryRow({ opponent, outcome, outcomeLabel, detail, side, date, offline = false, offlineLabel = "Offline", onPress, href }: GameSummaryRowProps) {
  const word = outcomeLabel ?? OUTCOME_LABELS[outcome];
  const name = modelDisplayName(opponent);
  return (
    <RuledRow
      lead={<ModelAvatar model={opponent} />}
      onPress={offline ? undefined : onPress}
      href={offline ? undefined : href}
      disabled={offline}
      trailing={<span className={`app-outcome app-outcome--${outcome}`}>{offline ? offlineLabel : word}</span>}
    >
      <span className="app-row__title">{name}</span>
      <span className="app-row__meta">
        {side ? <span>{side}</span> : null}
        {detail ? <span>{detail}</span> : null}
        <time dateTime={date.iso}>{date.label}</time>
      </span>
    </RuledRow>
  );
}
