import type { SeriesUnit } from "./format";
import { unitCount } from "./format";

export type SeriesScoreCell = { readonly label: string; readonly value: number | string };

export type SeriesScoreProps = {
  readonly unit: SeriesUnit;
  /** The current hand or round, counted from 1. */
  readonly index: number;
  readonly length: number;
  /** One cell per seat: "You", then each model by display name. */
  readonly scores: readonly SeriesScoreCell[];
  /** Which way is better, in words: "penalty points, fewer is better". */
  readonly note?: string;
  /** Group name for the score cells, for example "Score after hand 1" or "Rounds won". */
  readonly scoreLabel?: string;
  readonly complete?: boolean;
  /** Rock Paper Scissors: the last joint reveal in words, for example "Round 2: your paper covers its rock." */
  readonly lastReveal?: string;
  readonly headingLevel?: 2 | 3;
};

export function SeriesScore({ unit, index, length, scores, note, scoreLabel, complete = false, lastReveal, headingLevel = 2 }: SeriesScoreProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const unitTitle = `${unit.charAt(0).toUpperCase()}${unit.slice(1)}`;
  const progress = complete ? `${unitCount(unit, length)} played` : `${unitTitle} ${index} of ${length}`;
  return (
    <div aria-live="polite" className="ui-series-score" data-complete={complete || undefined}>
      <Heading className="ui-playing-lab">{note ? `${progress} · ${note}` : progress}</Heading>
      <div aria-label={scoreLabel ?? (complete ? "Final score" : "Score")} className="ui-series-score__cells" role="group">
        {scores.map((cell) => (
          <div className="ui-series-score__cell" key={cell.label}>
            <div className="ui-playing-dim">{cell.label}</div>
            <div className="ui-series-score__value mono">{cell.value}</div>
          </div>
        ))}
      </div>
      {lastReveal ? <p className="ui-playing-sub">{lastReveal}</p> : null}
    </div>
  );
}
