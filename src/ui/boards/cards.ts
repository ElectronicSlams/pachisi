/**
 * Pure helpers for the card and dice boards: card codes, names and counts in words.
 * No React, no DOM. Card codes are rank then suit letter: "QH", "10C" (or "TC"), "AS".
 */

export type CardSuit = "C" | "D" | "H" | "S";

import type { CardCode } from "../../game/board-types";

/** A standard playing card written as rank plus suit letter, for example "QH" or "10C". Defined with the frame contracts in src/game/board-types.ts. */
export type { CardCode };

export type HanabiColour = "red" | "blue" | "green" | "yellow" | "white";

/** One Hanabi card face. */
export type HanabiCard = { readonly colour: HanabiColour; readonly number: number };

export type ParsedCard = {
  /** Rank as printed on the card: "A", "K", "Q", "J", "10" ... "2". */
  readonly rank: string;
  readonly suit: CardSuit;
  readonly red: boolean;
  /** Suit glyph with the text-presentation selector. */
  readonly glyph: string;
  /** Accessible name, for example "Queen of hearts". */
  readonly name: string;
};

const SUIT_GLYPH: Record<CardSuit, string> = { C: "♣︎", D: "♦︎", H: "♥︎", S: "♠︎" };
const SUIT_NAME: Record<CardSuit, string> = { C: "clubs", D: "diamonds", H: "hearts", S: "spades" };
const RANK_NAME: Record<string, string> = { A: "Ace", K: "King", Q: "Queen", J: "Jack" };

function isSuit(value: string): value is CardSuit {
  return value === "C" || value === "D" || value === "H" || value === "S";
}

/** Reads a card code; returns null for anything that is not a card (never guesses). */
export function parseCardCode(code: string): ParsedCard | null {
  const trimmed = code.trim().toUpperCase();
  if (trimmed.length < 2) return null;
  const suit = trimmed.slice(-1);
  let rank = trimmed.slice(0, -1);
  if (!isSuit(suit)) return null;
  if (rank === "T") rank = "10";
  if (!/^(A|K|Q|J|10|[2-9])$/.test(rank)) return null;
  return { rank, suit, red: suit === "H" || suit === "D", glyph: SUIT_GLYPH[suit], name: `${RANK_NAME[rank] ?? rank} of ${SUIT_NAME[suit]}` };
}

/** "Queen of hearts"; the raw code when it is not a card. */
export function cardName(code: CardCode): string {
  return parseCardCode(code)?.name ?? code;
}

const COLOUR_NAME: Record<HanabiColour, string> = { red: "Red", blue: "Blue", green: "Green", yellow: "Yellow", white: "White" };

export function hanabiColourName(colour: HanabiColour): string {
  return COLOUR_NAME[colour];
}

/** "Red 3". */
export function hanabiCardName(card: HanabiCard): string {
  return `${COLOUR_NAME[card.colour]} ${card.number}`;
}

const NUMBER_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** Small counts in words ("three"), larger ones as digits. */
export function countWord(n: number): string {
  return NUMBER_WORDS[n] ?? String(n);
}

/** "1 card", "7 cards". */
export function plural(n: number, singular: string, pluralForm = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}

/** Pip positions on a 3 x 3 die grid, indexed 0 to 8. */
export const DIE_PIPS: Record<number, readonly number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
