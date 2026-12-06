import type { ReactNode } from "react";
import { CardFan } from "./playing-card";

export type CardTableSeat = {
  readonly id: string;
  readonly name: string;
  /** Short tag in the square seat mark ("1", "A"). */
  readonly tag?: string;
  /** Secondary line under or beside the name ("Stack 13 · in 4", "7 cards held"). */
  readonly line?: string;
  /** Cards held, drawn as a fan of face-down cards when `hand` is not given. */
  readonly handCount?: number;
  /** Replaces the default fan, for example a face-up partner hand or own hole cards. */
  readonly hand?: ReactNode;
  /** Face-down form for the default fan: "withheld" (spectator, default) or "back" (play). */
  readonly handFace?: "withheld" | "back";
  readonly acting?: boolean;
  readonly folded?: boolean;
};

export type CardTableProps = {
  /** "two": one seat above and one below the middle; "four": two seats above, two below. */
  readonly layout: "two" | "four";
  /**
   * Seats in table order. Two: [far, near]. Four: [top-left, top-right, bottom-right,
   * bottom-left], drawn clockwise from the top left as on the match page.
   */
  readonly seats: readonly CardTableSeat[];
  /** The middle of the table: trick, community cards, piles, fireworks. */
  readonly children: ReactNode;
  /** Accessible name of the whole table (position description and whose turn). */
  readonly label: string;
  /** Extra rows under the near seat (discards, notes). */
  readonly footer?: ReactNode;
  readonly className?: string;
};

function SeatHand({ seat }: { readonly seat: CardTableSeat }) {
  if (seat.hand !== undefined) return <>{seat.hand}</>;
  if (seat.handCount === undefined) return null;
  return <CardFan count={seat.handCount} face={seat.handFace ?? "withheld"} />;
}

function TwoSeat({ seat }: { readonly seat: CardTableSeat }) {
  return (
    <div className="ui-card-table__seat" data-acting={seat.acting ? "" : undefined} data-folded={seat.folded ? "" : undefined}>
      {seat.tag ? <span className="ui-board-tag" aria-hidden="true">{seat.tag}</span> : null}
      <b className="ui-card-table__name">{seat.name}</b>
      {seat.line ? <span className="ui-card-table__line">{seat.line}</span> : null}
      <span className="ui-card-table__hand"><SeatHand seat={seat} /></span>
    </div>
  );
}

function FourSeat({ seat }: { readonly seat: CardTableSeat }) {
  return (
    <div className="ui-card-table__plate" data-acting={seat.acting ? "" : undefined} data-folded={seat.folded ? "" : undefined}>
      {seat.tag ? <span className="ui-board-tag" aria-hidden="true">{seat.tag}</span> : null}
      <div className="ui-card-table__plate-text">
        <b>{seat.name}</b>
        {seat.line ? <span>{seat.line}</span> : null}
      </div>
      <span className="ui-card-table__hand"><SeatHand seat={seat} /></span>
    </div>
  );
}

/**
 * Shared table geometry for the card games: seats, counts, the middle of the table.
 *
 * Hidden information: a seat's hand is drawn only as a count of face-down cards unless the
 * host passes `hand` explicitly (own cards in play, a partner's hand in Hanabi play).
 */
export function CardTable({ layout, seats, children, label, footer, className = "" }: CardTableProps) {
  if (layout === "four") {
    const top = seats.slice(0, 2);
    const bottom = seats.slice(2, 4).reverse();
    return (
      <div className={`ui-card-table ui-card-table--four ${className}`.trim()} role="group" aria-label={label}>
        <div className="ui-card-table__box">
          {top.map((seat) => <FourSeat key={seat.id} seat={seat} />)}
          <div className="ui-card-table__centre">{children}</div>
          {bottom.map((seat) => <FourSeat key={seat.id} seat={seat} />)}
          {footer ? <div className="ui-card-table__footer">{footer}</div> : null}
        </div>
      </div>
    );
  }
  const [far, near] = seats;
  return (
    <div className={`ui-card-table ui-card-table--two ${className}`.trim()} role="group" aria-label={label}>
      <div className="ui-card-table__box">
        {far ? <TwoSeat seat={far} /> : null}
        <div className="ui-card-table__mid">{children}</div>
        {near ? <TwoSeat seat={near} /> : null}
        {footer ? <div className="ui-card-table__footer">{footer}</div> : null}
      </div>
    </div>
  );
}
