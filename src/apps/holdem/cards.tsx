"use client";
/*
 * Cards for eSlams Hold'em. Parsing and spoken names come from pachisi's card module (src/ui/boards/cards.ts), the same
 * names PlayingCard announces. The faces are drawn here because the app needs vector suits that scale with the card
 * and read by shape alone, on every theme; PlayingCard draws suits with a font glyph at fixed pixel sizes.
 * The suit shapes are original and also ship as standalone files in assets/apps/holdem/.
 */
import type { CSSProperties } from "react";
import { cardName, parseCardCode, type CardCode, type CardSuit } from "../../ui/boards/cards";

/** Suit outlines on a 24 by 24 grid. Each is a different silhouette, so suits never depend on colour. */
export const SUIT_PATHS: Readonly<Record<CardSuit, string>> = {
  S: "M12 1.8C9.6 5.2 3 9.2 3 13.6c0 2.9 2.2 4.9 4.7 4.9 1.5 0 2.7-.6 3.5-1.6-.3 2-1.2 3.6-2.9 4.9h7.4c-1.7-1.3-2.6-2.9-2.9-4.9.8 1 2 1.6 3.5 1.6 2.5 0 4.7-2 4.7-4.9C21 9.2 14.4 5.2 12 1.8z",
  H: "M12 21.4C9.3 18.6 2.6 13.9 2.6 8.6 2.6 5.5 4.8 3.3 7.6 3.3c2 0 3.5 1.1 4.4 2.8.9-1.7 2.4-2.8 4.4-2.8 2.8 0 5 2.2 5 5.3 0 5.3-6.7 10-9.4 12.8z",
  D: "M12 1.6l7.6 10.4L12 22.4 4.4 12z",
  C: "M7.4 6.9a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0-9.2 0zM2.4 13.9a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0-9.2 0zM12.4 13.9a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0-9.2 0zM10.5 10h3l.2 4.6c.3 3 1.3 5.2 3.3 7.2H7c2-2 3-4.2 3.3-7.2z",
};

export function SuitMark({ suit }: { readonly suit: CardSuit }) {
  return (
    <svg className={`app-holdem-suit app-holdem-suit--${suit}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={SUIT_PATHS[suit]} />
    </svg>
  );
}

export type HoldemCardSize = "board" | "hole" | "small";

/** Spoken for a card nobody named: the replay of a real hand whose public data has no hole cards. */
export const UNRECORDED_CARD_LABEL = "Card not known";

export type HoldemCardProps = {
  /**
   * "up" draws `card`; "back" is a dealt card nobody may see yet; "slot" is a place no card has reached;
   * "unrecorded" is a card the record does not hold.
   */
  readonly face: "up" | "back" | "slot" | "unrecorded";
  /** Card code ("9S", "TD"). Read only when `face` is "up", so nothing hidden can reach the markup. */
  readonly card?: CardCode;
  readonly size?: HoldemCardSize;
  /** One of the five cards that make the winning hand. */
  readonly best?: boolean;
  /** Not part of the hand being named (dimmed, keeps its outline). */
  readonly muted?: boolean;
  /** Hidden from assistive technology when a group already names the cards. */
  readonly decorative?: boolean;
};

const FACE_NAMES = { back: "Face-down card", slot: "Not dealt yet", unrecorded: UNRECORDED_CARD_LABEL } as const;

/** One card. Rank in the corner, a large suit below it; red suits use the card red, black suits the card ink. */
export function HoldemCard({ face, card, size = "board", best = false, muted = false, decorative = false }: HoldemCardProps) {
  const parsed = face === "up" && card ? parseCardCode(card) : null;
  const className = [
    "app-holdem-card",
    `app-holdem-card--${size}`,
    `app-holdem-card--${parsed ? "up" : face === "up" ? "slot" : face}`,
    parsed?.red ? "app-holdem-card--red" : "",
    best ? "app-holdem-card--best" : "",
    muted ? "app-holdem-card--muted" : "",
  ].filter(Boolean).join(" ");
  const name = parsed && card ? cardName(card) : FACE_NAMES[face === "up" ? "slot" : face];
  const a11y = decorative ? { "aria-hidden": true as const } : { role: "img", "aria-label": best ? `${name}, in the winning hand` : name };
  if (!parsed) return <span className={className} {...a11y}>{face === "unrecorded" ? <span className="app-holdem-card__unknown" aria-hidden="true">?</span> : null}</span>;
  return (
    <span className={className} {...a11y} data-card={card}>
      <span className="app-holdem-card__value">{parsed.rank}</span>
      <SuitMark suit={parsed.suit} />
    </span>
  );
}

/**
 * Cards in words, with the cards of the winning hand named: "8 of diamonds, 8 of spades, 9 of hearts. In the winning
 * hand: 8 of diamonds, 9 of hearts." A card not in the record is said as such.
 */
export function cardsSpoken(cards: readonly (CardCode | null)[], best: readonly CardCode[] = [], join: "list" | "pair" = "list"): string {
  const names = cards.map((card) => (card ? cardName(card) : UNRECORDED_CARD_LABEL));
  const all = names.join(join === "pair" ? " and " : ", ");
  const winning = cards.filter((card): card is CardCode => !!card && best.includes(card));
  if (!best.length) return all;
  if (!winning.length) return `${all}. None in the winning hand`;
  if (winning.length === cards.length && cards.length === 2) return `${all}, both in the winning hand`;
  return `${all}. In the winning hand: ${winning.map(cardName).join(", ")}`;
}

/** The five places in the middle: dealt cards face up, the rest as empty places. Sizes to its width. */
export function BoardCards({ cards, best = [], label }: { readonly cards: readonly CardCode[]; readonly best?: readonly CardCode[]; readonly label?: string }) {
  const name = label ?? (cards.length ? `Board: ${cardsSpoken(cards, best)}` : "Board: no cards yet");
  return (
    <div className="app-holdem-board" role="group" aria-label={name}>
      {Array.from({ length: 5 }, (_, index) => {
        const card = cards[index];
        return card
          ? <HoldemCard key={index} face="up" card={card} size="board" best={best.includes(card)} muted={best.length > 0 && !best.includes(card)} decorative />
          : <HoldemCard key={index} face="slot" size="board" decorative />;
      })}
    </div>
  );
}

/**
 * Two hole cards: faces when the viewer may see them, backs while they are hidden. A null entry is a card the record
 * does not hold. `owner` starts the spoken label ("Orion: ...") where several hands sit together.
 */
export function HoleCards({ cards, size = "small", best = [], hidden = false, owner, style }: { readonly cards?: readonly (CardCode | null)[]; readonly size?: HoldemCardSize; readonly best?: readonly CardCode[]; readonly hidden?: boolean; readonly owner?: string; readonly style?: CSSProperties }) {
  const lead = owner ? `${owner}: ` : "";
  if (hidden || !cards) {
    return (
      <span className={`app-holdem-hole app-holdem-hole--${size}`} role="img" aria-label={owner ? `${lead}two face-down cards` : "Two face-down cards"} style={style}>
        <HoldemCard face="back" size={size} decorative />
        <HoldemCard face="back" size={size} decorative />
      </span>
    );
  }
  return (
    <span className={`app-holdem-hole app-holdem-hole--${size}`} role="img" aria-label={`${lead}${cardsSpoken(cards, best, "pair")}`} style={style}>
      {cards.map((card, index) => (card
        ? <HoldemCard key={card} face="up" card={card} size={size} best={best.includes(card)} muted={best.length > 0 && !best.includes(card)} decorative />
        : <HoldemCard key={`unrecorded-${index}`} face="unrecorded" size={size} decorative />))}
    </span>
  );
}
