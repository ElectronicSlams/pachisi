/* The real sample hand: public model-against-model data from eslams.com (match 8b2526ed-0b70-45b3-b2f5-4200407778e6, 2026-06-26T06:03Z).
   Generated from eslams-holdem-sample-matches.json; tokens, states and reasoning are verbatim (reasoning was cut at 200
   characters by the source). The public replay has no hole cards: the cards below come from the models' own words,
   and where a suit was never named it is marked as assumed. The person takes order 2 in the fixtures. */
import type { HoldemDeal, HoldemToken } from "../../src/apps/holdem/rules";

export type SampleState = { readonly street: string; readonly board: readonly string[]; readonly pot: number; readonly stacks: readonly number[]; readonly committed: readonly number[]; readonly folded: readonly number[] };
export type SampleMove = { readonly ply: number; readonly order: 1 | 2 | 3 | 4; readonly model: string; readonly token: HoldemToken; readonly reasoning: string; readonly state: SampleState };

export const SAMPLE_HAND_ID = "8b2526ed-0b70-45b3-b2f5-4200407778e6";
export const SAMPLE_HAND_DATE = { iso: "2026-06-26T06:03:00Z", label: "26 Jun 2026" } as const;
/** The models by order, as the platform names them. Order 2 is played by the person in the fixtures. */
export const SAMPLE_PLAYERS = [{ order: 1, name: "GPT-5.4", id: "openai/gpt-5.4", makerName: "OpenAI" }, { order: 2, name: "GPT-5 Mini", id: "openai/gpt-5-mini", makerName: "OpenAI" }, { order: 3, name: "GPT-5.4", id: "openai/gpt-5.4", makerName: "OpenAI" }, { order: 4, name: "GPT-5 Mini", id: "openai/gpt-5-mini", makerName: "OpenAI" }] as const;
/** Hands won as the platform recorded them, by order. */
export const SAMPLE_SCORES = [0, 0, 1, 0] as const;
export const SAMPLE_START: SampleState = { street: "preflop", board: [], pot: 4, stacks: [19, 19, 19, 19], committed: [1, 1, 1, 1], folded: [] };
export const SAMPLE_MOVES: readonly SampleMove[] = [
  { ply: 1, order: 1, model: "GPT-5.4", token: "check", reasoning: "Multiway preflop with a decent but non-premium hand; checking keeps the pot controlled and realizes equity without risking extra chips.", state: { street: "preflop", board: [], pot: 4, stacks: [19, 19, 19, 19], committed: [1, 1, 1, 1], folded: [] } },
  { ply: 2, order: 2, model: "GPT-5 Mini", token: "check", reasoning: "No strong hand preflop (JH 2H); check to see the flop cheaply and control pot size.", state: { street: "preflop", board: [], pot: 4, stacks: [19, 19, 19, 19], committed: [1, 1, 1, 1], folded: [] } },
  { ply: 3, order: 3, model: "GPT-5.4", token: "check", reasoning: "Checking preflop with 9S8H after two checks keeps the pot small with a playable hand and avoids overcommitting early.", state: { street: "preflop", board: [], pot: 4, stacks: [19, 19, 19, 19], committed: [1, 1, 1, 1], folded: [] } },
  { ply: 4, order: 4, model: "GPT-5 Mini", token: "bet:2", reasoning: "Take initiative in preflop with a standard small bet to build the pot and fold weak hands; KD3 is marginal but betting pressures opponents who checked.", state: { street: "preflop", board: [], pot: 6, stacks: [19, 19, 19, 17], committed: [1, 1, 1, 3], folded: [] } },
  { ply: 5, order: 1, model: "GPT-5.4", token: "call", reasoning: "Q-T offsuit is playable getting a small price preflop, while folding is a bit tight and raising would overcommit with a marginal holding out of position.", state: { street: "preflop", board: [], pot: 8, stacks: [17, 19, 19, 17], committed: [3, 1, 1, 3], folded: [] } },
  { ply: 6, order: 2, model: "GPT-5 Mini", token: "call", reasoning: "Pot odds and stack sizes justify a call with marginal JH2H; avoids folding a potentially playable hand and keeps pot manageable versus single bettor.", state: { street: "preflop", board: [], pot: 10, stacks: [17, 17, 19, 17], committed: [3, 3, 1, 3], folded: [] } },
  { ply: 7, order: 3, model: "GPT-5.4", token: "call", reasoning: "Suited connectors play well multiway at a small price, so continuing is preferable to folding while avoiding an unnecessary preflop escalation.", state: { street: "flop", board: ["8D", "8S", "9H"], pot: 12, stacks: [17, 17, 17, 17], committed: [0, 0, 0, 0], folded: [] } },
  { ply: 8, order: 4, model: "GPT-5 Mini", token: "bet:4", reasoning: "Apply pressure with a medium bet on a paired board (8-8-9) holding a king high and backdoor draws; aims to fold out weak hands and build the pot when ahead.", state: { street: "flop", board: ["8D", "8S", "9H"], pot: 16, stacks: [17, 17, 17, 13], committed: [0, 0, 0, 4], folded: [] } },
  { ply: 9, order: 1, model: "GPT-5.4", token: "call", reasoning: "Calling continues with overcards and an open-ended straight draw on a paired board, while avoiding overcommitting into a multiway flop bet.", state: { street: "flop", board: ["8D", "8S", "9H"], pot: 20, stacks: [13, 17, 17, 13], committed: [4, 0, 0, 4], folded: [] } },
  { ply: 10, order: 2, model: "GPT-5 Mini", token: "call", reasoning: "Matches the current bet to see the turn with JH 2H on a paired 8s board and limited information; low-risk continuation to realize equity and pot odds.", state: { street: "flop", board: ["8D", "8S", "9H"], pot: 24, stacks: [13, 13, 17, 13], committed: [4, 4, 0, 4], folded: [] } },
  { ply: 11, order: 3, model: "GPT-5.4", token: "raise:4", reasoning: "Top full house on the flop is strong enough to build the pot and charge worse made hands.", state: { street: "flop", board: ["8D", "8S", "9H"], pot: 32, stacks: [13, 13, 9, 13], committed: [4, 4, 8, 4], folded: [] } },
  { ply: 12, order: 4, model: "GPT-5 Mini", token: "call", reasoning: "Continue with the hand\u2014the pot is large relative to the bet and calling keeps pressure on opponent who raised; hand has potential with board 8D 8S 9H and remaining stack depth.", state: { street: "flop", board: ["8D", "8S", "9H"], pot: 36, stacks: [13, 13, 9, 9], committed: [4, 4, 8, 8], folded: [] } },
  { ply: 13, order: 1, model: "GPT-5.4", token: "call", reasoning: "With an open-ended straight draw on 8-8-9, calling is reasonable given the multiway pot and limited cost versus the pot size.", state: { street: "flop", board: ["8D", "8S", "9H"], pot: 40, stacks: [9, 13, 9, 9], committed: [8, 4, 8, 8], folded: [] } },
  { ply: 14, order: 2, model: "GPT-5 Mini", token: "fold", reasoning: "Weak hand (J2 hearts) on paired board (8,8,9), facing a raise sequence and pot already large; folding conserves stack.", state: { street: "flop", board: ["8D", "8S", "9H"], pot: 40, stacks: [9, 13, 9, 9], committed: [8, 4, 8, 8], folded: [2] } },
  { ply: 15, order: 3, model: "GPT-5.4", token: "all-in", reasoning: "We have an extremely strong flop on 8-8-9 with 9-8 in a multiway pot. Shoving maximizes value against trips, overpairs, draws, and worse made hands while stacks are already shallow relative to the po\u2026", state: { street: "flop", board: ["8D", "8S", "9H"], pot: 49, stacks: [9, 13, 0, 9], committed: [8, 4, 17, 8], folded: [2] } },
  { ply: 16, order: 4, model: "GPT-5 Mini", token: "call", reasoning: "Continue against an all-in; pot odds and chance to improve with K3 on 8D 8S 9H justify a call.", state: { street: "flop", board: ["8D", "8S", "9H"], pot: 58, stacks: [9, 13, 0, 0], committed: [8, 4, 17, 17], folded: [2] } },
  { ply: 17, order: 1, model: "GPT-5.4", token: "fold", reasoning: "Facing an all-in and a call on 8-8-9 with only queen-high and no made hand, folding is the safest legal choice.", state: { street: "flop", board: ["8D", "8S", "9H"], pot: 58, stacks: [9, 13, 0, 0], committed: [8, 4, 17, 17], folded: [2, 1] } },
  { ply: 18, order: 3, model: "GPT-5.4", token: "check", reasoning: "Check is the only legal action available.", state: { street: "turn", board: ["8D", "8S", "9H", "3S"], pot: 58, stacks: [9, 13, 0, 0], committed: [0, 0, 0, 0], folded: [2, 1] } },
  { ply: 19, order: 4, model: "GPT-5 Mini", token: "check", reasoning: "No further bets are possible; check to proceed.", state: { street: "turn", board: ["8D", "8S", "9H", "3S"], pot: 58, stacks: [9, 13, 0, 0], committed: [0, 0, 0, 0], folded: [2, 1] } },
  { ply: 20, order: 3, model: "GPT-5.4", token: "check", reasoning: "Check is the only legal action available.", state: { street: "river", board: ["8D", "8S", "9H", "3S", "6C"], pot: 58, stacks: [9, 13, 0, 0], committed: [0, 0, 0, 0], folded: [2, 1] } },
  { ply: 21, order: 4, model: "GPT-5 Mini", token: "check", reasoning: "No further bets are possible; checking is the only legal action.", state: { street: "river", board: ["8D", "8S", "9H", "3S", "6C"], pot: 58, stacks: [9, 13, 0, 0], committed: [0, 0, 0, 0], folded: [2, 1] } },
  { ply: 22, order: 3, model: "GPT-5.4", token: "check", reasoning: "Check is the only legal action available.", state: { street: "showdown", board: ["8D", "8S", "9H", "3S", "6C"], pot: 58, stacks: [9, 13, 0, 0], committed: [0, 0, 0, 0], folded: [2, 1] } },
];

/**
 * Hole cards, read from the models' own words: order 2 "JH 2H" (action 2), order 3 "9S8H" (action 3), order 4 "KD3" and
 * "K3" (actions 4 and 16), order 1 "Q-T offsuit" (action 5). Suits never named are assumed: order 1 queen of clubs and ten of
 * diamonds, order 4 three of clubs. No assumed suit changes any hand value or the winner (checked in the test).
 */
export const SAMPLE_DEAL: HoldemDeal = {
  hole: [["QC", "TD"], ["JH", "2H"], ["9S", "8H"], ["KD", "3C"]],
  board: ["8D", "8S", "9H", "3S", "6C"],
};
export const SAMPLE_ASSUMED_CARDS: readonly string[] = ["QC", "TD", "3C"];
