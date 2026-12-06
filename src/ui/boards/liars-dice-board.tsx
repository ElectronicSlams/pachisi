import { countWord, DIE_PIPS } from "./cards";

export type LiarsDiceCup = {
  readonly id: string;
  readonly name: string;
  readonly tag?: string;
  /** Dice under the cup, as a count. */
  readonly diceCount: number;
  /**
   * Die faces. Pass only when public (after a challenge, with `revealed`) or for the
   * person's own cup in play. Otherwise the dice are drawn as hidden "?" dice.
   */
  readonly dice?: readonly number[];
};

export type LiarsDiceBid = {
  readonly count: number;
  readonly face: number;
  /** Index of the bidding cup. */
  readonly by: number;
};

export type LiarsDicePosition = {
  readonly cups: readonly LiarsDiceCup[];
  /** Bid history, oldest first; the last one is the current bid. */
  readonly bids: readonly LiarsDiceBid[];
  /** Set when the current bid was challenged and the dice were shown. */
  readonly challenge?: { readonly by: number; readonly actual: number } | null;
};

export type LiarsDiceBoardProps = {
  readonly position: LiarsDicePosition;
  readonly label?: string;
};

export function Die({ value, hit = false }: { readonly value: number | null; readonly hit?: boolean }) {
  if (value === null) return <span className="ui-die ui-die--hidden" role="img" aria-label="Hidden die">?</span>;
  const pips = DIE_PIPS[value] ?? [];
  return (
    <span className={`ui-die${hit ? " ui-die--hit" : ""}`} role="img" aria-label={`Die showing ${value}${hit ? ", counts toward the bid" : ""}`}>
      {Array.from({ length: 9 }, (_, i) => <i key={i} data-pip={pips.includes(i) ? "" : undefined} />)}
    </span>
  );
}

function bidText(bid: LiarsDiceBid): string {
  return `${countWord(bid.count)} ${bid.face}s`;
}

export function describeLiarsDice(position: LiarsDicePosition): string {
  const cur = position.bids[position.bids.length - 1];
  const bid = cur ? `Current bid ${bidText(cur)} by ${position.cups[cur.by]?.name ?? "a player"}.` : "No bid yet.";
  return `Liar's Dice. ${bid}${position.challenge ? " Challenged, dice revealed." : ""}`;
}

/**
 * Liar's Dice: two cups, the bid history with the current bid, and the reveal at a challenge.
 *
 * Hidden information: dice are drawn as hidden "?" dice unless the host passes a cup's
 * `dice`, which it does only after a challenge (public) or for the person's own cup in play.
 */
export function LiarsDiceBoard({ position, label }: LiarsDiceBoardProps) {
  const cur = position.bids[position.bids.length - 1];
  const revealed = Boolean(position.challenge);
  return (
    <div className="ui-liars-dice-board" role="group" aria-label={label ?? describeLiarsDice(position)}>
      {position.cups.map((cup) => {
        const shown = cup.dice;
        const state = shown ? (revealed ? "dice revealed" : "only you see these") : `${countWord(cup.diceCount)} dice, hidden`;
        return (
          <div key={cup.id} className="ui-liars-dice-board__cup">
            <span><b>{cup.name}</b> · {state}</span>
            <span className="ui-dice">
              {shown
                ? shown.map((d, j) => <Die key={j} value={d} hit={revealed && cur !== undefined && d === cur.face} />)
                : Array.from({ length: cup.diceCount }, (_, j) => <Die key={j} value={null} />)}
            </span>
          </div>
        );
      })}
      <ol className="ui-liars-dice-board__bids" aria-label="Bids">
        {position.bids.length === 0 ? <li className="ui-liars-dice-board__bid"><span /><span className="ui-board-muted">No bid yet</span><span /></li> : null}
        {position.bids.map((bid, i) => {
          const cup = position.cups[bid.by];
          const isCurrent = i === position.bids.length - 1;
          return (
            <li key={i} className="ui-liars-dice-board__bid" aria-current={isCurrent ? "step" : undefined}>
              <span className="ui-board-tag" aria-hidden="true">{cup?.tag ?? String(bid.by + 1)}</span>
              <span>{bidText(bid)}</span>
              <span className="ui-board-muted">{cup?.name}</span>
            </li>
          );
        })}
        {position.challenge && cur ? (
          <li className="ui-liars-dice-board__bid">
            <span />
            <span>{`${position.cups[position.challenge.by]?.name ?? "A player"} challenged. The dice show ${countWord(position.challenge.actual)} ${cur.face}s, outlined above.`}</span>
            <span />
          </li>
        ) : null}
      </ol>
    </div>
  );
}
