/* Fixtures for src/apps/go/. Owned by the go agent. One screenFixtures(screen, states) entry per registered screen.
   Go cannot draw (komi 6.5): every record here leaves out `drawn` (SAMPLE_RECORDS_NO_DRAWS) and no screen shows a draw.
   Every position, capture count, refused point and final count comes from the real sample game in ./go-sample.ts, replayed
   move by move by the app's own rules (src/apps/go/rules.ts) and checked against the sample's boards in
   tests/apps-go.test.tsx. The person takes one model's side: Black against GPT-4.1 (lost by 5.5) or White against GPT-5.4
   (won by 5.5). Real model names appear only with their own moves and words; waits, statuses, claims and records use the
   fictional models from ./types. The one superko state uses a short constructed position against a fictional model, because
   no ko arises in the sample; it is labelled as such. */
import {
  codeScreen, gamesScreen, homeScreen, modelScreen, notificationsScreen, opponentsScreen, playScreen, replayScreen, resultScreen,
  rulesScreen, settingsScreen, setupScreen, shareScreen, signInScreen, wakingScreen, welcomeScreen,
  count, moverOf, namedPoints, refusalAt, refusals, replay, type GoBoardState, type GoColour, type GoMove, type GoPlayProps, type GoReplayProps,
  type GoRefusal, type GoSettingsProps,
} from "../../src/apps/go/index";
import type { AppModel } from "../../src/apps/kit/types";
import { GO_SAMPLE } from "./go-sample";
import { shareSentence } from "../../src/apps/kit/copy";
import { SAMPLE_DATES, SAMPLE_MODELS, SAMPLE_RECORDS_NO_DRAWS, screenFixtures, type FixtureSet } from "./types";

const m = SAMPLE_MODELS;
const S = GO_SAMPLE;

/** The real opponents, by display name and maker only. */
export const REAL = {
  gpt41: { id: "sample/gpt-4-1", name: S.white.name, makerName: S.white.maker },
  gpt54: { id: "sample/gpt-5-4", name: S.black.name, makerName: S.black.maker },
} as const satisfies Record<string, AppModel>;

/** Every move of the sample game. */
export const SAMPLE_MOVES: readonly GoMove[] = S.moves.map((mv) => mv.move);
export const SAMPLE_LENGTH = SAMPLE_MOVES.length;

/** A short legal sequence that leaves a ko: after move 8 White has just taken at B8, and Black retaking at C8 would repeat
    the position after move 7. Not from a real game; used only for the superko state, against a fictional model. */
export const KO_MOVES: readonly GoMove[] = [9, 2, 1, 20, 19, 12, 11, 10];
export const KO_POINT = 11;

/** The board, last move and cleared points after `plies` moves of a move list. */
export function boardAt(moves: readonly GoMove[], plies: number): GoBoardState & { readonly captures: { readonly black: number; readonly white: number } } {
  const p = replay(moves, plies);
  return { board: p.board, last: p.last, removed: p.removed, captures: p.captures };
}

/** The points the side to move may not play, from the rules, as the play screen takes them. */
function refusedFor(moves: readonly GoMove[], plies: number, side: GoColour): Record<number, GoRefusal> {
  const p = replay(moves, plies);
  return Object.fromEntries(refusals(p.board, side, p.history));
}

/** Props for the play screen after `plies` moves. */
function playAt(plies: number, side: GoColour, opponent: AppModel, rest: Partial<GoPlayProps> = {}, moves: readonly GoMove[] = SAMPLE_MOVES): GoPlayProps {
  const at = boardAt(moves, plies);
  const toMove = moverOf(plies + 1) === side;
  return {
    opponent, side, board: { board: at.board, last: at.last, removed: at.removed }, moves: moves.slice(0, plies), captures: at.captures,
    phase: toMove ? "your-move" : "model", refused: toMove ? refusedFor(moves, plies, side) : {}, ...rest,
  };
}

/** A chosen point, with the rules' reason if it is refused. */
function chosenAt(plies: number, side: GoColour, point: number, moves: readonly GoMove[] = SAMPLE_MOVES) {
  const p = replay(moves, plies);
  return { point, refusal: refusalAt(p.board, point, side, p.history) };
}

/** Play while viewing an earlier move: the board and captures follow the viewed position. */
function viewingAt(plies: number, view: number, side: GoColour, opponent: AppModel): GoPlayProps {
  const seen = boardAt(SAMPLE_MOVES, view);
  return { opponent, side, board: { board: seen.board, last: seen.last, removed: seen.removed }, moves: SAMPLE_MOVES.slice(0, plies), captures: seen.captures, phase: "viewing", viewing: view };
}

/** The model's words, kept only on the model's moves: the person's side has none. */
export function modelWords(side: GoColour): (string | null)[] {
  return S.moves.map((mv) => (mv.colour === side ? null : mv.words));
}

function replayAt(ply: number, side: GoColour, rest: Partial<GoReplayProps> = {}): GoReplayProps {
  const at = boardAt(SAMPLE_MOVES, ply);
  return {
    opponent: side === "black" ? REAL.gpt41 : REAL.gpt54, side, date: S.date, result: side === "black" ? "Lost, two passes" : "Won, two passes",
    moves: SAMPLE_MOVES, words: modelWords(side), ply, board: { board: at.board, last: at.last, removed: at.removed }, counted: true, ...rest,
  };
}

/** Invented words for a fictional model's replay, to show a long stretch with none. */
const FICTIONAL_WORDS: Readonly<Record<number, string>> = {
  2: "Taking the point beside the centre before Black settles there.",
  50: "Closing the lower edge. Everything else looks finished to me.",
};

const FINAL = boardAt(SAMPLE_MOVES, SAMPLE_LENGTH);
const FINAL_BOARD: GoBoardState = { board: FINAL.board, last: FINAL.last, removed: FINAL.removed };
const FINAL_COUNT = count(FINAL.board);
const HANDLE = "quiet-tesuji-81";
const board = (plies: number): GoBoardState => { const b = boardAt(SAMPLE_MOVES, plies); return { board: b.board, last: b.last, removed: b.removed }; };
const settings = (rest: Partial<GoSettingsProps>): GoSettingsProps => ({
  view: "list", handle: HANDLE, theme: "system", sound: false, haptics: true, coordinates: true, confirmStones: true, notifications: "not-asked", visibility: "everyone", email: "you@example.com", ...rest,
});

/** Move 12 of the sample: GPT-4.1 plays point 45, A4. The welcome shows the position, never the words. */
const FEATURED = { board: board(12), ply: 12, move: SAMPLE_MOVES[11]!, player: S.white.name, date: S.date };

export const goFixtures: FixtureSet = [
  screenFixtures(welcomeScreen, [
    { id: "welcome", label: "First launch, signed out", props: { featured: FEATURED } },
    { id: "offline", label: "Signed out and offline", props: { offline: true, featured: FEATURED } },
  ]),
  screenFixtures(signInScreen, [
    { id: "ios", label: "Methods, iPhone", props: { platform: "ios", email: "" } },
    { id: "android", label: "Methods, Android (no Apple)", props: { platform: "android", email: "" } },
    { id: "email-error", label: "Error: invalid email", props: { platform: "ios", email: "you@example", error: "email" } },
    { id: "too-many", label: "Error: too many attempts", props: { platform: "ios", email: "you@example.com", error: "too-many" } },
    { id: "provider-failed", label: "Error: Google cancelled or failed", props: { platform: "ios", email: "", error: "provider", provider: "Google" } },
    { id: "sending", label: "Sending the code", props: { platform: "android", email: "you@example.com", busy: true } },
  ]),
  screenFixtures(codeScreen, [
    { id: "email-code", label: "Email code, half typed, resend counting down", props: { mode: "email", code: "482", email: "you@example.com", resendIn: 42 } },
    { id: "email-code-error", label: "Error: wrong or expired code", props: { mode: "email", code: "482913", email: "you@example.com", error: true } },
    { id: "email-code-too-many", label: "Error: too many tries", props: { mode: "email", code: "482913", email: "you@example.com", error: "too-many" } },
    { id: "authenticator", label: "Two-factor step", props: { mode: "authenticator", code: "" } },
    { id: "authenticator-error", label: "Error: wrong two-factor code", props: { mode: "authenticator", code: "120934", error: true } },
  ]),
  screenFixtures(setupScreen, [
    { id: "unset", label: "New account, nothing chosen", props: { handle: HANDLE, visibility: null } },
    { id: "unset-error", label: "Tried to go on without choosing", props: { handle: HANDLE, visibility: null, visibilityError: true } },
    { id: "set", label: "Chosen, bio typed", props: { handle: HANDLE, visibility: "followers", bio: "Learning to count", location: "Leeds" } },
    { id: "handle-taken", label: "Handle taken", props: { handle: "a-very-long-handle-for-testing-the-field-2026", visibility: "only-you", handleError: "That handle is taken." } },
  ]),
  screenFixtures(homeScreen, [
    { id: "new", label: "Signed in, never played", props: { next: { side: "black", opponent: m.atlas, visibility: "everyone", date: SAMPLE_DATES.today } } },
    { id: "played", label: "Signed in, has played", props: { next: { side: "black", opponent: m.atlas, visibility: "followers", record: SAMPLE_RECORDS_NO_DRAWS.some, date: SAMPLE_DATES.today, lastGame: { board: FINAL_BOARD, plies: SAMPLE_LENGTH } } } },
    { id: "your-move", label: "Game in progress, your move", props: { game: { opponent: REAL.gpt41, side: "black", board: board(12), plies: 12, lastMove: SAMPLE_MOVES[11]! } } },
    { id: "model-move", label: "Game in progress, the model's move", props: { game: { opponent: m.atlas, side: "black", board: board(13), plies: 13, lastMove: SAMPLE_MOVES[12]!, waitSeconds: 14 } } },
    { id: "model-passed", label: "Game in progress, the model passed", props: { game: { opponent: REAL.gpt41, side: "black", board: board(56), plies: 56, lastMove: "pass" } } },
    { id: "offline", label: "Cached and offline", props: { offline: true, game: { opponent: REAL.gpt41, side: "black", board: board(12), plies: 12, lastMove: SAMPLE_MOVES[11]! } } },
    { id: "offline-no-game", label: "Offline, no game", props: { offline: true, next: { side: "white", opponent: m.atlas, visibility: "only-you", date: SAMPLE_DATES.today } } },
    { id: "replace", label: "Another game is active: confirm", props: { confirmReplace: true, game: { opponent: REAL.gpt41, side: "black", board: board(12), plies: 12, lastMove: SAMPLE_MOVES[11]! } } },
    { id: "long-name", label: "Long opponent name, you are White", props: { next: { side: "white", opponent: m.lyra, visibility: "everyone", record: SAMPLE_RECORDS_NO_DRAWS.many, date: SAMPLE_DATES.today } } },
  ]),
  screenFixtures(opponentsScreen, [
    { id: "by-maker", label: "By maker, every row state", props: { query: "", view: "makers", selected: m.atlas.id, sections: [
      { title: "Example Lab", rows: [{ model: m.atlas, record: SAMPLE_RECORDS_NO_DRAWS.some }, { model: m.nova, record: SAMPLE_RECORDS_NO_DRAWS.some }, { model: m.vega, record: SAMPLE_RECORDS_NO_DRAWS.some }, { model: m.unnamed }] },
      { title: "Northwind Research Collective", rows: [{ model: m.lyra, record: SAMPLE_RECORDS_NO_DRAWS.many }] },
      { title: "Other makers", rows: [{ model: m.orion }] },
    ] } },
    { id: "played", label: "Played", props: { query: "", view: "played", sections: [{ title: "Played", rows: [{ model: m.atlas, record: SAMPLE_RECORDS_NO_DRAWS.some }, { model: m.lyra, record: SAMPLE_RECORDS_NO_DRAWS.many }, { model: m.vega, record: SAMPLE_RECORDS_NO_DRAWS.some }] }] } },
    { id: "search", label: "Search", props: { query: "at", view: "makers", sections: [{ title: "Results", rows: [{ model: m.atlas, record: SAMPLE_RECORDS_NO_DRAWS.some }] }] } },
    { id: "search-none", label: "Search, nothing matches", props: { query: "zz", view: "makers", sections: [] } },
    { id: "played-none", label: "Played, never played", props: { query: "", view: "played", sections: [] } },
    { id: "error", label: "List did not load", props: { query: "", view: "makers", sections: [], error: "The list did not load." } },
  ]),
  screenFixtures(modelScreen, [
    { id: "played", label: "With a record", props: { model: m.atlas, record: SAMPLE_RECORDS_NO_DRAWS.some, games: [
      { outcome: "won", detail: "Two passes, move 61", side: "black", date: SAMPLE_DATES.recent },
      { outcome: "lost", detail: "Resignation, move 34", side: "white", date: SAMPLE_DATES.older },
      { outcome: "won", detail: "Move limit, move 180", side: "white", date: SAMPLE_DATES.older },
    ] } },
    { id: "never", label: "Never played, no maker", props: { model: m.orion, record: null, games: [] } },
    { id: "retired", label: "Retired (fictional)", props: { model: m.vega, record: { won: 1, lost: 0 }, games: [{ outcome: "won", detail: "Two passes, move 49", side: "black", date: SAMPLE_DATES.older }] } },
    { id: "unavailable", label: "Unavailable (fictional)", props: { model: m.nova, record: SAMPLE_RECORDS_NO_DRAWS.some, games: [{ outcome: "lost", detail: "Two passes, move 72", side: "white", date: SAMPLE_DATES.recent }] } },
    { id: "long", label: "Long name, large counts", props: { model: m.lyra, record: SAMPLE_RECORDS_NO_DRAWS.many, games: [{ outcome: "won", detail: "Two passes, move 57", side: "white", date: SAMPLE_DATES.recent }] } },
    { id: "unnamed", label: "No name from the host", props: { model: m.unnamed, record: null, games: [] } },
  ]),
  screenFixtures(wakingScreen, [
    { id: "waking", label: "Game starting", props: { phase: "waking", opponent: m.atlas, side: "black", seconds: 9 } },
    { id: "joined", label: "Model joined", props: { phase: "joined", opponent: m.atlas, side: "black" } },
    { id: "failed", label: "Game cannot start", props: { phase: "failed", opponent: m.atlas, side: "white", hasLastGame: true } },
    { id: "failed-server", label: "Cannot start, server line (sample server text)", props: { phase: "failed", opponent: m.lyra, side: "black", hasLastGame: true, serverLine: "session_start_failed: board did not answer within 60s" } },
    { id: "failed-never-played", label: "Cannot start, no last game", props: { phase: "failed", opponent: m.atlas, side: "black" } },
  ]),
  screenFixtures(playScreen, [
    { id: "start", label: "Your move, empty board (you are Black)", props: playAt(0, "black", REAL.gpt41) },
    { id: "turn", label: "Your turn", props: playAt(12, "black", REAL.gpt41) },
    { id: "chosen", label: "Point chosen, waiting for Place", props: playAt(12, "black", REAL.gpt41, { chosen: chosenAt(12, "black", SAMPLE_MOVES[12] as number) }) },
    { id: "occupied", label: "Refused: occupied", props: playAt(12, "black", REAL.gpt41, { chosen: chosenAt(12, "black", 40) }) },
    { id: "suicide", label: "Refused: no liberties (C2 just captured)", props: playAt(46, "black", REAL.gpt41, { chosen: chosenAt(46, "black", 65) }) },
    { id: "superko", label: "Refused: repeats a position (constructed ko, no ko in the sample)", props: playAt(8, "black", m.atlas, { chosen: chosenAt(8, "black", KO_POINT, KO_MOVES) }, KO_MOVES) },
    { id: "no-coordinates", label: "Coordinates off, refused points marked", props: playAt(48, "black", REAL.gpt41, { coordinates: false }) },
    { id: "captured-yours", label: "The model captured: your stone removed", props: playAt(46, "black", REAL.gpt41) },
    { id: "sending", label: "Move sent, a capture", props: playAt(37, "black", REAL.gpt41, { phase: "sending" }) },
    { id: "model-0", label: "Model to move, under 10 seconds", props: playAt(13, "black", m.atlas, { phase: "model", waitSeconds: 3 }) },
    { id: "model-10", label: "Model thinking, 10 to 30 seconds", props: playAt(13, "black", m.atlas, { phase: "model", waitSeconds: 14 }) },
    { id: "model-30", label: "Model thinking, 30 to 120 seconds", props: playAt(13, "black", m.atlas, { phase: "model", waitSeconds: 47 }) },
    { id: "model-120", label: "Model thinking, over 120 seconds", props: playAt(13, "black", m.atlas, { phase: "model", waitSeconds: 121 }) },
    { id: "model-opens", label: "You are White, the model opens", props: playAt(0, "white", m.atlas, { phase: "model", waitSeconds: 2 }) },
    { id: "model-passed", label: "The model passed: one pass from the end", props: playAt(56, "black", REAL.gpt41) },
    { id: "pass", label: "Pass confirm", props: playAt(12, "black", REAL.gpt41, { overlay: "pass" }) },
    { id: "pass-end", label: "Pass that ends the game: question and two buttons", props: playAt(56, "black", REAL.gpt41, { overlay: "pass" }) },
    { id: "you-passed", label: "You passed, the model to move (you are White)", props: playAt(56, "white", m.atlas, { phase: "model", waitSeconds: 4 }) },
    { id: "viewing", label: "Viewing an earlier move", props: viewingAt(30, 12, "black", REAL.gpt41) },
    { id: "moves", label: "Moves, mid-game", props: playAt(30, "black", REAL.gpt41, { overlay: "record" }) },
    { id: "reconnecting", label: "Connection lost, under 8 seconds", props: playAt(12, "black", REAL.gpt41, { phase: "reconnecting" }) },
    { id: "offline", label: "Connection lost, over 8 seconds", props: playAt(12, "black", REAL.gpt41, { phase: "offline" }) },
    { id: "changed", label: "Game changed on another device", props: playAt(14, "black", REAL.gpt41, { phase: "changed" }) },
    { id: "unconfirmed", label: "Previous move unconfirmed", props: playAt(13, "black", REAL.gpt41, { phase: "unconfirmed" }) },
    { id: "signed-out", label: "Sign-in expired mid-game", props: playAt(12, "black", REAL.gpt41, { phase: "signed-out" }) },
    { id: "over", label: "Two passes: the game is over", props: playAt(57, "black", REAL.gpt41, { phase: "over", overLine: "Two passes." }) },
    { id: "menu", label: "Game menu", props: playAt(12, "black", REAL.gpt41, { overlay: "menu" }) },
    { id: "copied", label: "SGF copied", props: playAt(12, "black", REAL.gpt41, { copied: "SGF" }) },
    { id: "resign", label: "Resign confirm", props: playAt(30, "black", REAL.gpt41, { overlay: "resign" }) },
    { id: "long-name", label: "Long opponent name, thinking", props: playAt(13, "black", m.lyra, { phase: "model", waitSeconds: 22 }) },
  ]),
  screenFixtures(resultScreen, [
    { id: "lost-count", label: "Two passes, lost: the count", props: { opponent: REAL.gpt41, side: "black", ending: "lost-count", plies: SAMPLE_LENGTH, date: S.date, board: FINAL_BOARD, record: { won: 0, lost: 1 }, visibility: "everyone" } },
    { id: "lost-stones", label: "Two passes, lost: stones only", props: { opponent: REAL.gpt41, side: "black", ending: "lost-count", plies: SAMPLE_LENGTH, date: S.date, board: FINAL_BOARD, view: "stones", record: { won: 0, lost: 1 }, visibility: "everyone" } },
    { id: "won-count", label: "Two passes, won (you are White)", props: { opponent: REAL.gpt54, side: "white", ending: "won-count", plies: SAMPLE_LENGTH, date: S.date, board: FINAL_BOARD, record: { won: 1, lost: 0 }, visibility: "everyone" } },
    { id: "won-cap", label: "Move limit, won (no sample position)", props: { opponent: m.atlas, side: "black", ending: "won-cap", plies: 180, date: SAMPLE_DATES.recent, margin: 3.5, record: SAMPLE_RECORDS_NO_DRAWS.some, visibility: "followers" } },
    { id: "lost-cap", label: "Move limit, lost (no sample position)", props: { opponent: m.atlas, side: "white", ending: "lost-cap", plies: 180, date: SAMPLE_DATES.recent, margin: 0.5, record: SAMPLE_RECORDS_NO_DRAWS.some, visibility: "followers" } },
    { id: "resigned", label: "Resignation", props: { opponent: REAL.gpt41, side: "black", ending: "resigned", plies: 30, date: S.date, board: board(30), record: { won: 0, lost: 1 }, visibility: "everyone" } },
    { id: "win-claimed", label: "Win claimed after a long wait", props: { opponent: m.atlas, side: "black", ending: "win-claimed", plies: 33, date: SAMPLE_DATES.recent, board: board(33), record: SAMPLE_RECORDS_NO_DRAWS.some, visibility: "everyone" } },
    { id: "ended", label: "Ended by you", props: { opponent: m.atlas, side: "black", ending: "ended", plies: 9, date: SAMPLE_DATES.recent, board: board(9), visibility: "everyone" } },
    { id: "replay-pending", label: "Replay still being published", props: { opponent: REAL.gpt41, side: "black", ending: "lost-count", plies: SAMPLE_LENGTH, date: S.date, board: FINAL_BOARD, record: { won: 0, lost: 1 }, visibility: "everyone", replayPending: true } },
    { id: "ask", label: "The one notification request", props: { opponent: REAL.gpt54, side: "white", ending: "won-count", plies: SAMPLE_LENGTH, date: S.date, board: FINAL_BOARD, record: { won: 1, lost: 0 }, visibility: "everyone", askNotifications: true } },
    { id: "sgf-copied", label: "SGF copied", props: { opponent: REAL.gpt41, side: "black", ending: "lost-count", plies: SAMPLE_LENGTH, date: S.date, board: FINAL_BOARD, record: { won: 0, lost: 1 }, visibility: "only-you", copied: "SGF" } },
    { id: "long-name", label: "Long opponent name", props: { opponent: m.lyra, side: "white", ending: "lost-cap", plies: 180, date: SAMPLE_DATES.recent, margin: 12.5, record: SAMPLE_RECORDS_NO_DRAWS.many, visibility: "everyone" } },
  ]),
  screenFixtures(replayScreen, [
    { id: "start", label: "At the start", props: replayAt(0, "black") },
    { id: "point-number", label: "Words naming a point number: 45 is A4 (the letters E6 are not read)", props: replayAt(12, "black") },
    { id: "person", label: "Your own move", props: replayAt(13, "black") },
    { id: "row-column", label: "Row and column counted from 0: 52 and row 5, column 7 are both H4", props: replayAt(16, "black") },
    { id: "capture", label: "The model captures: your stone removed", props: replayAt(46, "black") },
    { id: "long-words", label: "Long words, cut by the source: 30 and row 3, column 3 are both D6", props: replayAt(44, "black") },
    { id: "model-pass", label: "The model passes, with its words", props: replayAt(56, "black") },
    { id: "end", label: "Last step: the count on the board", props: replayAt(SAMPLE_LENGTH, "black") },
    { id: "end-stones", label: "Last step: the count hidden", props: replayAt(SAMPLE_LENGTH, "black", { area: "stones" }) },
    { id: "white-words", label: "You are White: GPT-5.4's words", props: replayAt(37, "white") },
    { id: "moves", label: "Moves: numbered stones and the list", props: replayAt(30, "black", { view: "moves" }) },
    { id: "moves-end", label: "Moves at the end, with the count", props: replayAt(SAMPLE_LENGTH, "black", { view: "moves" }) },
    { id: "playing", label: "Playing", props: replayAt(22, "black", { playing: true }) },
    { id: "sheet", label: "Share and copy", props: replayAt(22, "black", { sheet: true }) },
    { id: "sgf-copied", label: "SGF copied", props: replayAt(22, "black", { copied: "SGF" }) },
    { id: "no-coordinates", label: "Coordinates off", props: replayAt(12, "black", { coordinates: false }) },
    { id: "silent", label: "No words for this move (fictional model and words)", props: replayAt(20, "black", { opponent: m.atlas, words: SAMPLE_MOVES.map((_, i) => FICTIONAL_WORDS[i + 1] ?? null) }) },
    { id: "silent-stretch", label: "A long stretch without words (fictional)", props: replayAt(34, "black", { opponent: m.atlas, words: SAMPLE_MOVES.map((_, i) => FICTIONAL_WORDS[i + 1] ?? null) }) },
  ]),
  screenFixtures(gamesScreen, [
    { id: "newest", label: "History", props: { view: "newest", totals: { won: 2, lost: 2 }, rows: [
      { opponent: m.atlas, outcome: "your-move", detail: "Move 14", side: "black", date: SAMPLE_DATES.today },
      { opponent: REAL.gpt41, outcome: "lost", detail: `Two passes, move ${SAMPLE_LENGTH}`, side: "black", date: S.date },
      { opponent: REAL.gpt54, outcome: "won", detail: `Two passes, move ${SAMPLE_LENGTH}`, side: "white", date: S.date },
      { opponent: m.lyra, outcome: "won", detail: "Move limit, move 180", side: "white", date: SAMPLE_DATES.older },
      { opponent: m.vega, outcome: "lost", detail: "Resignation, move 31", side: "black", date: SAMPLE_DATES.older },
      { opponent: m.orion, outcome: "won", outcomeLabel: "Claimed", detail: "Win claimed, move 17", side: "black", date: SAMPLE_DATES.older },
      { opponent: m.nova, outcome: "no-result", detail: "Ended by you, move 6", side: "white", date: SAMPLE_DATES.older },
    ] } },
    { id: "by-model", label: "History, by model", props: { view: "models", totals: { won: 2, lost: 2 }, rows: [{ opponent: REAL.gpt41, outcome: "lost", detail: `Two passes, move ${SAMPLE_LENGTH}`, side: "black", date: S.date }], models: [
      { model: m.atlas, record: SAMPLE_RECORDS_NO_DRAWS.some }, { model: m.lyra, record: SAMPLE_RECORDS_NO_DRAWS.many }, { model: m.vega, record: { won: 0, lost: 1 } }, { model: m.orion, record: SAMPLE_RECORDS_NO_DRAWS.none },
    ] } },
    { id: "offline", label: "Cached and offline", props: { view: "newest", offline: true, totals: { won: 1, lost: 1 }, rows: [
      { opponent: REAL.gpt41, outcome: "lost", detail: `Two passes, move ${SAMPLE_LENGTH}`, side: "black", date: S.date },
      { opponent: REAL.gpt54, outcome: "won", detail: `Two passes, move ${SAMPLE_LENGTH}`, side: "white", date: S.date, offline: true },
    ] } },
    { id: "empty", label: "Empty", props: { view: "newest", rows: [] } },
  ]),
  screenFixtures(settingsScreen, [
    { id: "list", label: "Settings, notifications not asked", props: settings({}) },
    { id: "list-on", label: "Sound on, one-tap stones, notifications on", props: settings({ theme: "club", sound: true, haptics: false, coordinates: false, confirmStones: false, notifications: "on", visibility: "only-you", email: "a.very.long.address.for.testing@example-domain-for-the-catalogue.co.uk" }) },
    { id: "appearance", label: "Appearance, nothing picked", props: settings({ view: "appearance", notifications: "on" }) },
    { id: "appearance-picked", label: "Appearance, Midnight picked", props: settings({ view: "appearance", theme: "midnight", notifications: "on" }) },
    { id: "account", label: "Account details", props: settings({ view: "account", notifications: "on", twoFactor: { on: true, recoveryCodes: 8 },
      signInMethods: [{ label: "Email code", value: "Always on" }, { label: "Google", value: "Linked" }, { label: "GitHub", value: "Not linked" }, { label: "Apple", value: "Not linked" }] }) },
  ]),
  screenFixtures(notificationsScreen, [
    { id: "not-asked", label: "Not yet asked", props: { state: "not-asked" } },
    { id: "on", label: "Allowed, with recent", props: { state: "on", items: [{ line: "Atlas 2 has moved. Your move.", date: SAMPLE_DATES.today }, { line: "The replay of your game against Orion is ready.", date: SAMPLE_DATES.recent }] } },
    { id: "on-empty", label: "Allowed, none to show", props: { state: "on", items: [] } },
    { id: "off", label: "Refused on the phone", props: { state: "off" } },
  ]),
  screenFixtures(rulesScreen, [{ id: "rules", label: "Rules only, one line each", props: {} }]),
  screenFixtures(shareScreen, [
    { id: "won", label: "A win, public, the count", props: { outcome: "won", sentence: shareSentence("won", HANDLE, S.black.name), handle: HANDLE, detail: `Won by ${FINAL_COUNT.margin}, two passes, move ${SAMPLE_LENGTH}.`, date: S.date, board: FINAL_BOARD, area: true, isPublic: true } },
    { id: "lost", label: "A loss, public", props: { outcome: "lost", sentence: shareSentence("lost", HANDLE, S.white.name), handle: HANDLE, detail: `Lost by ${FINAL_COUNT.margin}, two passes, move ${SAMPLE_LENGTH}.`, date: S.date, board: FINAL_BOARD, area: true, isPublic: true } },
    { id: "won-private", label: "A win, not public", props: { outcome: "won", sentence: shareSentence("won", HANDLE, S.black.name), handle: HANDLE, detail: `Won by ${FINAL_COUNT.margin}, two passes, move ${SAMPLE_LENGTH}.`, date: S.date, board: FINAL_BOARD, area: true, isPublic: false } },
    { id: "moment", label: "A moment with words: 45 is A4, not public", props: { outcome: "lost", sentence: shareSentence("lost", HANDLE, S.white.name), handle: HANDLE, detail: "Move 12, A4.", date: S.date, board: board(12), boardLabel: "Position after move 12, A4", named: namedPoints(S.moves[11]!.words).map((n) => n.point), quote: { words: S.moves[11]!.words, speaker: S.white.name }, isPublic: false } },
    { id: "won-dark", label: "A win, image in Classic Dark", props: { outcome: "won", sentence: shareSentence("won", HANDLE, S.black.name), handle: HANDLE, detail: `Won by ${FINAL_COUNT.margin}, two passes, move ${SAMPLE_LENGTH}.`, date: S.date, board: FINAL_BOARD, area: true, isPublic: true, imageTheme: "classic-dark" } },
    { id: "long-name", label: "A loss to a long name, public", props: { outcome: "lost", sentence: shareSentence("lost", "a-very-long-handle-for-testing-the-field-2026", m.lyra.name), handle: "a-very-long-handle-for-testing-the-field-2026", detail: "Lost by 12.5 at the move limit, move 180.", date: SAMPLE_DATES.recent, isPublic: true } },
]),
];
