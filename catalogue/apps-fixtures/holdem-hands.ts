/* Hands for the Hold'em walls. The first is the real sample hand; the others are built for states the sample does not
   reach (everyone folds, an exact tie, the person all-in) and are played through the rules module, so every pot, stack
   and winner on the wall is what the rules give. Fictional players only on these. */
import type { HoldemDeal, HoldemToken } from "../../src/apps/holdem/rules";
import { SAMPLE_DEAL, SAMPLE_MOVES } from "./holdem-sample";

export type FixtureHand = { readonly id: string; readonly deal: HoldemDeal; readonly tokens: readonly HoldemToken[] };

/** The real sample hand, action for action. */
export const HAND_SAMPLE: FixtureHand = { id: "sample", deal: SAMPLE_DEAL, tokens: SAMPLE_MOVES.map((move) => move.token) };

/** Order 2 bets 4 before the flop and everyone else folds. */
export const HAND_FOLDS: FixtureHand = {
  id: "folds",
  deal: { hole: [["7C", "2D"], ["AS", "KS"], ["9D", "4S"], ["JC", "5H"]], board: ["QH", "8C", "3D", "6S", "TC"] },
  tokens: ["check", "bet:4", "fold", "fold", "fold"],
};

/** The board is a straight; orders 1 and 2 both play it and split the pot. */
export const HAND_SPLIT: FixtureHand = {
  id: "split",
  deal: { hole: [["2C", "3D"], ["2S", "4H"], ["KD", "QD"], ["AH", "3C"]], board: ["5C", "6D", "7H", "8S", "9C"] },
  tokens: ["check", "check", "check", "check", "bet:2", "call", "fold", "fold", "check", "check", "check", "check"],
};

/** Order 2 goes all-in on the flop, order 3 calls, the turn and river come out, order 2 wins with three aces. */
export const HAND_ALL_IN: FixtureHand = {
  id: "all-in",
  deal: { hole: [["7D", "2C"], ["AH", "AD"], ["KH", "7H"], ["9S", "4D"]], board: ["AC", "7S", "2D", "9H", "4C"] },
  tokens: ["check", "bet:2", "call", "fold", "fold", "all-in", "call", "check", "check", "check", "check", "check"],
};

/**
 * A model fails on the flop and is folded by the platform, and the hand plays on (being built; today a failure ends the
 * game with no result, and both are designed). Before the flop order 2 bets 2, order 3 calls and order 4 gives no action
 * (action 4, index 3) and is folded; order 1 calls. On the flop order 1 folds; order 2 wins at the showdown with three kings.
 */
export const HAND_FAILED: FixtureHand & { readonly failed: readonly number[] } = {
  id: "failed",
  deal: { hole: [["5C", "2D"], ["KH", "KC"], ["QS", "JS"], ["8H", "4C"]], board: ["KD", "7S", "2H", "9C", "3D"] },
  tokens: ["check", "bet:2", "call", "fold", "call", "bet:2", "call", "fold", "check", "check", "check", "check"],
  failed: [3],
};

/** A three-hand series: hands 1 to 3 in order. A six-hand series in progress has played the same three. */
export const SERIES_HANDS: readonly FixtureHand[] = [HAND_SAMPLE, HAND_FOLDS, HAND_SPLIT];
