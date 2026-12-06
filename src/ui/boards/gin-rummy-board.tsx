import { CardHand, type PlayableCard } from "./card-hand";
import { CardTable, type CardTableSeat } from "./card-table";
import { cardName, plural, type CardCode } from "./cards";
import { PlayingCard } from "./playing-card";

export type GinRummySeat = {
  readonly id: string;
  readonly name: string;
  readonly tag?: string;
  readonly handCount: number;
};

export type GinRummyPosition = {
  readonly seats: readonly [GinRummySeat, GinRummySeat];
  /** Cards left in the stock. */
  readonly deck: number;
  /** Top of the discard pile; null when the pile is empty. */
  readonly discardTop: CardCode | null;
  /** Public discard pile, oldest first, including the top card. */
  readonly pile?: readonly CardCode[];
  /** What happens next; "knocked" is the end of the hand. */
  readonly phase: "draw" | "discard" | "knocked";
  /** Seat drawn at the bottom: the person's own seat in play. Default 0. */
  readonly nearSeat?: 0 | 1;
};

export type GinRummyOwnHand = {
  readonly cards: readonly CardCode[];
  /** Cards the host lists as discardable now, with tokens. Empty while drawing. */
  readonly playable: readonly PlayableCard[];
  readonly onPlay: (token: string) => void;
  readonly blockedReason?: string;
  readonly disabled?: boolean;
};

export type GinRummyBoardProps = {
  readonly position: GinRummyPosition;
  /** Play mode only: the person's own hand. Never passed for spectators. */
  readonly own?: GinRummyOwnHand;
  readonly label?: string;
};

function phaseNote(position: GinRummyPosition): string {
  const pile = position.pile && position.pile.length > 1 ? `Pile, oldest first: ${position.pile.map(cardName).join(", ")}. ` : "";
  if (position.phase === "knocked") return `${pile}Knocked. Melds were not published.`;
  return `${pile}Next: ${position.phase === "draw" ? "draw a card" : "discard a card"}.`;
}

export function describeGinRummy(position: GinRummyPosition): string {
  return `Gin Rummy. ${plural(position.deck, "card")} in the deck. Discard: ${position.discardTop ? cardName(position.discardTop) : "empty"}. ${phaseNote(position)}`;
}

/**
 * Gin Rummy table: stock count, discard pile, hand counts and the phase.
 *
 * Hidden information: hands are counts of face-down cards. Melds are never drawn, not even at
 * the knock, because they are not published. The person's own hand appears only when the
 * host passes `own` in play mode.
 */
export function GinRummyBoard({ position, own, label }: GinRummyBoardProps) {
  const near = position.nearSeat ?? 0;
  const far = near === 0 ? 1 : 0;
  const seatView = (index: 0 | 1, isOwn: boolean): CardTableSeat => {
    const seat = position.seats[index];
    return {
      id: seat.id,
      name: seat.name,
      tag: seat.tag ?? (index === 0 ? "A" : "B"),
      line: `${plural(seat.handCount, "card")} held`,
      handCount: isOwn ? undefined : seat.handCount,
      handFace: own ? "back" : "withheld",
    };
  };
  return (
    <div className="ui-gin-rummy-board">
      <CardTable layout="two" seats={[seatView(far, false), seatView(near, Boolean(own))]} label={label ?? describeGinRummy(position)}>
        <div className="ui-board-pile">
          <PlayingCard face={own ? "back" : "withheld"} size="lg" label={`Deck, ${plural(position.deck, "card")}`} />
          <span className="ui-board-caption">Deck<br /><b>{plural(position.deck, "card")}</b></span>
        </div>
        <div className="ui-board-pile">
          {position.discardTop ? <PlayingCard face="up" card={position.discardTop} size="lg" /> : <PlayingCard face="slot" size="lg" label="Discard pile empty" />}
          <span className="ui-board-caption">Discard<br /><b>{position.discardTop ? cardName(position.discardTop) : "empty"}</b></span>
        </div>
        <div className="ui-board-caption ui-board-caption--note">{phaseNote(position)}</div>
      </CardTable>
      {own ? (
        <div className="ui-board-own">
          <div className="ui-board-own__head"><h3>Your hand</h3><span>Only you see these cards</span></div>
          <CardHand cards={own.cards} playable={own.playable} onPlay={own.onPlay} blockedReason={own.blockedReason} disabled={own.disabled} label="Your hand" />
        </div>
      ) : null}
    </div>
  );
}
