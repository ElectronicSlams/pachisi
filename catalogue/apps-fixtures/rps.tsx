/* Fixtures for src/apps/rps/. Owned by the rps agent. One screenFixtures(screen, states) entry per registered screen.
   Opponents are the kit's fictional models; the one real round (rps-sample.ts) appears only on the welcome
   (picks only) and in the one-round replay and share image, each real name beside its own pick and words.
   GPT-5 Mini's recorded words are used nowhere (docs/apps/rps.md, open questions). Lines labelled
   "sample server text" stand in for the server's own words. */
import {
  welcomeScreen, signInScreen, codeScreen, setupScreen, homeScreen, opponentsScreen, modelScreen, wakingScreen, playScreen, resultScreen,
  replayScreen, gamesScreen, settingsScreen, notificationsScreen, rulesScreen, shareScreen, picksOnly, tally, tendencies,
  type RpsGameRow, type RpsRound,
} from "../../src/apps/rps/index";
import type { AppDate, AppGameOutcome, AppModel } from "../../src/apps/kit/types";
import { SIGN_IN_ERRORS } from "../../src/apps/kit/copy";
import { SAMPLE_DATES, SAMPLE_MODELS, SAMPLE_RECORDS, screenFixtures, type FixtureSet } from "./types";
import { RPS_SAMPLE_MATCH } from "./rps-sample";
import { ATLAS_NINE, ATLAS_SIX_DRAWN, LYRA_SIX, ORION_SIXTY, REAL_ROUND } from "./rps-series";

const m = SAMPLE_MODELS;
const first = (rounds: readonly RpsRound[], count: number) => rounds.slice(0, count);
/** The rounds the play screen takes: both picks only, never the model's words. */
const played = (rounds: readonly RpsRound[], count = rounds.length) => picksOnly(rounds.slice(0, count));
const HANDLE = "steady-scissors-311";

/** The real model from the sample, as an opponent in its own round. */
export const REAL_MODEL: AppModel = { id: RPS_SAMPLE_MATCH.player_1.id, name: RPS_SAMPLE_MATCH.player_1.display, makerName: "OpenAI", status: "ready" };
const REAL_DATE: AppDate = { iso: "2026-06-26T09:05:00Z", label: "26 Jun 2026" };

function row(id: string, model: AppModel, outcome: AppGameOutcome, length: number, rounds: readonly RpsRound[], date: AppDate, offline = false): RpsGameRow {
  return { id, model, outcome, length, played: rounds.length, score: tally(rounds), date, offline };
}

const ROWS = {
  resumeYours: row("g-resume", m.atlas, "your-move", 9, first(ATLAS_NINE, 3), SAMPLE_DATES.today),
  resumeTheirs: row("g-resume-long", m.lyra, "their-move", 12, first(LYRA_SIX, 4), SAMPLE_DATES.today),
  atlasWon: row("g-atlas-9", m.atlas, "won", 9, ATLAS_NINE, SAMPLE_DATES.recent),
  lyraLost: row("g-lyra-6", m.lyra, "lost", 6, LYRA_SIX, SAMPLE_DATES.recent),
  atlasDrawn: row("g-atlas-6", m.atlas, "drawn", 6, ATLAS_SIX_DRAWN, SAMPLE_DATES.older),
  orionWon: row("g-orion-60", m.orion, "won", 60, ORION_SIXTY, SAMPLE_DATES.older),
  vegaLost: row("g-vega-3", m.vega, "lost", 3, [{ you: "rock", model: "paper" }, { you: "paper", model: "paper" }, { you: "scissors", model: "rock" }], SAMPLE_DATES.older, true),
};

const YOUR_PICKS = tendencies([ATLAS_NINE, LYRA_SIX, ATLAS_SIX_DRAWN], "you");
const ATLAS_PICKS = tendencies([ATLAS_NINE, ATLAS_SIX_DRAWN], "model");

const SHOWCASE = {
  first: { name: RPS_SAMPLE_MATCH.player_1.display, pick: RPS_SAMPLE_MATCH.moves[0].raw },
  second: { name: RPS_SAMPLE_MATCH.player_2.display, pick: RPS_SAMPLE_MATCH.moves[1].raw },
  date: REAL_DATE,
};

const OPPONENTS = [
  { model: m.atlas, record: SAMPLE_RECORDS.some }, { model: m.lyra, record: SAMPLE_RECORDS.many }, { model: m.orion },
  { model: m.nova, record: SAMPLE_RECORDS.some }, { model: m.vega, record: SAMPLE_RECORDS.some }, { model: m.unnamed },
];

export const rpsFixtures: FixtureSet = [
  screenFixtures(welcomeScreen, [
    { id: "welcome", label: "Welcome: one real round, picks only", props: { showcase: SHOWCASE } },
    { id: "offline", label: "Signed out and offline", props: { showcase: SHOWCASE, offline: true } },
  ]),
  screenFixtures(signInScreen, [
    { id: "methods", label: "Email and providers", props: { email: "" } },
    { id: "iphone", label: "iPhone: Apple offered", props: { email: "", providers: ["apple", "google", "github"] } },
    { id: "sending", label: "Sending the code", props: { email: "you@example.com", busy: true } },
    { id: "email-error", label: "Not an email address", props: { email: "you@example", error: "email" } },
    { id: "too-many", label: "Too many tries", props: { email: "you@example.com", error: "too-many" } },
    { id: "provider", label: "Provider did not finish", props: { email: "", error: "provider", failedProvider: "GitHub" } },
  ]),
  screenFixtures(codeScreen, [
    { id: "half", label: "Email code, half typed, resend waits", props: { mode: "email", code: "482", email: "you@example.com", resendIn: 42 } },
    { id: "wrong", label: "Email code wrong", props: { mode: "email", code: "482913", email: "you@example.com", error: true } },
    { id: "too-many", label: "Too many tries", props: { mode: "email", code: "482913", email: "you@example.com", error: "too-many" } },
    { id: "authenticator", label: "Authenticator code", props: { mode: "authenticator", code: "" } },
    { id: "authenticator-wrong", label: "Authenticator code wrong", props: { mode: "authenticator", code: "120934", error: true } },
  ]),
  screenFixtures(setupScreen, [
    { id: "new", label: "Handle offered, visibility not chosen", props: { handle: HANDLE, visibility: null } },
    { id: "visibility-error", label: "Tried to go on without choosing", props: { handle: HANDLE, visibility: null, visibilityError: true } },
    { id: "handle-taken", label: "Handle taken", props: { handle: "rock-solid", visibility: "everyone", handleError: SIGN_IN_ERRORS.handleTaken } },
    { id: "saving", label: "Chosen, saving", props: { handle: HANDLE, visibility: "only-you", busy: true } },
  ]),
  screenFixtures(homeScreen, [
    { id: "resume-your-pick", label: "Game in progress, your pick", props: { resume: ROWS.resumeYours, tendencies: YOUR_PICKS, recent: [ROWS.atlasWon, ROWS.lyraLost] } },
    { id: "resume-their-pick", label: "Game in progress, their pick, long name", props: { resume: ROWS.resumeTheirs, tendencies: YOUR_PICKS, recent: [ROWS.atlasWon] } },
    { id: "no-game", label: "No game in progress", props: { tendencies: YOUR_PICKS, recent: [ROWS.atlasWon, ROWS.lyraLost, ROWS.atlasDrawn] } },
    { id: "nothing-yet", label: "Nothing yet", props: {} },
    { id: "offline", label: "Offline", props: { connection: "offline", resume: ROWS.resumeYours, recent: [ROWS.atlasWon] } },
    { id: "reconnecting", label: "Reconnecting", props: { connection: "reconnecting", resume: ROWS.resumeYours, recent: [ROWS.atlasWon] } },
    { id: "signed-out", label: "Signed out", props: { connection: "signed-out", resume: ROWS.resumeYours } },
  ]),
  screenFixtures(opponentsScreen, [
    { id: "chosen", label: "Every row state, one chosen, 9 rounds", props: { selected: m.atlas.id, length: 9, models: OPPONENTS } },
    { id: "none-chosen", label: "Nothing chosen yet", props: { length: 9, models: OPPONENTS } },
    { id: "short", label: "A short day, 1 round: fewer is off", props: { selected: m.atlas.id, length: 1, models: [{ model: m.atlas, record: SAMPLE_RECORDS.some }] } },
    { id: "sixty", label: "Long name chosen, 60 rounds: more is off", props: { selected: m.lyra.id, length: 60, models: OPPONENTS } },
    { id: "starting", label: "Starting", props: { selected: m.atlas.id, length: 9, models: OPPONENTS, busy: true } },
    { id: "replace", label: "Replace the game in progress", props: { selected: m.orion.id, length: 9, models: OPPONENTS, replacing: { opponent: "Atlas 2", at: "round 4" } } },
    { id: "replace-chess", label: "Replace a game in another eSlams app", props: { selected: m.atlas.id, length: 12, models: OPPONENTS, replacing: { opponent: "Atlas 2", at: "move 7" } } },
    { id: "offline", label: "Offline", props: { selected: m.atlas.id, length: 9, models: OPPONENTS, connection: "offline" } },
    { id: "empty", label: "Empty", props: { length: 9, models: [] } },
    { id: "error", label: "Error", props: { length: 9, models: [], error: "The list did not load." } },
  ]),
  screenFixtures(modelScreen, [
    { id: "played", label: "With a record and its picks", props: { model: m.atlas, record: { won: 1, lost: 0, drawn: 1 }, picks: ATLAS_PICKS, games: [ROWS.atlasWon, ROWS.atlasDrawn] } },
    { id: "never", label: "Never played, no maker", props: { model: m.orion, record: null } },
    { id: "retired", label: "Retired", props: { model: m.vega, record: { won: 0, lost: 1, drawn: 0 }, games: [{ ...ROWS.vegaLost, offline: false }] } },
    { id: "long", label: "Long name, large counts", props: { model: m.lyra, record: SAMPLE_RECORDS.many, picks: tendencies([LYRA_SIX], "model"), games: [ROWS.lyraLost] } },
  ]),
  screenFixtures(wakingScreen, [
    { id: "waking", label: "Waking", props: { model: m.atlas, length: 9, phase: "waking", seconds: 9 } },
    { id: "joined", label: "Joined", props: { model: m.atlas, length: 9, phase: "joined" } },
    { id: "failed", label: "Failed, sample server text", props: { model: m.atlas, length: 9, phase: "failed", serverLine: "session_start_failed: engine did not answer within 60s" } },
    { id: "failed-first", label: "Failed, no last game", props: { model: m.orion, length: 1, phase: "failed", hasLastGame: false } },
  ]),
  screenFixtures(playScreen, [
    { id: "first-pick", label: "Round 1, your pick", props: { model: m.atlas, length: 9, rounds: [], moment: "choose" } },
    { id: "model-sealed", label: "Model sealed, your pick", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 3), moment: "choose", modelSealed: true } },
    { id: "sending", label: "Your pick sending", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 3), moment: "sending", yourPick: "rock" } },
    { id: "sealed", label: "Sealed, model to pick", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 3), moment: "waiting", yourPick: "rock", seconds: 4 } },
    { id: "wait-14", label: "Model picking, 14 seconds", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 3), moment: "waiting", yourPick: "rock", seconds: 14 } },
    { id: "wait-47", label: "Long wait: keep waiting or leave", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 3), moment: "waiting", yourPick: "rock", seconds: 47 } },
    { id: "wait-121", label: "Claim available", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 3), moment: "waiting", yourPick: "rock", seconds: 121 } },
    { id: "reveal-won", label: "Reveal: round won", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 6), moment: "reveal" } },
    { id: "reveal-lost", label: "Reveal: round lost", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 2), moment: "reveal" } },
    { id: "reveal-drawn", label: "Reveal: round drawn", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 5), moment: "reveal" } },
    { id: "decided", label: "Series decided, rounds to play", props: { model: m.orion, length: 60, rounds: played(ORION_SIXTY, 47), moment: "reveal" } },
    { id: "same-pick", label: "Model has picked rock every round", props: { model: m.orion, length: 60, rounds: played(ORION_SIXTY, 12), moment: "choose" } },
    { id: "last-reveal", label: "Last round revealed", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE), moment: "reveal" } },
    { id: "one-round", label: "One round, your pick", props: { model: m.atlas, length: 1, rounds: [], moment: "choose" } },
    { id: "one-round-sealed", label: "One round, sealed", props: { model: m.atlas, length: 1, rounds: [], moment: "waiting", yourPick: "scissors", seconds: 6 } },
    { id: "refused", label: "Pick refused", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 3), moment: "choose", error: "That pick did not go through." } },
    { id: "unconfirmed", label: "Your pick not confirmed", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 3), moment: "sending", yourPick: "paper", connection: "unconfirmed" } },
    { id: "changed", label: "Changed on another device, sample server text", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 4), moment: "choose", connection: "changed", serverLine: "game_state_changed: updated from another device" } },
    { id: "reconnecting", label: "Reconnecting", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 3), moment: "waiting", yourPick: "rock", seconds: 8, connection: "reconnecting" } },
    { id: "offline", label: "Offline", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 3), moment: "choose", connection: "offline" } },
    { id: "signed-out", label: "Signed out", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 3), moment: "choose", connection: "signed-out" } },
    { id: "menu", label: "Game menu", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 3), moment: "choose", overlay: "menu" } },
    { id: "resign", label: "Resign confirm", props: { model: m.atlas, length: 9, rounds: played(ATLAS_NINE, 3), moment: "choose", overlay: "resign" } },
    { id: "long-name", label: "Long opponent name", props: { model: m.lyra, length: 12, rounds: played(LYRA_SIX, 2), moment: "waiting", yourPick: "paper", seconds: 3 } },
    { id: "long-name-reveal", label: "Long opponent name, reveal", props: { model: m.lyra, length: 12, rounds: played(LYRA_SIX, 4), moment: "reveal" } },
  ]),
  screenFixtures(resultScreen, [
    { id: "won", label: "Series won", props: { model: m.atlas, length: 9, rounds: ATLAS_NINE } },
    { id: "lost", label: "Series lost, long name", props: { model: m.lyra, length: 6, rounds: LYRA_SIX } },
    { id: "drawn", label: "Series drawn", props: { model: m.atlas, length: 6, rounds: ATLAS_SIX_DRAWN } },
    { id: "one-round-lost", label: "One round, lost", props: { model: m.atlas, length: 1, rounds: [{ you: "rock", model: "paper" }] } },
    { id: "one-round-drawn", label: "One round, drawn", props: { model: m.orion, length: 1, rounds: [{ you: "rock", model: "rock" }] } },
    { id: "resigned", label: "Resigned: no replay offered", props: { model: m.atlas, length: 9, rounds: first(ATLAS_NINE, 3), ending: "resigned" } },
    { id: "claimed", label: "Claimed the win: no replay offered", props: { model: m.lyra, length: 12, rounds: first(LYRA_SIX, 4), ending: "claimed" } },
    { id: "sixty", label: "Sixty rounds", props: { model: m.orion, length: 60, rounds: ORION_SIXTY } },
    { id: "saving", label: "Replay not ready", props: { model: m.atlas, length: 9, rounds: ATLAS_NINE, saving: true } },
    { id: "ask", label: "The one notification request", props: { model: m.atlas, length: 9, rounds: ATLAS_NINE, askNotifications: true } },
  ]),
  screenFixtures(replayScreen, [
    { id: "start", label: "Before round 1", props: { model: m.atlas, date: SAMPLE_DATES.recent, rounds: ATLAS_NINE, index: 0 } },
    { id: "words", label: "Round with words", props: { model: m.atlas, date: SAMPLE_DATES.recent, rounds: ATLAS_NINE, index: 2 } },
    { id: "long-words", label: "Long reasoning, more cue", props: { model: m.atlas, date: SAMPLE_DATES.recent, rounds: ATLAS_NINE, index: 8 } },
    { id: "no-words", label: "Round with no words", props: { model: m.atlas, date: SAMPLE_DATES.recent, rounds: ATLAS_NINE, index: 4 } },
    { id: "stretch", label: "Inside a stretch with no words", props: { model: m.atlas, date: SAMPLE_DATES.recent, rounds: ATLAS_NINE, index: 6 } },
    { id: "last", label: "Last round", props: { model: m.atlas, date: SAMPLE_DATES.recent, rounds: ATLAS_NINE, index: 9 } },
    { id: "playing", label: "Playing through", props: { model: m.atlas, date: SAMPLE_DATES.recent, rounds: ATLAS_NINE, index: 3, playing: true } },
    { id: "rounds", label: "Every round", props: { model: m.atlas, date: SAMPLE_DATES.recent, rounds: ATLAS_NINE, index: 8, view: "rounds" } },
    { id: "sheet", label: "Share sheet", props: { model: m.atlas, date: SAMPLE_DATES.recent, rounds: ATLAS_NINE, index: 8, sheet: true } },
    { id: "long-name", label: "Long name, round with words", props: { model: m.lyra, date: SAMPLE_DATES.recent, rounds: LYRA_SIX, index: 4 } },
    { id: "real-round", label: "One real round: GPT-5.4's own pick and words", props: { model: REAL_MODEL, date: REAL_DATE, rounds: REAL_ROUND, index: 1 } },
    { id: "sixty-rounds", label: "Sixty rounds, every round", props: { model: m.orion, date: SAMPLE_DATES.older, rounds: ORION_SIXTY, index: 47, view: "rounds" } },
    { id: "sixty-step", label: "Sixty rounds, a silent round", props: { model: m.orion, date: SAMPLE_DATES.older, rounds: ORION_SIXTY, index: 47 } },
  ]),
  screenFixtures(gamesScreen, [
    { id: "list", label: "Games, one in progress, one offline", props: { rows: [ROWS.resumeYours, ROWS.atlasWon, ROWS.lyraLost, ROWS.atlasDrawn, ROWS.orionWon, ROWS.vegaLost] } },
    { id: "empty", label: "Empty", props: { rows: [] } },
    { id: "offline", label: "Offline", props: { rows: [ROWS.atlasWon, ROWS.vegaLost], connection: "offline" } },
  ]),
  screenFixtures(settingsScreen, [
    { id: "list", label: "Settings, notifications not asked", props: { view: "list", handle: HANDLE, email: "you@example.com", theme: "system", sound: true, haptics: true, notifications: "not-asked", visibility: "everyone" } },
    { id: "list-off", label: "Notifications off on the phone", props: { view: "list", handle: HANDLE, email: "you@example.com", theme: "midnight", sound: false, haptics: false, notifications: "off", visibility: "only-you" } },
    { id: "appearance", label: "Theme picker", props: { view: "appearance", handle: HANDLE, email: "you@example.com", theme: "arcade", sound: true, haptics: true, notifications: "on", visibility: "followers" } },
    { id: "account", label: "Account details, long email", props: { view: "account", handle: HANDLE, email: "a.very.long.address.for.testing@example-domain-for-the-catalogue.co.uk", theme: "system", sound: true, haptics: true, notifications: "on", visibility: "everyone" } },
  ]),
  screenFixtures(notificationsScreen, [
    { id: "not-asked", label: "Not yet asked", props: { state: "not-asked" } },
    { id: "on", label: "On, recent lines (sample server text)", props: { state: "on", items: [{ line: "Atlas 2 has picked.", date: SAMPLE_DATES.today }, { line: "Your replay against Atlas 2 is ready.", date: SAMPLE_DATES.recent }] } },
    { id: "on-empty", label: "On, nothing yet", props: { state: "on", items: [] } },
    { id: "off", label: "Off on the phone", props: { state: "off" } },
  ]),
  screenFixtures(rulesScreen, [{ id: "rules", label: "Rules only", props: {} }]),
  screenFixtures(shareScreen, [
    { id: "won", label: "Series won, public, with words", props: { model: m.atlas, date: SAMPLE_DATES.recent, length: 9, rounds: ATLAS_NINE, handle: HANDLE, isPublic: true, quote: { words: ATLAS_NINE[8]!.words!, speaker: "Atlas 2" } } },
    { id: "lost", label: "Series lost, long name, no words", props: { model: m.lyra, date: SAMPLE_DATES.recent, length: 6, rounds: LYRA_SIX, handle: HANDLE, isPublic: true } },
    { id: "lost-words", label: "Series lost, long name, with words", props: { model: m.lyra, date: SAMPLE_DATES.recent, length: 6, rounds: LYRA_SIX, handle: HANDLE, isPublic: true, quote: { words: LYRA_SIX[5]!.words!, speaker: m.lyra.name } } },
    { id: "drawn", label: "Series drawn", props: { model: m.atlas, date: SAMPLE_DATES.older, length: 6, rounds: ATLAS_SIX_DRAWN, handle: HANDLE, isPublic: true, quote: { words: ATLAS_SIX_DRAWN[5]!.words!, speaker: "Atlas 2" } } },
    { id: "not-public", label: "Not public: no replay line", props: { model: m.atlas, date: SAMPLE_DATES.recent, length: 9, rounds: ATLAS_NINE, handle: HANDLE, isPublic: false, quote: { words: ATLAS_NINE[8]!.words!, speaker: "Atlas 2" } } },
    { id: "real-round", label: "One real round, GPT-5.4's own words", props: { model: REAL_MODEL, date: REAL_DATE, length: 1, rounds: REAL_ROUND, handle: HANDLE, isPublic: true, quote: { words: RPS_SAMPLE_MATCH.moves[0].reasoning, speaker: RPS_SAMPLE_MATCH.player_1.display } } },
    { id: "one-round-long", label: "One round, long name, not public", props: { model: m.lyra, date: SAMPLE_DATES.recent, length: 1, rounds: [{ you: "rock", model: "paper" }], handle: HANDLE, isPublic: false } },
    { id: "sixty", label: "Sixty rounds", props: { model: m.orion, date: SAMPLE_DATES.older, length: 60, rounds: ORION_SIXTY, handle: HANDLE, isPublic: true } },
  ]),
];
