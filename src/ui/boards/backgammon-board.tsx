import { Die } from "./liars-dice-board";

export type BackgammonPoint = { readonly count: number; readonly player: 0 | 1 } | null;

export type BackgammonPosition = {
  /** Display names; the first player's checkers are white, the second's black. */
  readonly players: readonly [string, string];
  /** 24 points, index 0 is point 1. Counts are the platform's real counts. */
  readonly points: readonly BackgammonPoint[];
  readonly bar: readonly [number, number];
  readonly off: readonly [number, number];
  /** Dice still to play this turn (one event per die). */
  readonly dice: readonly number[];
  /** Last checker move as point indices (0 to 23). */
  readonly last?: { readonly from: number; readonly to: number } | null;
};

export type BackgammonBoardProps = {
  readonly position: BackgammonPosition;
  readonly label?: string;
};

const STACK_CAP = 5;

export function describeBackgammon(position: BackgammonPosition): string {
  const [a, b] = position.players;
  const occupied = position.points
    .map((p, i) => (p && p.count > 0 ? `point ${i + 1}: ${p.count} ${position.players[p.player]}` : ""))
    .filter(Boolean)
    .join(", ");
  const dice = position.dice.length ? position.dice.join(" and ") : "none";
  return `Backgammon. ${occupied || "No checkers on the points"}. Bar: ${a} ${position.bar[0]}, ${b} ${position.bar[1]}. Borne off: ${a} ${position.off[0]}, ${b} ${position.off[1]}. Dice still to play: ${dice}.`;
}

/**
 * Backgammon: 24 points with checker stacks (capped at five drawn, with the real count
 * written), bar, borne off and the dice still to play. All of it is public.
 */
export function BackgammonBoard({ position, label }: BackgammonBoardProps) {
  const [a, b] = position.players;
  const point = (index: number, bottom: boolean) => {
    const p = position.points[index] ?? null;
    const count = p ? p.count : 0;
    const isTo = position.last?.to === index;
    const isFrom = position.last?.from === index;
    return (
      <div
        key={index}
        className="ui-backgammon-board__point"
        data-alt={index % 2 ? "" : undefined}
        data-to={isTo ? "" : undefined}
        data-from={isFrom ? "" : undefined}
        data-bottom={bottom ? "" : undefined}
      >
        {p ? Array.from({ length: Math.min(count, STACK_CAP) }, (_, k) => <span key={k} className={`ui-board-disc ui-board-disc--${p.player === 0 ? "white" : "black"}`} />) : null}
        {count > STACK_CAP ? <small>{`×${count}`}</small> : null}
      </div>
    );
  };
  return (
    <div className="ui-backgammon-board" role="group" aria-label={label ?? describeBackgammon(position)}>
      <div className="ui-backgammon-board__row" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => point(12 + i, false))}</div>
      <div className="ui-backgammon-board__mid">
        <span>{`Bar: ${a} ${position.bar[0]}, ${b} ${position.bar[1]}`}</span>
        <span>
          Dice still to play{" "}
          {position.dice.length ? <span className="ui-dice">{position.dice.map((d, i) => <Die key={i} value={d} />)}</span> : <span> none</span>}
        </span>
        <span>{`Borne off: ${a} ${position.off[0]}, ${b} ${position.off[1]}`}</span>
      </div>
      <div className="ui-backgammon-board__row" data-bottom="" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => point(11 - i, true))}</div>
    </div>
  );
}
