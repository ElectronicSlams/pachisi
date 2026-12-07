/*
 * eSlams Hold'em rules, as the platform plays them: four players, ante 1, 20 chips each reset every hand,
 * the fixed action menu, one raise per betting round, a cap of 32 actions, hands won as the score.
 * Pure functions, no React. The fixtures and tests replay hands through this module, and the real
 * sample hand must come out pot for pot and stack for stack (tests/apps-holdem.test.tsx).
 *
 * Observed from the sample hand and kept here on purpose: a player who raises or goes all-in acts
 * again once the others have answered, and a player with no chips left is asked to check. New
 * streets start with the next player after the last one to act. See docs/apps/holdem.md.
 */
import { cardName, parseCardCode, type CardCode } from "../../ui/boards/cards";

export type { CardCode };

/** Order of play, 1 to 4. The numeral is the only mark a player's position gets. */
export type HoldemOrder = 1 | 2 | 3 | 4;
export const HOLDEM_ORDERS: readonly HoldemOrder[] = [1, 2, 3, 4];

export type HoldemStreet = "preflop" | "flop" | "turn" | "river" | "showdown";
export const HOLDEM_STREET_NAMES: Readonly<Record<HoldemStreet, string>> = {
  preflop: "Pre-flop",
  flop: "Flop",
  turn: "Turn",
  river: "River",
  showdown: "Showdown",
};

/** The platform's action tokens, exactly as sent. */
export type HoldemToken = "check" | "call" | "fold" | "bet:2" | "bet:4" | "raise:4" | "all-in";
export const HOLDEM_MENU: readonly HoldemToken[] = ["check", "call", "fold", "bet:2", "bet:4", "raise:4", "all-in"];

export const HOLDEM_START_CHIPS = 20;
export const HOLDEM_ANTE = 1;
export const HOLDEM_ACTION_CAP = 32;

type Four<T> = readonly [T, T, T, T];

/** Everything public about a hand at one moment. Indexes 0 to 3 are orders 1 to 4. */
export type HoldemHandState = {
  readonly street: HoldemStreet;
  readonly board: readonly CardCode[];
  readonly pot: number;
  readonly stacks: Four<number>;
  /** Put in during this betting round (the ante counts pre-flop). */
  readonly committed: Four<number>;
  /** Put in over the whole hand. */
  readonly contributed: Four<number>;
  readonly folded: Four<boolean>;
  /** Index of the player to act; null when the hand is over. */
  readonly toAct: number | null;
  readonly raised: boolean;
  readonly betMade: boolean;
  readonly acted: Four<boolean>;
  readonly actions: number;
  /** The last token played, with who played it and the chips it moved. */
  readonly last: { readonly index: number; readonly token: HoldemToken; readonly amount: number } | null;
  readonly over: boolean;
  /** How the hand ended, once over. */
  readonly ending: "fold" | "showdown" | "cap" | null;
};

/** One hand as dealt: the hole cards for orders 1 to 4 and the five board cards in dealing order. */
export type HoldemDeal = {
  readonly hole: Four<readonly [CardCode, CardCode]>;
  readonly board: readonly [CardCode, CardCode, CardCode, CardCode, CardCode];
};

const four = <T,>(f: (i: number) => T): Four<T> => [f(0), f(1), f(2), f(3)] as const;

export function startHand(): HoldemHandState {
  const stack = HOLDEM_START_CHIPS - HOLDEM_ANTE;
  return {
    street: "preflop",
    board: [],
    pot: HOLDEM_ANTE * 4,
    stacks: four(() => stack),
    committed: four(() => HOLDEM_ANTE),
    contributed: four(() => HOLDEM_ANTE),
    folded: four(() => false),
    toAct: 0,
    raised: false,
    betMade: false,
    acted: four(() => false),
    actions: 0,
    last: null,
    over: false,
    ending: null,
  };
}

const maxCommitted = (state: HoldemHandState) => Math.max(...state.committed.filter((_, i) => !state.folded[i]));
/** Chips the player must put in to stay in. */
export function owedBy(state: HoldemHandState, index: number): number {
  return Math.max(0, maxCommitted(state) - (state.committed[index] ?? 0));
}

/** The legal tokens for the player to act, in menu order. Empty when the hand is over. */
export function legalTokens(state: HoldemHandState): HoldemToken[] {
  const i = state.toAct;
  if (i === null || state.over) return [];
  const stack = state.stacks[i] ?? 0;
  if (stack === 0) return ["check"];
  const owed = owedBy(state, i);
  const out: HoldemToken[] = [];
  if (owed === 0) {
    out.push("check");
    if (!state.betMade) {
      if (stack > 2) out.push("bet:2");
      if (stack > 4) out.push("bet:4");
    } else if (!state.raised && stack > 4) out.push("raise:4");
  } else {
    out.push("call", "fold");
    if (!state.raised && stack > owed + 4) out.push("raise:4");
  }
  out.push("all-in");
  return HOLDEM_MENU.filter((token) => out.includes(token));
}

/** Chips a token would move for the player to act. */
export function tokenAmount(state: HoldemHandState, token: HoldemToken, index = state.toAct ?? 0): number {
  const stack = state.stacks[index] ?? 0;
  const owed = owedBy(state, index);
  switch (token) {
    case "check": case "fold": return 0;
    case "call": return Math.min(owed, stack);
    case "bet:2": return 2;
    case "bet:4": return 4;
    case "raise:4": return Math.min(owed + 4, stack);
    case "all-in": return stack;
  }
}

const nextIn = (state: { readonly folded: Four<boolean> }, from: number): number | null => {
  for (let step = 1; step <= 4; step += 1) {
    const at = (from + step) % 4;
    if (!state.folded[at]) return at;
  }
  return null;
};

/** Plays one token. Throws if it is not legal: fixtures can only show legal hands. */
export function applyToken(state: HoldemHandState, token: HoldemToken, deal: HoldemDeal): HoldemHandState {
  const i = state.toAct;
  if (i === null || state.over) throw Error("The hand is over.");
  if (!legalTokens(state).includes(token)) throw Error(`${token} is not legal for order ${i + 1}: ${legalTokens(state).join(", ")}`);
  const amount = tokenAmount(state, token, i);
  const before = maxCommitted(state);
  const stacks = [...state.stacks];
  const committed = [...state.committed];
  const contributed = [...state.contributed];
  const folded = [...state.folded];
  let acted = [...state.acted];
  let { raised, betMade } = state;
  stacks[i]! -= amount;
  committed[i]! += amount;
  contributed[i]! += amount;
  if (token === "fold") folded[i] = true;
  if (token === "bet:2" || token === "bet:4") {
    betMade = true;
    acted = acted.map(() => false);
    acted[i] = true;
  } else if (token === "raise:4" || (token === "all-in" && committed[i]! > before)) {
    // The platform asks the raiser again once the others have answered (sample hand, actions 11 to 18).
    if (token === "raise:4") raised = true;
    betMade = true;
    acted = acted.map(() => false);
  } else {
    acted[i] = true;
  }
  const actions = state.actions + 1;
  const pot = contributed.reduce((sum, value) => sum + value, 0);
  const base = { ...state, stacks: four((n) => stacks[n]!), committed: four((n) => committed[n]!), contributed: four((n) => contributed[n]!), folded: four((n) => folded[n]!), acted: four((n) => acted[n]!), raised, betMade, actions, pot, last: { index: i, token, amount } };
  const inHand = folded.filter((value) => !value).length;
  if (inHand === 1) return { ...base, toAct: null, over: true, ending: "fold" };
  if (actions >= HOLDEM_ACTION_CAP) return { ...base, toAct: null, over: true, ending: "cap", street: "showdown" };
  const top = Math.max(...committed.filter((_, n) => !folded[n]));
  const closed = HOLDEM_ORDERS.every((_, n) => folded[n] || (acted[n] && (committed[n] === top || stacks[n] === 0)));
  if (!closed) return { ...base, toAct: nextIn(base, i) };
  const streets: HoldemStreet[] = ["preflop", "flop", "turn", "river", "showdown"];
  const street = streets[streets.indexOf(state.street) + 1] ?? "showdown";
  const board = street === "flop" ? deal.board.slice(0, 3) : street === "turn" ? deal.board.slice(0, 4) : street === "river" || street === "showdown" ? deal.board.slice(0, 5) : [];
  const fresh = { ...base, street, board, committed: four(() => 0), acted: four(() => false), raised: false, betMade: false };
  if (street === "showdown") return { ...fresh, toAct: null, over: true, ending: "showdown" };
  return { ...fresh, toAct: nextIn(base, i) };
}

/* Hand values. Names avoid the word the copy rules ban; categories are numbered best last. */

export type HandCategory = "high" | "pair" | "two-pair" | "three" | "straight" | "flush" | "full-house" | "four" | "straight-flush";
const CATEGORY_ORDER: readonly HandCategory[] = ["high", "pair", "two-pair", "three", "straight", "flush", "full-house", "four", "straight-flush"];

export type HandValue = {
  readonly category: HandCategory;
  /** Comparison key: category first, then the card values that break ties. */
  readonly key: readonly number[];
  /** The five cards that make the hand. */
  readonly cards: readonly CardCode[];
  /** "Full house, eights full of nines". */
  readonly name: string;
};

const VALUE: Record<string, number> = { "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9, "10": 10, J: 11, Q: 12, K: 13, A: 14 };
const ONE: Record<number, string> = { 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten", 11: "jack", 12: "queen", 13: "king", 14: "ace" };
const MANY: Record<number, string> = { 2: "twos", 3: "threes", 4: "fours", 5: "fives", 6: "sixes", 7: "sevens", 8: "eights", 9: "nines", 10: "tens", 11: "jacks", 12: "queens", 13: "kings", 14: "aces" };
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function cardValue(code: CardCode): { readonly value: number; readonly suit: string } {
  const parsed = parseCardCode(code);
  if (!parsed) throw Error(`Not a card: ${code}`);
  return { value: VALUE[parsed.rank]!, suit: parsed.suit };
}

function fiveValue(cards: readonly CardCode[]): HandValue {
  const parsed = cards.map(cardValue);
  const values = parsed.map((c) => c.value).sort((a, b) => b - a);
  const flush = parsed.every((c) => c.suit === parsed[0]!.suit);
  const distinct = [...new Set(values)];
  let straightHigh = 0;
  if (distinct.length === 5) {
    if (values[0]! - values[4]! === 4) straightHigh = values[0]!;
    else if (values.join() === "14,5,4,3,2") straightHigh = 5;
  }
  const counts = distinct.map((value) => ({ value, n: values.filter((v) => v === value).length })).sort((a, b) => b.n - a.n || b.value - a.value);
  const groups = counts.map((c) => c.value);
  const shape = counts.map((c) => c.n).join("");
  let category: HandCategory;
  let tie: number[];
  let name: string;
  if (straightHigh && flush) { category = "straight-flush"; tie = [straightHigh]; name = straightHigh === 14 ? "Straight flush, ace high" : `Straight flush, ${ONE[straightHigh]} high`; }
  else if (shape === "41") { category = "four"; tie = groups; name = `Four ${MANY[groups[0]!]}`; }
  else if (shape === "32") { category = "full-house"; tie = groups; name = `Full house, ${MANY[groups[0]!]} full of ${MANY[groups[1]!]}`; }
  else if (flush) { category = "flush"; tie = values; name = `Flush, ${ONE[values[0]!]} high`; }
  else if (straightHigh) { category = "straight"; tie = [straightHigh]; name = `Straight, ${ONE[straightHigh]} high`; }
  else if (shape === "311") { category = "three"; tie = groups; name = `Three ${MANY[groups[0]!]}`; }
  else if (shape === "221") { category = "two-pair"; tie = groups; name = `Two pair, ${MANY[groups[0]!]} and ${MANY[groups[1]!]}`; }
  else if (shape === "2111") { category = "pair"; tie = groups; name = `Pair of ${MANY[groups[0]!]}`; }
  else { category = "high"; tie = values; name = `${cap(ONE[values[0]!]!)} high`; }
  return { category, key: [CATEGORY_ORDER.indexOf(category), ...tie], cards, name };
}

export function compareValues(a: HandValue, b: HandValue): number {
  for (let i = 0; i < Math.max(a.key.length, b.key.length); i += 1) {
    const d = (a.key[i] ?? 0) - (b.key[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** The best hand from two hole cards and up to five board cards. With fewer than five cards, names what is there. */
export function bestHand(hole: readonly CardCode[], board: readonly CardCode[]): HandValue {
  const all = [...hole, ...board];
  if (all.length < 5) {
    const values = all.map((c) => cardValue(c).value).sort((a, b) => b - a);
    const pair = values.find((v, i) => values.indexOf(v) !== i);
    const name = pair ? `Pair of ${MANY[pair]}` : `${cap(ONE[values[0]!]!)} high`;
    return { category: pair ? "pair" : "high", key: [pair ? 1 : 0, pair ?? values[0]!], cards: all, name };
  }
  let best: HandValue | null = null;
  for (let a = 0; a < all.length; a += 1) for (let b = a + 1; b < all.length; b += 1) for (let c = b + 1; c < all.length; c += 1) for (let d = c + 1; d < all.length; d += 1) for (let e = d + 1; e < all.length; e += 1) {
    const value = fiveValue([all[a]!, all[b]!, all[c]!, all[d]!, all[e]!]);
    if (!best || compareValues(value, best) > 0) best = value;
  }
  return best!;
}

export type HoldemHandResult = {
  readonly ending: "fold" | "showdown" | "cap";
  /** Indexes of the winners: one, or several on an exact tie. */
  readonly winners: readonly number[];
  readonly pot: number;
  /** Chips each winner takes (the pot split equally; any odd chip is not shown). */
  readonly share: number;
  /** Hands-won score for this hand per player: 1 to a single winner, split equally on a tie. */
  readonly score: Four<number>;
  /** Hand values of the players still in at a showdown. */
  readonly values: readonly (HandValue | null)[];
};

/**
 * Who won a finished hand. Every player starts a hand with the same chips, so nobody can be all-in
 * for less than another player has put in, and a side pot cannot arise; there is one pot.
 */
export function handResult(state: HoldemHandState, deal: HoldemDeal): HoldemHandResult {
  if (!state.over || !state.ending) throw Error("The hand is not over.");
  const inHand = HOLDEM_ORDERS.map((_, i) => i).filter((i) => !state.folded[i]);
  const values = HOLDEM_ORDERS.map((_, i) => (state.ending !== "fold" && !state.folded[i] ? bestHand(deal.hole[i]!, deal.board) : null));
  let winners = inHand;
  if (state.ending !== "fold") {
    const best = inHand.reduce((top, i) => (compareValues(values[i]!, values[top]!) > 0 ? i : top), inHand[0]!);
    winners = inHand.filter((i) => compareValues(values[i]!, values[best]!) === 0);
  }
  const score = four((i) => (winners.includes(i) ? 1 / winners.length : 0));
  return { ending: state.ending, winners, pot: state.pot, share: Math.floor(state.pot / winners.length), score, values };
}

/** Replays a list of tokens from the deal. Returns every state, the first being the deal itself. */
export function playHand(deal: HoldemDeal, tokens: readonly HoldemToken[]): HoldemHandState[] {
  const states = [startHand()];
  for (const token of tokens) states.push(applyToken(states[states.length - 1]!, token, deal));
  return states;
}

/* Words. One label per action, used on the buttons, in the record, in statuses and in the replay. */

/** "Check", "Call 2", "Fold", "Bet 2", "Bet 4", "Raise by 4", "All-in 9". */
export function actionLabel(token: HoldemToken, amount: number): string {
  switch (token) {
    case "check": return "Check";
    case "call": return `Call ${amount}`;
    case "fold": return "Fold";
    case "bet:2": return "Bet 2";
    case "bet:4": return "Bet 4";
    case "raise:4": return "Raise by 4";
    case "all-in": return `All-in ${amount}`;
  }
}

/** A choice the person can make now, with its label and the chips it moves. */
export type HoldemChoice = { readonly token: HoldemToken; readonly label: string; readonly amount: number };

/**
 * The person's choices, in the one order the menu always uses: fold, check or call, bets or the raise,
 * all-in. When calling takes every chip, the call is the all-in and only the call is offered.
 */
export function choicesFor(state: HoldemHandState): HoldemChoice[] {
  const legal = legalTokens(state);
  const order: HoldemToken[] = ["fold", "check", "call", "bet:2", "bet:4", "raise:4", "all-in"];
  const callAll = legal.includes("call") && tokenAmount(state, "call") === (state.stacks[state.toAct ?? 0] ?? 0);
  return order
    .filter((token) => legal.includes(token) && !(token === "all-in" && callAll))
    .map((token) => ({ token, amount: tokenAmount(state, token), label: actionLabel(token, tokenAmount(state, token)) }));
}

/** Score as written: "1", "½", "1½", "0". */
export function scoreText(score: number): string {
  const whole = Math.floor(score + 1e-9);
  const rest = score - whole;
  const half = Math.abs(rest - 0.5) < 1e-9;
  const third = Math.abs(rest - 1 / 3) < 1e-9, twoThirds = Math.abs(rest - 2 / 3) < 1e-9, quarter = Math.abs(rest - 0.25) < 1e-9;
  const frac = half ? "½" : third ? "⅓" : twoThirds ? "⅔" : quarter ? "¼" : "";
  if (!frac) return String(Math.round(score * 100) / 100);
  return whole ? `${whole}${frac}` : frac;
}

/** Spoken names of the hole cards: "Jack of hearts and two of hearts". */
export function holeCardsName(cards: readonly CardCode[]): string {
  return cards.map(cardName).join(" and ").replace(/ and (\w)/u, (_, c: string) => ` and ${c.toLowerCase()}`);
}

/** "Plays first", "Plays second" and so on: the spoken form of a player's order numeral. */
export function orderSpoken(order: HoldemOrder): string {
  return ["Plays first", "Plays second", "Plays third", "Plays fourth"][order - 1]!;
}
