import { CardTable, type CardTableSeat } from "./card-table";
import { cardName, type CardCode } from "./cards";
import { PlayingCard } from "./playing-card";

export type HoldemStreet = "preflop" | "flop" | "turn" | "river" | "showdown";

export type HoldemSeat = {
  readonly id: string;
  readonly name: string;
  /** Seat tag in the mark; defaults to the seat number. */
  readonly tag?: string;
  readonly stack: number;
  /** Chips committed in this hand. */
  readonly committed: number;
  readonly folded: boolean;
  /** The seat that just acted (replay) or is to act (play). */
  readonly acting?: boolean;
  /**
   * Hole cards. Pass ONLY for the person's own seat in play mode. When absent the seat
   * shows two face-down cards; spectators never receive these.
   */
  readonly holeCards?: readonly [CardCode, CardCode];
};

export type HoldemPosition = {
  /** Four seats, clockwise from the top left: seat 1, 2, 3, 4. */
  readonly seats: readonly HoldemSeat[];
  readonly street: HoldemStreet;
  /** Community cards dealt so far (0, 3, 4 or 5). */
  readonly community: readonly CardCode[];
  readonly pot: number;
};

export type HoldemBoardProps = {
  readonly position: HoldemPosition;
  /** Overrides the generated accessible description. */
  readonly label?: string;
};

const STREETS: readonly { readonly key: HoldemStreet; readonly label: string }[] = [
  { key: "preflop", label: "Pre-flop" },
  { key: "flop", label: "Flop" },
  { key: "turn", label: "Turn" },
  { key: "river", label: "River" },
  { key: "showdown", label: "End of hand" },
];

export function describeHoldem(position: HoldemPosition): string {
  const street = STREETS.find((s) => s.key === position.street)?.label ?? position.street;
  const board = position.community.length ? position.community.map(cardName).join(", ") : "no community cards";
  const acting = position.seats.find((s) => s.acting);
  return `No-Limit Texas Hold'em, ${street}. Board: ${board}. Pot ${position.pot}.${acting ? ` ${acting.name} acting.` : ""}`;
}

/**
 * No-Limit Texas Hold'em table: four seats, street, community cards, pot, stacks and bets.
 *
 * Hidden information: hole cards are drawn only for a seat whose `holeCards` the host
 * passes (the person's own seat in play). Every other seat shows two face-down cards. No
 * showdown is ever drawn because replays publish none.
 */
export function HoldemBoard({ position, label }: HoldemBoardProps) {
  const seats: CardTableSeat[] = position.seats.map((seat, i) => ({
    id: seat.id,
    name: seat.name,
    tag: seat.tag ?? String(i + 1),
    line: seat.folded ? `Folded · stack ${seat.stack}` : `Stack ${seat.stack} · in ${seat.committed}`,
    acting: seat.acting,
    folded: seat.folded,
    hand: seat.holeCards ? (
      <span className="ui-holdem-board__hole" role="img" aria-label={`Hole cards: ${seat.holeCards.map(cardName).join(", ")}`}>
        {seat.holeCards.map((c) => <PlayingCard key={c} face="up" card={c} size="sm" decorative />)}
      </span>
    ) : (
      <span className="ui-card-fan" role="img" aria-label="2 face-down hole cards">
        <PlayingCard face="withheld" size="sm" decorative />
        <PlayingCard face="withheld" size="sm" decorative />
      </span>
    ),
  }));
  const cards = Array.from({ length: 5 }, (_, i) => position.community[i] ?? null);
  return (
    <CardTable layout="four" seats={seats} label={label ?? describeHoldem(position)} className="ui-holdem-board">
      <ol className="ui-holdem-board__streets" aria-label="Streets">
        {STREETS.map((s) => (
          <li key={s.key} aria-current={s.key === position.street ? "step" : undefined}>{s.label}</li>
        ))}
      </ol>
      <div className="ui-board-cards">
        {cards.map((c, i) => c ? <PlayingCard key={i} face="up" card={c} size="lg" /> : <PlayingCard key={i} face="slot" size="lg" label="Not dealt" />)}
      </div>
      <div className="ui-holdem-board__pot">Pot<b>{position.pot}</b></div>
    </CardTable>
  );
}
