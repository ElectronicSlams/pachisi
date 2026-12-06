import { CardHand, type PlayableCard } from "./card-hand";
import { CardTable, type CardTableSeat } from "./card-table";
import { cardName, plural, type CardCode } from "./cards";
import { PlayingCard } from "./playing-card";

export type HeartsSeat = {
  readonly id: string;
  readonly name: string;
  readonly tag?: string;
  /** Cards held, as a count. */
  readonly handCount: number;
  /** Penalty points taken so far. */
  readonly penalty: number;
};

export type HeartsPosition = {
  /** Two seats (two-player variant), in seat order. */
  readonly seats: readonly [HeartsSeat, HeartsSeat];
  /** Number of the trick shown, from 1. */
  readonly trickNumber: number;
  /**
   * "not-started": nothing led yet; "in-play": `trick` holds the cards played so far;
   * "taken": `trick` holds the completed trick and `takenBy` who took it, from the frame's
   * own trick history (never recomputed here).
   */
  readonly status: "not-started" | "in-play" | "taken";
  readonly trick: readonly { readonly seat: 0 | 1; readonly card: CardCode }[];
  readonly takenBy?: 0 | 1;
  /** Penalty points in the taken trick. */
  readonly trickPenalty?: number;
  /** Who leads when nothing has been led. */
  readonly leader?: 0 | 1;
  /** Seat drawn at the bottom: the person's own seat in play. Default 0. */
  readonly nearSeat?: 0 | 1;
};

export type HeartsOwnHand = {
  readonly cards: readonly CardCode[];
  readonly playable: readonly PlayableCard[];
  readonly onPlay: (token: string) => void;
  readonly blockedReason?: string;
  readonly disabled?: boolean;
  /** Accessible name of the hand; defaults to "Your hand". */
  readonly label?: string;
  /** Text under the hand. */
  readonly note?: string;
};

export type HeartsBoardProps = {
  readonly position: HeartsPosition;
  /** Play mode only: the person's own hand and its legal cards. Never passed for spectators. */
  readonly own?: HeartsOwnHand;
  /** A host sentence under the trick ("Hearts are broken."). */
  readonly note?: string;
  readonly label?: string;
};

function trickText(position: HeartsPosition): { title: string; sub: string } {
  const name = (seat: 0 | 1 | undefined) => position.seats[seat ?? 0].name;
  if (position.status === "in-play") return { title: `Trick ${position.trickNumber} in play`, sub: "Waiting on the reply" };
  if (position.status === "taken") {
    const pen = position.trickPenalty ?? 0;
    return { title: `Trick ${position.trickNumber} goes to ${name(position.takenBy)}`, sub: pen ? `${plural(pen, "penalty point")} taken` : "No penalty points in it" };
  }
  return { title: `Trick ${position.trickNumber}`, sub: `${name(position.leader)} leads` };
}

export function describeHearts(position: HeartsPosition): string {
  const { title } = trickText(position);
  const cards = position.trick.map((t) => `${position.seats[t.seat].name} ${cardName(t.card)}`).join(", ");
  return `Hearts, two players. ${title}.${cards ? ` ${cards}.` : ""}`;
}

/**
 * Hearts (two-seat variant as designed): the current or last trick, hand counts, penalties.
 *
 * Hidden information: hands are drawn only as counts of face-down cards. The person's own
 * hand appears only when the host passes `own` in play mode; the other hand is never shown.
 */
export function HeartsBoard({ position, own, note, label }: HeartsBoardProps) {
  const near = position.nearSeat ?? 0;
  const far = near === 0 ? 1 : 0;
  const seatView = (index: 0 | 1, isOwn: boolean): CardTableSeat => {
    const seat = position.seats[index];
    return {
      id: seat.id,
      name: seat.name,
      tag: seat.tag ?? (index === 0 ? "A" : "B"),
      line: `${plural(seat.handCount, "card")} held · ${plural(seat.penalty, "penalty point")}`,
      handCount: isOwn ? undefined : seat.handCount,
      handFace: own ? "back" : "withheld",
    };
  };
  const { title, sub } = trickText(position);
  const played = new Set(position.trick.map((t) => t.seat));
  const waiting = position.status === "in-play" ? ([near, far] as const).filter((s) => !played.has(s)) : [];
  return (
    <div className="ui-hearts-board">
      <CardTable layout="two" seats={[seatView(far, false), seatView(near, Boolean(own))]} label={label ?? describeHearts(position)}>
        <div className="ui-board-trick">
          {position.trick.map((t, i) => (
            <div key={i} className="ui-board-trick__card">
              <PlayingCard face="up" card={t.card} size="lg" highlight={position.status === "taken" && position.takenBy === t.seat} />
              <span>{position.seats[t.seat].name}</span>
            </div>
          ))}
          {waiting.map((s) => (
            <div key={`w${s}`} className="ui-board-trick__card">
              <PlayingCard face="slot" size="lg" label={`${position.seats[s].name} has not played yet`} />
              <span>{position.seats[s].name} to play</span>
            </div>
          ))}
          {position.status === "not-started" ? (
            <div className="ui-board-trick__card"><PlayingCard face="slot" size="lg" label="No card led yet" /><span>No card led yet</span></div>
          ) : null}
        </div>
        <div className="ui-board-caption"><b>{title}</b><br />{sub}{note ? <><br />{note}</> : null}</div>
      </CardTable>
      {own ? (
        <div className="ui-board-own">
          <div className="ui-board-own__head"><h3>Your hand</h3><span>Only you see these cards</span></div>
          <CardHand cards={own.cards} playable={own.playable} onPlay={own.onPlay} blockedReason={own.blockedReason} disabled={own.disabled} label={own.label ?? "Your hand"} />
          {own.note ? <p className="ui-board-own__note">{own.note}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
