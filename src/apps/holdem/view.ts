/*
 * From rules states to what a screen shows. Two view types, so a play screen cannot carry what it must not show:
 *
 * HoldemPlayView    public state plus the person's own two cards. During a hand (phase "live") it has no field for any
 *                   other player's cards and none for reasoning. At the end of a hand (phase "hand-end") it carries the
 *                   cards shown at a showdown, for players still in only (B3). Play and result screens take this type.
 * HoldemReplayView  after the whole game: every player's cards as recorded, folded hands included (B3). A card the
 *                   record does not hold is null and draws as a card not in the record. Only the replay takes this type.
 *
 * Steps follow the same split: HoldemPlayStep has no words; HoldemStep (replay) has the model's words.
 */
import type { CardCode } from "../../ui/boards/cards";
import {
  actionLabel, bestHand, handResult, HOLDEM_STREET_NAMES, playHand, scoreText,
  type HoldemDeal, type HoldemHandState, type HoldemOrder, type HoldemStreet, type HoldemToken,
} from "./rules";

/** The label of an action the platform played for a model that gave none. */
export const FAILED_ACTION_LABEL = "No action, folded";

/** What everyone can see about one player. No cards, no words. */
export type HoldemPlayerFacts = {
  readonly order: HoldemOrder;
  /** "You" for the person, the model's display name otherwise. */
  readonly name: string;
  readonly isYou: boolean;
  readonly stack: number;
  /** Put in during this betting round. */
  readonly committed: number;
  readonly folded: boolean;
  /** Folded because the model gave no action. */
  readonly failed: boolean;
  readonly allIn: boolean;
  readonly toAct: boolean;
  /** The player's last action in this betting round, as its label: "Call 4". */
  readonly lastAction?: string;
  readonly winner: boolean;
  /** Hands won so far in a series, as written ("1½"). */
  readonly won?: string;
  /** Never present on a play view: other players' cards do not exist there. */
  readonly cards?: never;
};

/** The person's own cards and the hand they make now. */
export type HoldemYourCards = { readonly order: HoldemOrder; readonly cards: readonly [CardCode, CardCode]; readonly handName: string };

/** A hand shown at a showdown: a player still in at the end. */
export type HoldemShownHand = { readonly order: HoldemOrder; readonly cards: readonly [CardCode, CardCode]; readonly handName: string; readonly best: readonly CardCode[] };

type PlayBase = {
  readonly street: HoldemStreet;
  readonly board: readonly CardCode[];
  readonly pot: number;
  readonly players: readonly HoldemPlayerFacts[];
  readonly you: HoldemYourCards;
  /** Never present: reasoning is for the replay. */
  readonly words?: never;
};

/** A hand in progress, as the person sees it. */
export type HoldemLiveView = PlayBase & { readonly phase: "live"; readonly shown?: never };

/** A finished hand, as the person sees it: who won and the cards shown at a showdown. */
export type HoldemHandEndView = PlayBase & {
  readonly phase: "hand-end";
  readonly ending: "fold" | "showdown" | "cap";
  readonly winners: readonly HoldemOrder[];
  /** Chips each winner takes. */
  readonly share: number;
  /** The winning five, at a showdown. */
  readonly best: readonly CardCode[];
  /** Hand name of the winners, at a showdown. */
  readonly winningHand?: string;
  /** Cards of the players still in at a showdown; empty when everyone else folded. */
  readonly shown: readonly HoldemShownHand[];
};

export type HoldemPlayView = HoldemLiveView | HoldemHandEndView;

/** One player in the replay: every card as recorded. */
export type HoldemReplayPlayer = Omit<HoldemPlayerFacts, "cards"> & {
  /** Two entries; null where the record does not hold the card. */
  readonly cards: readonly (CardCode | null)[];
  readonly best?: readonly CardCode[];
  readonly handName?: string;
};

export type HoldemReplayView = {
  readonly phase: "replay";
  readonly street: HoldemStreet;
  readonly board: readonly CardCode[];
  readonly pot: number;
  readonly players: readonly HoldemReplayPlayer[];
  readonly best: readonly CardCode[];
  readonly over: boolean;
};

export type ViewOptions = {
  /** Display names by order 1 to 4; the person's entry is ignored and shown as "You". */
  readonly names: readonly [string, string, string, string];
  /** The person's order. */
  readonly you: HoldemOrder;
  /** Hands won before this hand, by order, in a series. */
  readonly wonBefore?: readonly [number, number, number, number];
  /** Indexes (0-based) of the actions of this hand that were a model failing, folded by the platform. */
  readonly failed?: readonly number[];
};

type Facts = { readonly states: readonly HoldemHandState[]; readonly state: HoldemHandState; readonly players: readonly Omit<HoldemPlayerFacts, "cards">[] };

function factsAt(deal: HoldemDeal, tokens: readonly HoldemToken[], at: number, options: ViewOptions): Facts {
  const states = playHand(deal, tokens.slice(0, at));
  const state = states[states.length - 1]!;
  const result = state.over ? handResult(state, deal) : null;
  const failed = new Set(options.failed ?? []);
  const lastByPlayer = new Map<number, string>();
  const failedPlayers = new Set<number>();
  for (let k = 1; k < states.length; k += 1) {
    const now = states[k]!, before = states[k - 1]!;
    if (!now.last) continue;
    if (failed.has(k - 1)) failedPlayers.add(now.last.index);
    if (before.street !== state.street) { lastByPlayer.delete(now.last.index); continue; }
    lastByPlayer.set(now.last.index, failed.has(k - 1) ? FAILED_ACTION_LABEL : actionLabel(now.last.token, now.last.amount));
  }
  const players = ([1, 2, 3, 4] as const).map((order) => {
    const i = order - 1;
    const isYou = options.you === order;
    const folded = state.folded[i]!;
    return {
      order,
      name: isYou ? "You" : options.names[i]!,
      isYou,
      stack: state.stacks[i]!,
      committed: state.committed[i]!,
      folded,
      failed: failedPlayers.has(i),
      allIn: !folded && state.stacks[i] === 0,
      toAct: state.toAct === i,
      lastAction: lastByPlayer.get(i),
      winner: result?.winners.includes(i) ?? false,
      won: options.wonBefore ? scoreText(options.wonBefore[i]! + (result?.score[i] ?? 0)) : undefined,
    };
  });
  return { states, state, players };
}

const streetOf = (state: HoldemHandState): HoldemStreet => (state.over && state.ending !== "fold" ? "showdown" : state.street);

/**
 * The play view after `at` actions of a hand (0 is the deal). It reads the deal to compute the person's hand and,
 * once the hand is over, the showdown; what it returns holds only the person's cards, the board and shown hands.
 */
export function playViewAt(deal: HoldemDeal, tokens: readonly HoldemToken[], at: number, options: ViewOptions): HoldemPlayView {
  const { state, players } = factsAt(deal, tokens, at, options);
  const own = deal.hole[options.you - 1]!;
  const you: HoldemYourCards = { order: options.you, cards: [own[0], own[1]], handName: bestHand(own, state.board).name };
  const base = { street: streetOf(state), board: [...state.board], pot: state.pot, players, you };
  if (!state.over) return { ...base, phase: "live" };
  const result = handResult(state, deal);
  const showdown = result.ending !== "fold";
  const best = showdown ? result.winners.flatMap((i) => result.values[i]?.cards ?? []) : [];
  const shown: HoldemShownHand[] = showdown
    ? players.filter((p) => !p.folded).map((p) => {
      const hole = deal.hole[p.order - 1]!;
      return { order: p.order, cards: [hole[0], hole[1]], handName: result.values[p.order - 1]!.name, best: hole.filter((c) => best.includes(c)) };
    })
    : [];
  return {
    ...base,
    phase: "hand-end",
    ending: result.ending,
    winners: result.winners.map((i) => (i + 1) as HoldemOrder),
    share: result.share,
    best,
    winningHand: showdown ? result.values[result.winners[0]!]?.name : undefined,
    shown,
  };
}

/**
 * The replay view after `at` actions of a hand: every player's cards. Cards in `unrecorded` (assumed by the fixtures, not
 * in the record or the model's own words) are null, so they draw as cards not in the record.
 */
export function replayViewAt(deal: HoldemDeal, tokens: readonly HoldemToken[], at: number, options: ViewOptions & { readonly unrecorded?: readonly CardCode[] }): HoldemReplayView {
  const { state, players } = factsAt(deal, tokens, at, options);
  const hidden = new Set(options.unrecorded ?? []);
  const result = state.over ? handResult(state, deal) : null;
  const showdown = !!result && result.ending !== "fold";
  const best = showdown ? result!.winners.flatMap((i) => result!.values[i]?.cards ?? []) : [];
  return {
    phase: "replay",
    street: streetOf(state),
    board: [...state.board],
    pot: state.pot,
    best,
    over: state.over,
    players: players.map((p) => {
      const hole = deal.hole[p.order - 1]!;
      const value = showdown && !p.folded ? result!.values[p.order - 1] : null;
      return {
        ...p,
        cards: hole.map((card) => (hidden.has(card) ? null : card)),
        best: p.winner && showdown ? hole.filter((c) => best.includes(c) && !hidden.has(c)) : undefined,
        handName: value?.name,
      };
    }),
  };
}

/* Steps: one per action, grouped by hand and street. */

/** An action as the play screens record it. No words. */
export type HoldemPlayStep = {
  /** 1-based position across the whole game. */
  readonly index: number;
  readonly hand: number;
  readonly street: HoldemStreet;
  readonly order: HoldemOrder;
  readonly who: string;
  readonly label: string;
  readonly isYou: boolean;
  readonly failed: boolean;
  /** Never present on a play step: words are for the replay. */
  readonly words?: never;
};

/** An action in the replay, with the model's own words. */
export type HoldemStep = Omit<HoldemPlayStep, "words"> & {
  /** The model's own words for this action, verbatim; null when none were recorded; undefined for the person. */
  readonly words?: string | null;
};

type StepHand = { readonly deal: HoldemDeal; readonly tokens: readonly HoldemToken[]; readonly failed?: readonly number[] };

function stepsBase(hands: readonly StepHand[], names: ViewOptions["names"], you: HoldemOrder, add: (hand: number, k: number, isYou: boolean, failed: boolean) => Partial<HoldemStep>): HoldemStep[] {
  const out: HoldemStep[] = [];
  hands.forEach((hand, h) => {
    const states = playHand(hand.deal, hand.tokens);
    const failed = new Set(hand.failed ?? []);
    hand.tokens.forEach((_, k) => {
      const before = states[k]!, after = states[k + 1]!;
      const index = after.last!.index;
      const order = (index + 1) as HoldemOrder;
      const isYou = you === order;
      const fail = failed.has(k);
      out.push({
        index: out.length + 1,
        hand: h + 1,
        street: before.street,
        order,
        who: isYou ? "You" : names[index]!,
        label: fail ? FAILED_ACTION_LABEL : actionLabel(after.last!.token, after.last!.amount),
        isYou,
        failed: fail,
        ...add(h, k, isYou, fail),
      });
    });
  });
  return out;
}

/** Every action so far, for the play screen's record. Carries no words. */
export function playStepsOf(hands: readonly StepHand[], names: ViewOptions["names"], you: HoldemOrder): HoldemPlayStep[] {
  return stepsBase(hands, names, you, () => ({})).map(({ words: _words, ...step }) => step);
}

/** Every action of a finished game, for the replay. `words[k]` is the model's text for action k of that hand. */
export function stepsOf(hands: readonly (StepHand & { readonly words?: readonly (string | null)[] })[], names: ViewOptions["names"], you: HoldemOrder): HoldemStep[] {
  return stepsBase(hands, names, you, (h, k, isYou, failed) => ({ words: isYou ? undefined : failed ? null : (hands[h]!.words?.[k] ?? null) }));
}

/**
 * The one spoken form of a step, used for the strip, the record cells and the step header:
 * "Flop, GPT-5.4: Raise by 4", with the hand first in a series ("Hand 2, Flop, You: Bet 4").
 */
export function stepSpoken(step: Pick<HoldemPlayStep, "hand" | "street" | "who" | "label">, series: boolean): string {
  return `${series ? `Hand ${step.hand}, ` : ""}${HOLDEM_STREET_NAMES[step.street]}, ${step.who}: ${step.label}`;
}

/**
 * Names in a sentence, the person first and lower case: "Atlas 2", "you and Atlas 2", "you, Atlas 2 and Orion".
 * `start` capitalises the first word when the list opens the sentence.
 */
export function playerList(names: readonly string[], start = false): string {
  const people = [...names.filter((name) => name === "You"), ...names.filter((name) => name !== "You")];
  const words = people.map((name, index) => (name === "You" ? (start && index === 0 ? "You" : "you") : name));
  return words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

/**
 * The end of a hand in two facts: who took the pot, and how. "Orion won the pot of 58." "Full house, eights full of nines."
 * A fold ending names no hand.
 */
export function handEndLines(view: HoldemHandEndView): { readonly sentence: string; readonly detail: string } {
  const winners = view.winners.map((order) => view.players[order - 1]!);
  const sentence = winners.length > 1
    ? `Split pot: ${playerList(winners.map((p) => p.name))}, ${view.share} each.`
    : `${winners[0]!.name} won the pot of ${view.pot}.`;
  const detail = view.ending === "fold" ? "Everyone else folded." : `${view.winningHand ?? ""}.`;
  return { sentence, detail };
}

/**
 * Names that tell repeated names apart by order: two players both called "GPT-5.4" become "GPT-5.4, first" and
 * "GPT-5.4, third". Names that appear once are unchanged.
 */
export function distinctNames(names: readonly [string, string, string, string]): [string, string, string, string] {
  const ordinal = ["first", "second", "third", "fourth"];
  return names.map((name, i) => (names.filter((n) => n === name).length > 1 ? `${name}, ${ordinal[i]}` : name)) as [string, string, string, string];
}
