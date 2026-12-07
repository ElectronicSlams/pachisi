/* Type-level checks for the Hold'em view types, run by `pnpm typecheck`. Each line marked @ts-expect-error must stay an
   error: if one compiles, a play screen could be given another player's cards or a model's words, and typecheck fails.
   Nothing here is rendered or imported by the wall. */
import type {
  HoldemHandEndView, HoldemLiveView, HoldemPlayStep, HoldemPlayView, HoldemPlayerFacts, HoldemReplayView, HoldemStep, PlayProps, ResultProps,
} from "../../src/apps/holdem/index";

declare const replayView: HoldemReplayView;
declare const replayStep: HoldemStep;
declare const live: HoldemLiveView;
declare const handEnd: HoldemHandEndView;
declare const facts: HoldemPlayerFacts;

// @ts-expect-error A replay view (every player's cards) cannot be shown on the play screen.
export const playFromReplay: HoldemPlayView = replayView;
// @ts-expect-error A replay view cannot be the hand on the result screen.
export const resultFromReplay: ResultProps["hand"] = replayView;
// @ts-expect-error Replay steps carry words; the play screen's actions cannot.
export const stepsWithWords: PlayProps["steps"] = [replayStep];
// @ts-expect-error A hand in progress has no shown cards.
export const liveWithShown: HoldemLiveView = { ...live, shown: handEnd.shown };
// @ts-expect-error A player on a play view has no cards field.
export const playerWithCards: HoldemPlayerFacts = { ...facts, cards: ["AS", "AD"] };
// @ts-expect-error A play view has no words.
export const viewWithWords: HoldemPlayView = { ...live, words: "Raising with the nuts." };
// @ts-expect-error A play step has no words.
export const playStepWithWords: HoldemPlayStep = { ...replayStep, words: "Calling." };

/* What the play screen does accept: the live and hand-end views. */
export const playLive: PlayProps["view"] = live;
export const playHandEnd: PlayProps["view"] = handEnd;
