/* Fixtures for src/apps/holdem/. Owned by the holdem agent. One screenFixtures(screen, states) entry per registered screen.
   Every hand shown is played through the rules module: the real sample hand (holdem-sample.ts) and built hands
   (holdem-hands.ts). The real hand's public data has no hole cards and some suits were never named, so its deal holds
   assumed cards. Rule: any deal with an assumed card uses the kit's fictional models and no real date. The one exception
   is the replay of the real hand, which keeps the real names, the real date, the real actions and words, and draws only
   cards that are in the record or in the models' own words (assumed cards draw as "Card not known").
   The person plays order 2 throughout. */
import type { AppDate, AppModel } from "../../src/apps/kit/types";
import { shareSentence } from "../../src/apps/kit/copy";
import {
  GAME_NAME, choicesFor, gamesScreen, handEndLines, homeScreen, modelScreen, namesList, notificationsScreen, opponentsScreen, playHand,
  playScreen, playStepsOf, playViewAt, replayScreen, replayViewAt, resultScreen, rulesScreen, scoreText, settingsScreen, setupScreen,
  shareScreen, signInCodeScreen, signInScreen, stepsOf, handsText, wakingScreen, welcomeScreen,
  type CardCode, type HoldemHandEndView, type HoldemStep, type PlayMoment, type PlayProps, type ReplayProps, type ShareHand, type ViewOptions,
} from "../../src/apps/holdem/index";
import { HAND_ALL_IN, HAND_FAILED, HAND_FOLDS, HAND_SAMPLE, HAND_SPLIT, SERIES_HANDS, type FixtureHand } from "./holdem-hands";
import { SAMPLE_ASSUMED_CARDS, SAMPLE_DEAL, SAMPLE_HAND_DATE, SAMPLE_MOVES, SAMPLE_PLAYERS } from "./holdem-sample";
import { SAMPLE_DATES, SAMPLE_MODELS, screenFixtures, type FixtureSet } from "./types";

const m = SAMPLE_MODELS;
const YOU = 2 as const;
const HANDLE = "steady-river-412";

/** Fictional opponents by order: Atlas 2 plays first, Orion third, the long-named Lyra fourth. */
const OPPONENTS: readonly AppModel[] = [m.atlas, m.orion, m.lyra];
export const FICTIONAL_NAMES: ViewOptions["names"] = ["Atlas 2", "You", "Orion", m.lyra.name];
/** The real players of the sample hand, by order, as the platform names them. Only the real replay uses them. */
export const REAL_NAMES = SAMPLE_PLAYERS.map((p) => p.name) as unknown as ViewOptions["names"];

const failedOf = (hand: FixtureHand): readonly number[] | undefined => ("failed" in hand ? (hand as { readonly failed: readonly number[] }).failed : undefined);
const options = (hand: FixtureHand, wonBefore?: ViewOptions["wonBefore"], names: ViewOptions["names"] = FICTIONAL_NAMES): ViewOptions => ({ names, you: YOU, wonBefore, failed: failedOf(hand) });

/** Hands won after the given hands, by order. */
function wonAfter(hands: readonly FixtureHand[]): [number, number, number, number] {
  const won: [number, number, number, number] = [0, 0, 0, 0];
  for (const hand of hands) {
    const view = playViewAt(hand.deal, hand.tokens, hand.tokens.length, options(hand));
    if (view.phase !== "hand-end") continue;
    for (const order of view.winners) won[order - 1] += 1 / view.winners.length;
  }
  return won;
}

type PlayInput = { readonly hand: FixtureHand; readonly at: number; readonly moment?: "auto" | PlayMoment; readonly seconds?: number; readonly series?: { readonly number: number; readonly of: number; readonly before: readonly FixtureHand[] } } & Partial<Omit<PlayProps, "view" | "moment" | "hand">>;

/** Props for the play screen after `at` actions of a fictional hand, with the status the rules give. */
export function playAt({ hand, at, moment = "auto", seconds = 4, series, ...rest }: PlayInput): PlayProps {
  const states = playHand(hand.deal, hand.tokens.slice(0, at));
  const state = states[states.length - 1]!;
  const view = playViewAt(hand.deal, hand.tokens, at, options(hand, series ? wonAfter(series.before) : undefined));
  const steps = playStepsOf([{ deal: hand.deal, tokens: hand.tokens.slice(0, at), failed: failedOf(hand) }], FICTIONAL_NAMES, YOU);
  const lastStep = steps[steps.length - 1];
  const last = lastStep && !lastStep.isYou ? { who: lastStep.who, label: lastStep.label } : undefined;
  let resolved: PlayMoment;
  if (moment !== "auto") resolved = moment;
  else if (state.over) resolved = { kind: "hand-end" };
  else if (state.toAct === YOU - 1) resolved = { kind: "your-action", choices: choicesFor(state), last };
  else resolved = { kind: "waiting", who: view.players[state.toAct!]!.name, seconds, last };
  return { hand: series ? { number: series.number, of: series.of } : undefined, view, moment: resolved, steps, ...rest };
}

/* The replay of the real hand: real names, date, actions and words; only stated cards drawn. */
const realHands = [{ deal: SAMPLE_DEAL, tokens: HAND_SAMPLE.tokens, words: SAMPLE_MOVES.map((move) => move.reasoning) }];
export const REAL_STEPS: readonly HoldemStep[] = stepsOf(realHands, REAL_NAMES, YOU);

/* Fictional words for the built hands' replays (written for the catalogue, about these deals). */
const FAILED_WORDS: readonly (string | null)[] = [
  "Five high with a two. Checking costs nothing here and keeps me in for the flop.",
  null,
  "Queen and jack of spades call 2 happily; a lot of flops help this hand.",
  null,
  "Calling 2 more with five-two because the pot is already 9. Probably a mistake I will regret on the flop.",
  null,
  "Two spades on the board would make this easy. One does not. Calling once to see the turn.",
  "Missed everything. Folding before this costs more.",
  null,
  "Nothing improved. Checking down.",
  null,
  "Checking. A bet here only gets called by a king.",
];

/* A three-hand series against the fictional models: nothing recorded, so every model action has no words. */
const fictionalSeries = SERIES_HANDS.map((hand) => ({ deal: hand.deal, tokens: hand.tokens }));
export const FICTIONAL_STEPS: readonly HoldemStep[] = stepsOf(fictionalSeries, FICTIONAL_NAMES, YOU);
export const FAILED_STEPS: readonly HoldemStep[] = stepsOf([{ deal: HAND_FAILED.deal, tokens: HAND_FAILED.tokens, failed: HAND_FAILED.failed, words: FAILED_WORDS }], FICTIONAL_NAMES, YOU);

function replayAt(hands: readonly FixtureHand[], steps: readonly HoldemStep[], index: number, names: ViewOptions["names"], unrecorded?: readonly CardCode[]) {
  const step = index > 0 ? steps[index - 1]! : undefined;
  const handIndex = step ? step.hand - 1 : 0;
  const before = steps.filter((s) => s.hand - 1 < handIndex).length;
  const hand = hands[handIndex]!;
  return replayViewAt(hand.deal, hand.tokens, index - before, { ...options(hand, undefined, names), unrecorded });
}
type ReplayExtra = Partial<Pick<ReplayProps, "show" | "sheet" | "playing" | "expanded">>;
const realReplay = (index: number, extra: ReplayExtra = {}): ReplayProps => ({
  title: GAME_NAME, date: SAMPLE_HAND_DATE.label,
  steps: REAL_STEPS, index, view: replayAt([HAND_SAMPLE], REAL_STEPS, index, REAL_NAMES, SAMPLE_ASSUMED_CARDS as readonly CardCode[]), ...extra,
});
const fictionalTitle = GAME_NAME;
const seriesReplay = (index: number, extra: ReplayExtra = {}): ReplayProps => ({
  title: fictionalTitle, date: SAMPLE_DATES.recent.label, steps: FICTIONAL_STEPS, index, view: replayAt(SERIES_HANDS, FICTIONAL_STEPS, index, FICTIONAL_NAMES), ...extra,
});
const failedReplay = (index: number, extra: ReplayExtra = {}): ReplayProps => ({
  title: fictionalTitle, date: SAMPLE_DATES.older.label, steps: FAILED_STEPS, index, view: replayAt([HAND_FAILED], FAILED_STEPS, index, FICTIONAL_NAMES), ...extra,
});

/* Finished hands (fictional names), for the first screens, results and the share image. */
const endOf = (hand: FixtureHand) => playViewAt(hand.deal, hand.tokens, hand.tokens.length, options(hand)) as HoldemHandEndView;
const sampleEnd = endOf(HAND_SAMPLE);
const allInEnd = endOf(HAND_ALL_IN);
const splitEnd = endOf(HAND_SPLIT);
const foldsEnd = endOf(HAND_FOLDS);
/** The opening hand: the board and the winner's two cards, both named by the model in its own words. No names, no words. */
const SHOWCASE = { board: sampleEnd.board, hole: SAMPLE_DEAL.hole[2], best: sampleEnd.best };
const seriesWon = wonAfter(SERIES_HANDS);
const top = Math.max(...seriesWon);

type Outcome = "won" | "lost" | "drawn" | "no-result" | "your-move" | "their-move";
/** One detail form: a game in progress says the hand it is on; a finished game says its length. */
const game = (outcome: Outcome, hands: number, date: AppDate = SAMPLE_DATES.recent, offline = false, at = 1) => ({
  opponents: OPPONENTS, outcome, detail: outcome === "your-move" || outcome === "their-move" ? `Hand ${at} of ${hands}` : handsText(hands), date, offline,
});
const six = (number: number, before: readonly FixtureHand[]) => ({ number, of: 6, before });
const showdownEnding = (view: HoldemHandEndView) => `Showdown, ${handEndLines(view).detail.charAt(0).toLowerCase()}${handEndLines(view).detail.slice(1)}`;

/* Share images: fictional players, so the hands may hold assumed cards. */
const shareHand = (view: HoldemHandEndView, names: Readonly<Record<number, string>>): ShareHand => ({
  board: view.board,
  best: view.best,
  hands: view.shown.filter((hand) => view.winners.includes(hand.order) || hand.order === YOU).map((hand) => ({ owner: names[hand.order] ?? "", cards: hand.cards })),
});
const SHARE_NAMES: Readonly<Record<number, string>> = { 1: "Atlas 2", 2: HANDLE, 3: "Orion", 4: m.lyra.name };
const ORION_WORDS = "Eights full of nines. Only nines in the hole beat it, so I am raising to build the pot.";

export const holdemFixtures: FixtureSet = [
  screenFixtures(welcomeScreen, [
    { id: "start", label: "Signed out: a finished hand", props: { showcase: SHOWCASE } },
    { id: "offline", label: "Offline", props: { showcase: SHOWCASE, offline: true } },
  ]),
  screenFixtures(signInScreen, [
    { id: "methods", label: "Email, Google, GitHub", props: { email: "" } },
    { id: "iphone", label: "On iPhone: Apple first", props: { email: "", providers: ["apple", "google", "github"] } },
    { id: "email-error", label: "Email not valid", props: { email: "you@example", error: "email" } },
    { id: "too-many", label: "Too many tries", props: { email: "you@example.com", error: "too-many" } },
    { id: "provider", label: "Google did not finish", props: { email: "", error: "provider", failedProvider: "Google" } },
  ]),
  screenFixtures(signInCodeScreen, [
    { id: "code", label: "Code from email, half typed", props: { mode: "email", code: "482", email: "you@example.com" } },
    { id: "code-wait", label: "Code sent, new code in 42 seconds", props: { mode: "email", code: "", email: "you@example.com", resendIn: 42 } },
    { id: "code-error", label: "Code wrong", props: { mode: "email", code: "482913", email: "you@example.com", error: true } },
    { id: "authenticator", label: "Authenticator code", props: { mode: "authenticator", code: "" } },
    { id: "too-many", label: "Too many tries", props: { mode: "authenticator", code: "000000", error: "too-many" } },
  ]),
  screenFixtures(setupScreen, [
    { id: "fresh", label: "Handle offered, visibility not chosen", props: { handle: HANDLE, visibility: null } },
    { id: "taken", label: "Handle taken", props: { handle: "quiet-river", handleError: "That handle is taken.", visibility: "everyone" } },
    { id: "visibility-error", label: "Visibility not chosen, after Save", props: { handle: HANDLE, visibility: null, visibilityError: true } },
    { id: "chosen", label: "Visibility chosen", props: { handle: HANDLE, visibility: "only-you" } },
  ]),
  screenFixtures(homeScreen, [
    { id: "your-action", label: "Game in progress, your action", props: { showcase: SHOWCASE, resume: { opponents: OPPONENTS, outcome: "your-move", hand: 4, of: 6, date: SAMPLE_DATES.today } } },
    { id: "their-action", label: "Game in progress, their action", props: { showcase: SHOWCASE, resume: { opponents: OPPONENTS, outcome: "their-move", hand: 1, of: 1, date: SAMPLE_DATES.today } } },
    { id: "nothing-yet", label: "Nothing yet", props: { showcase: SHOWCASE } },
    { id: "offline", label: "Offline", props: { showcase: SHOWCASE, connection: "offline", resume: { opponents: OPPONENTS, outcome: "your-move", hand: 4, of: 6, date: SAMPLE_DATES.today } } },
    { id: "signed-out", label: "Signed out", props: { showcase: SHOWCASE, connection: "signed-out", resume: { opponents: OPPONENTS, outcome: "their-move", hand: 2, of: 3, date: SAMPLE_DATES.today } } },
    { id: "replace", label: "Play Hold'em with a game in progress", props: { showcase: SHOWCASE, replacing: true, resume: { opponents: OPPONENTS, outcome: "their-move", hand: 2, of: 3, date: SAMPLE_DATES.today } } },
  ]),
  screenFixtures(opponentsScreen, [
    { id: "empty", label: "Nothing chosen", props: { you: YOU, picks: [null, null, null, null], length: 1 } },
    { id: "chosen", label: "Three chosen, six hands", props: { you: YOU, picks: [m.atlas, null, m.orion, m.lyra], length: 6 } },
    { id: "unavailable", label: "One model unavailable", props: { you: YOU, picks: [m.atlas, null, m.orion, m.nova], length: 3, error: "Nova is unavailable." } },
    { id: "picker", label: "Choosing who plays third", props: { you: YOU, picks: [m.atlas, null, m.orion, null], length: 60, picker: { order: 3, models: [m.atlas, m.orion, m.lyra, m.unnamed, m.nova, m.vega] } } },
    { id: "picker-empty", label: "No models", props: { you: YOU, picks: [null, null, null, null], length: 1, picker: { order: 1, models: [] } } },
    { id: "picker-error", label: "List did not load", props: { you: YOU, picks: [null, null, null, null], length: 1, picker: { order: 1, models: [], error: "The list did not load." } } },
    { id: "starting", label: "Starting", props: { you: YOU, picks: [m.atlas, null, m.orion, m.lyra], length: 3, busy: true } },
  ]),
  screenFixtures(modelScreen, [
    { id: "played", label: "With games", props: { model: m.atlas, games: [game("won", 3), game("lost", 1, SAMPLE_DATES.older)] } },
    { id: "never", label: "No games, no maker", props: { model: m.orion, games: [] } },
    { id: "retired", label: "Retired", props: { model: m.vega, games: [game("drawn", 1, SAMPLE_DATES.older)] } },
    { id: "long", label: "Long name", props: { model: m.lyra, games: [game("no-result", 6)] } },
  ]),
  screenFixtures(wakingScreen, [
    { id: "waking", label: "Setting up", props: { phase: "waking", opponents: OPPONENTS, you: YOU, seconds: 9 } },
    { id: "joined", label: "Everyone joined, long name", props: { phase: "joined", opponents: OPPONENTS, you: YOU } },
    { id: "failed", label: "Would not start, sample server line", props: { phase: "failed", opponents: OPPONENTS, you: YOU, hasLastGame: true, serverLine: "session_start_failed: engine did not answer" } },
  ]),
  screenFixtures(playScreen, [
    { id: "open", label: "Your action, nothing owed: check, bet or all-in", props: playAt({ hand: HAND_SAMPLE, at: 1 }) },
    { id: "call", label: "Your action, 2 owed: fold, call, raise, all-in", props: playAt({ hand: HAND_SAMPLE, at: 5 }) },
    { id: "flop", label: "Flop, 4 owed", props: playAt({ hand: HAND_SAMPLE, at: 9 }) },
    { id: "no-raise", label: "After the raise: no raise left", props: playAt({ hand: HAND_SAMPLE, at: 13 }) },
    { id: "sending", label: "Action sending", props: playAt({ hand: HAND_SAMPLE, at: 5, sending: "call" }) },
    { id: "all-in-confirm", label: "All-in confirm", props: playAt({ hand: HAND_SAMPLE, at: 9, overlay: "all-in" }) },
    { id: "wait-first", label: "Waiting on the first model", props: playAt({ hand: HAND_SAMPLE, at: 2, seconds: 4 }) },
    { id: "wait-second", label: "Waiting on the second model, thinking", props: playAt({ hand: HAND_SAMPLE, at: 3, seconds: 14 }) },
    { id: "wait-third", label: "Waiting on the third model, 30 seconds", props: playAt({ hand: HAND_SAMPLE, at: 4, seconds: 47 }) },
    { id: "wait-120", label: "Two minutes: keep waiting or leave, no claim", props: playAt({ hand: HAND_SAMPLE, at: 7, seconds: 121 }) },
    { id: "actions", label: "Actions of the hand, open cell", props: playAt({ hand: HAND_SAMPLE, at: 10, seconds: 3, show: "actions" }) },
    { id: "model-failed", label: "A model failed: folded, the hand plays on", props: playAt({ hand: HAND_FAILED, at: 4, seconds: 6 }) },
    { id: "model-failed-yours", label: "After a model failed: your action on the flop", props: playAt({ hand: HAND_FAILED, at: 5 }) },
    { id: "folded", label: "You folded, the hand plays on", props: playAt({ hand: HAND_SAMPLE, at: 14, seconds: 12 }) },
    { id: "showdown", label: "Showdown, between hands, series", props: playAt({ hand: HAND_SAMPLE, at: HAND_SAMPLE.tokens.length, series: six(1, []) }) },
    { id: "fold-win", label: "Hand won with no showdown", props: playAt({ hand: HAND_FOLDS, at: HAND_FOLDS.tokens.length, series: six(2, [HAND_SAMPLE]) }) },
    { id: "split", label: "Exact tie, split pot", props: playAt({ hand: HAND_SPLIT, at: HAND_SPLIT.tokens.length, series: six(3, [HAND_SAMPLE, HAND_FOLDS]) }) },
    { id: "series", label: "Series in progress, hands won", props: playAt({ hand: HAND_ALL_IN, at: 5, series: six(4, SERIES_HANDS) }) },
    { id: "you-all-in", label: "You are all-in, waiting", props: playAt({ hand: HAND_ALL_IN, at: 6, seconds: 9, series: six(4, SERIES_HANDS) }) },
    { id: "all-in-dealt", label: "All-in: turn and river dealt, you win", props: playAt({ hand: HAND_ALL_IN, at: HAND_ALL_IN.tokens.length, series: six(4, SERIES_HANDS) }) },
    { id: "offline", label: "Offline", props: playAt({ hand: HAND_SAMPLE, at: 5, connection: "offline" }) },
    { id: "reconnecting", label: "Reconnecting", props: playAt({ hand: HAND_SAMPLE, at: 5, connection: "reconnecting" }) },
    { id: "signed-out", label: "Signed out", props: playAt({ hand: HAND_SAMPLE, at: 5, connection: "signed-out" }) },
    { id: "changed", label: "Changed on another device", props: playAt({ hand: HAND_SAMPLE, at: 9, connection: "changed" }) },
    { id: "unconfirmed", label: "Last action not confirmed", props: playAt({ hand: HAND_SAMPLE, at: 5, connection: "unconfirmed" }) },
    { id: "menu", label: "Game menu", props: playAt({ hand: HAND_SAMPLE, at: 1, overlay: "menu" }) },
    { id: "resign", label: "Resign confirm", props: playAt({ hand: HAND_SAMPLE, at: 1, overlay: "resign" }) },
  ]),
  screenFixtures(resultScreen, [
    { id: "won", label: "Won at a showdown", props: { outcome: "won", sentence: "You won.", ending: showdownEnding(allInEnd), opponents: OPPONENTS, hand: allInEnd } },
    { id: "won-fold", label: "Won, everyone folded", props: { outcome: "won", sentence: "You won.", ending: handEndLines(foldsEnd).detail, opponents: OPPONENTS, hand: foldsEnd } },
    { id: "lost", label: "Lost, you folded", props: { outcome: "lost", sentence: "Orion won.", ending: showdownEnding(sampleEnd), opponents: OPPONENTS, hand: sampleEnd } },
    { id: "split", label: "Split pot", props: { outcome: "drawn", sentence: "Split pot.", ending: showdownEnding(splitEnd), opponents: OPPONENTS, hand: splitEnd } },
    { id: "series", label: "Series won", props: { outcome: "won", sentence: "You won the series.", ending: `${scoreText(seriesWon[YOU - 1]!)} of 3 hands.`, opponents: OPPONENTS, tally: FICTIONAL_NAMES.map((name, i) => ({ order: (i + 1) as 1 | 2 | 3 | 4, name, won: scoreText(seriesWon[i]!), top: seriesWon[i] === top })) } },
    { id: "no-result", label: "A model failed: no result (today's rule)", props: { outcome: "no-result", sentence: "No result.", ending: `${m.lyra.name} gave no action.`, opponents: OPPONENTS } },
    { id: "saving", label: "Replay not ready", props: { outcome: "lost", sentence: "Orion won.", ending: showdownEnding(sampleEnd), opponents: OPPONENTS, hand: sampleEnd, saving: true } },
    { id: "ask", label: "Notification ask, after the first game", props: { outcome: "won", sentence: "You won.", ending: showdownEnding(allInEnd), opponents: OPPONENTS, hand: allInEnd, ask: true } },
  ]),
  screenFixtures(replayScreen, [
    { id: "start", label: "First step: the deal, stated cards shown", props: realReplay(0) },
    { id: "first", label: "First action, with words", props: realReplay(1) },
    { id: "named", label: "Words naming its own cards", props: realReplay(3) },
    { id: "raise", label: "The raise", props: realReplay(11) },
    { id: "you", label: "Your action", props: realReplay(10) },
    { id: "long", label: "Longest words, Read the rest", props: realReplay(15) },
    { id: "long-open", label: "Longest words, opened", props: realReplay(15, { expanded: true }) },
    { id: "playing", label: "Playing", props: realReplay(12, { playing: true }) },
    { id: "last", label: "Last step: showdown", props: realReplay(REAL_STEPS.length) },
    { id: "actions", label: "Actions by street", props: realReplay(11, { show: "actions" }) },
    { id: "sheet", label: "Share sheet", props: realReplay(11, { sheet: true }) },
    { id: "model-failed", label: "A model failed: folded, play went on", props: failedReplay(4) },
    { id: "model-failed-actions", label: "A model failed: the actions", props: failedReplay(4, { show: "actions" }) },
    { id: "none", label: "No words for this action", props: seriesReplay(25) },
    { id: "stretch", label: "A stretch with no words, series actions", props: seriesReplay(25, { show: "actions" }) },
  ]),
  screenFixtures(gamesScreen, [
    { id: "some", label: "Games, one offline", props: { rows: [game("your-move", 6, SAMPLE_DATES.today, false, 4), game("won", 3), game("drawn", 1), game("lost", 1, SAMPLE_DATES.older, true), game("no-result", 6, SAMPLE_DATES.older)] } },
    { id: "none", label: "No games", props: { rows: [] } },
    { id: "offline", label: "Offline", props: { offline: true, rows: [game("won", 3, SAMPLE_DATES.recent, true)] } },
  ]),
  screenFixtures(settingsScreen, [
    { id: "list", label: "Settings, notifications not asked", props: { view: "list", notifications: "not-asked", handle: HANDLE } },
    { id: "list-off", label: "Notifications off on the phone", props: { view: "list", notifications: "off", handle: HANDLE } },
    { id: "appearance", label: "Theme picker", props: { view: "appearance", notifications: "on", handle: HANDLE } },
    { id: "account", label: "Account, long email", props: { view: "account", notifications: "on", handle: HANDLE } },
  ]),
  screenFixtures(notificationsScreen, [
    { id: "on", label: "On, recent lines", props: { state: "on", items: [{ line: "It is your action against Atlas 2, Orion and Lyra.", date: SAMPLE_DATES.today }, { line: "A replay is ready.", date: SAMPLE_DATES.recent }] } },
    { id: "on-empty", label: "On, nothing yet", props: { state: "on" } },
    { id: "off", label: "Off on the phone", props: { state: "off" } },
    { id: "not-asked", label: "Not asked yet", props: { state: "not-asked" } },
  ]),
  screenFixtures(rulesScreen, [
    { id: "rules", label: "How Hold'em works here", props: { page: "rules" } },
    { id: "hands", label: "Hand names", props: { page: "hands" } },
  ]),
  screenFixtures(shareScreen, [
    { id: "lost-words", label: "Lost, with the winner's words, public", props: { outcome: "lost", sentence: shareSentence("lost", HANDLE, "Orion"), detail: showdownEnding(sampleEnd), date: SAMPLE_DATES.recent, hand: shareHand(sampleEnd, SHARE_NAMES), handle: HANDLE, isPublic: true, quote: { words: ORION_WORDS, speaker: "Orion" } } },
    { id: "won", label: "Won, no words, public", props: { outcome: "won", sentence: shareSentence("won", HANDLE, namesList(OPPONENTS)), detail: showdownEnding(allInEnd), date: SAMPLE_DATES.recent, hand: shareHand(allInEnd, SHARE_NAMES), handle: HANDLE, isPublic: true } },
    { id: "split", label: "Split pot, public", props: { outcome: "drawn", sentence: shareSentence("split", HANDLE, "Atlas 2"), detail: showdownEnding(splitEnd), date: SAMPLE_DATES.older, hand: shareHand(splitEnd, SHARE_NAMES), handle: HANDLE, isPublic: true } },
    { id: "not-public", label: "Won, not public", props: { outcome: "won", sentence: shareSentence("won", HANDLE, namesList(OPPONENTS)), detail: showdownEnding(allInEnd), date: SAMPLE_DATES.recent, hand: shareHand(allInEnd, SHARE_NAMES), handle: HANDLE, isPublic: false } },
    { id: "long-words", label: "Lost, long name, long words", props: { outcome: "lost", sentence: shareSentence("lost", HANDLE, m.lyra.name), detail: showdownEnding(sampleEnd), date: SAMPLE_DATES.recent, hand: shareHand(sampleEnd, { ...SHARE_NAMES, 3: m.lyra.name }), handle: HANDLE, isPublic: true, quote: { words: `${ORION_WORDS} ${ORION_WORDS} ${ORION_WORDS}`, speaker: m.lyra.name } } },
  ]),
];
