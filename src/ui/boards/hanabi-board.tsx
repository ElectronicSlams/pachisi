import { CardTable, type CardTableSeat } from "./card-table";
import { hanabiCardName, hanabiColourName, plural, type HanabiCard, type HanabiColour } from "./cards";
import { HanabiHand, hanabiKnownText, type HanabiKnown, type HanabiSlotActions } from "./hanabi-hand";
import { PlayingCard } from "./playing-card";

export type HanabiSeat = {
  readonly id: string;
  readonly name: string;
  readonly tag?: string;
  readonly handCount: number;
  /** What this holder has been told about each card, one entry per card held (public). */
  readonly told: readonly HanabiKnown[];
  /**
   * The faces of this seat's cards. Pass ONLY for the partner's hand in play mode (a player
   * sees their partner's cards, never their own). Spectators never receive faces.
   */
  readonly cards?: readonly HanabiCard[];
};

export type HanabiPosition = {
  /** One team, two seats in seat order. */
  readonly seats: readonly [HanabiSeat, HanabiSeat];
  /** Height built for each colour in play (0 is not started). */
  readonly fireworks: readonly { readonly colour: HanabiColour; readonly height: number }[];
  readonly clues: number;
  readonly maxClues?: number;
  readonly lives: number;
  readonly maxLives?: number;
  readonly deck: number;
  readonly discards: readonly HanabiCard[];
  /** Seat drawn at the bottom: the person's own seat in play. Default 0. */
  readonly nearSeat?: 0 | 1;
};

export type HanabiOwnPlay = {
  readonly actions: readonly HanabiSlotActions[];
  readonly hints: readonly { readonly label: string; readonly token: string }[];
  readonly onAction: (token: string) => void;
  readonly disabled?: boolean;
};

export type HanabiBoardProps = {
  readonly position: HanabiPosition;
  /** Play mode only: legal actions for the person's own turn. Never passed for spectators. */
  readonly own?: HanabiOwnPlay;
  readonly label?: string;
};

export function describeHanabi(position: HanabiPosition): string {
  const fw = position.fireworks.map((f) => `${hanabiColourName(f.colour)} ${f.height}`).join(", ");
  return `Hanabi, one team of two. Fireworks: ${fw}. ${position.clues} of ${position.maxClues ?? 8} clues, ${position.lives} of ${position.maxLives ?? 3} lives, ${plural(position.deck, "card")} in the deck.`;
}

function Pips({ on, total, square, name }: { readonly on: number; readonly total: number; readonly square?: boolean; readonly name: string }) {
  return (
    <span className={`ui-board-pips${square ? " ui-board-pips--square" : ""}`} role="img" aria-label={name}>
      {Array.from({ length: total }, (_, i) => <i key={i} data-on={i < on ? "" : undefined} />)}
    </span>
  );
}

function SeatCards({ seat }: { readonly seat: HanabiSeat }) {
  const visible = seat.cards;
  const name = visible ? `${seat.name} holds ${visible.map(hanabiCardName).join(", ")}` : `${plural(seat.handCount, "face-down card")}`;
  return (
    <span className="ui-hanabi-board__hand" role="img" aria-label={name}>
      {Array.from({ length: seat.handCount }, (_, i) => {
        const card = visible?.[i];
        const known = seat.told[i] ?? {};
        const text = hanabiKnownText(known);
        return (
          <span key={i} className="ui-hanabi-board__slot">
            {card ? <PlayingCard face="up" hanabi={card} size="md" decorative /> : <PlayingCard face="withheld" size={visible ? "md" : "sm"} decorative />}
            {text !== "No hints" ? <em>{text}</em> : null}
          </span>
        );
      })}
    </span>
  );
}

/**
 * Hanabi table: fireworks, clue and life tokens, deck, discards, and both hands with what
 * each holder has been told.
 *
 * Hidden information: card faces are drawn only for a seat whose `cards` the host passes
 * (the partner's hand in play). Spectators see every hand as hatched backs with hints only.
 * The person's own hand in play is always face down to them (HanabiHand).
 */
export function HanabiBoard({ position, own, label }: HanabiBoardProps) {
  const near = position.nearSeat ?? 0;
  const far = near === 0 ? 1 : 0;
  const maxClues = position.maxClues ?? 8;
  const maxLives = position.maxLives ?? 3;
  const seatView = (index: 0 | 1, isOwn: boolean): CardTableSeat => {
    const seat = position.seats[index];
    return {
      id: seat.id,
      name: seat.name,
      tag: seat.tag ?? String(index + 1),
      line: `${plural(seat.handCount, "card")} held`,
      hand: isOwn ? null : <SeatCards seat={seat} />,
    };
  };
  const nearSeat = position.seats[near];
  const discards = position.discards.length ? position.discards.map(hanabiCardName).join(", ") : "nothing yet";
  return (
    <div className="ui-hanabi-board">
      <CardTable
        layout="two"
        seats={[seatView(far, false), seatView(near, Boolean(own))]}
        label={label ?? describeHanabi(position)}
        footer={<div className="ui-board-caption ui-board-caption--start">Discarded: <b>{discards}</b></div>}
      >
        <div className="ui-hanabi-board__row">
          <div className="ui-hanabi-board__count">
            <div className="ui-board-cards">
              {position.fireworks.map((f) => f.height > 0
                ? <PlayingCard key={f.colour} face="up" hanabi={{ colour: f.colour, number: f.height }} size="lg" label={`${hanabiColourName(f.colour)} firework built up to ${f.height}`} />
                : <PlayingCard key={f.colour} face="slot" size="lg" label={`${hanabiColourName(f.colour)} firework not started`} />)}
            </div>
            <span>Fireworks</span>
          </div>
          <div className="ui-hanabi-board__count">
            <Pips on={position.clues} total={maxClues} name={`${position.clues} of ${maxClues} clues left`} />
            <span>{`${position.clues} of ${maxClues} clues left`}</span>
          </div>
          <div className="ui-hanabi-board__count">
            <Pips on={position.lives} total={maxLives} square name={`${position.lives} of ${maxLives} lives left`} />
            <span>{`${position.lives} of ${maxLives} lives left`}</span>
          </div>
          <div className="ui-hanabi-board__count">
            <span className="ui-hanabi-board__deck">{position.deck}</span>
            <span>in the deck</span>
          </div>
        </div>
      </CardTable>
      {own ? (
        <div className="ui-board-own">
          <div className="ui-board-own__head">
            <h3>Your hand, face down to you</h3>
            <span>{`You never see your own cards. Under each one is what ${position.seats[far].name} has told you about it.`}</span>
          </div>
          <HanabiHand
            told={nearSeat.told.slice(0, nearSeat.handCount)}
            actions={own.actions}
            hints={own.hints}
            partnerName={position.seats[far].name}
            onAction={own.onAction}
            disabled={own.disabled}
          />
        </div>
      ) : null}
    </div>
  );
}
