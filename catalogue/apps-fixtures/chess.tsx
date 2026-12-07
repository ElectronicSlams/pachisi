/* Fixtures for src/apps/chess/. Owned by the chess agent. One screenFixtures(screen, states) entry per registered screen.
   Every position, move label, captured row and material figure comes from the two real sample games, replayed move by move
   by ./chess-rules.ts and checked against the sample file in tests/apps-chess.test.tsx, or from the two constructed games in
   ./chess-constructed.ts (threefold repetition, the 240 half-move limit), which are played against a fictional model only.
   Real model names appear only with their own moves and words; waits, statuses, claims and records use the fictional
   models from ./types. */
import {
  codeScreen, gamesScreen, homeScreen, modelScreen, notificationsScreen, opponentsScreen, playScreen, replayScreen, resultScreen,
  rulesScreen, settingsScreen, setupScreen, shareScreen, signInScreen, wakingScreen, welcomeScreen,
  namedSquares, type ChessBoardState, type ChessPlayProps, type ChessReplayProps, type ChessSide,
} from "../../src/apps/chess/index";
import type { AppModel } from "../../src/apps/kit/types";
import { checkSquare, materialBalance, placementOf, replay, targetsFrom } from "./chess-rules";
import { LONG_GAME, THREEFOLD_CLAIM_PLY, THREEFOLD_GAME } from "./chess-constructed";
import { GAME_A, GAME_B, type SampleGame } from "./chess-sample-games";
import { SIGN_IN_ERRORS } from "../../src/apps/kit/copy";
import { SAMPLE_DATES, SAMPLE_MODELS, SAMPLE_RECORDS, screenFixtures, type FixtureSet } from "./types";

const m = SAMPLE_MODELS;

/** The real opponents, by display name and maker only. */
export const REAL = {
  mini: { id: "sample/gpt-4-1-mini", name: GAME_A.black.name, makerName: GAME_A.black.maker },
  fable: { id: "sample/claude-fable-5-2", name: GAME_B.white.name, makerName: GAME_B.white.maker },
  astra: { id: "sample/gpt-6-astra", name: GAME_B.black.name, makerName: GAME_B.black.maker },
} as const satisfies Record<string, AppModel>;

/** Everything a screen shows about one position of a sample game, computed by replaying it. */
export function samplePosition(game: SampleGame, plies: number) {
  const uci = game.plies.map((p) => p.uci);
  const r = replay(uci, plies);
  const board: ChessBoardState = { placement: placementOf(r.position.board), last: r.last, check: checkSquare(r.position) };
  return {
    board,
    fen: r.fen,
    position: r.position,
    sans: game.plies.slice(0, plies).map((p) => p.san),
    captured: { white: r.takenByWhite, black: r.takenByBlack },
    material: materialBalance(r.position.board),
  };
}

/** Props for the play screen at one point of a sample game. */
function playAt(game: SampleGame, plies: number, side: ChessSide, opponent: AppModel, rest: Partial<ChessPlayProps> = {}): ChessPlayProps {
  const p = samplePosition(game, plies);
  return { opponent, side, board: p.board, sans: p.sans, captured: p.captured, material: p.material, phase: "your-move", ...rest };
}

/** Play while viewing an earlier half-move: board, captured and material follow the viewed position. */
function viewingAt(game: SampleGame, plies: number, view: number, side: ChessSide, opponent: AppModel, rest: Partial<ChessPlayProps> = {}): ChessPlayProps {
  const now = samplePosition(game, plies), seen = samplePosition(game, view);
  return { opponent, side, board: seen.board, sans: now.sans, captured: seen.captured, material: seen.material, phase: "viewing", viewing: view, ...rest };
}

/** The model's words, kept only on the model's half-moves: the person's side has none. */
function modelWords(game: SampleGame, side: ChessSide): (string | null)[] {
  return game.plies.map((p, index) => ((index + 1) % 2 === 1 ? "white" : "black") === side ? null : p.words);
}

function replayAt(game: SampleGame, ply: number, side: ChessSide, opponent: AppModel, result: string, rest: Partial<ChessReplayProps> = {}): ChessReplayProps {
  return { opponent, side, date: game.date, result, sans: game.plies.map((p) => p.san), words: modelWords(game, side), ply, board: samplePosition(game, ply).board, ...rest };
}

const A = GAME_A, B = GAME_B, LONG = LONG_GAME, THREE = THREEFOLD_GAME;
const A_RESULT = "Won, checkmate", B_RESULT = "Lost, checkmate", LONG_RESULT = "Drawn, move limit";
const selectA = samplePosition(A, 12), dragA = samplePosition(A, 2), promoB = samplePosition(B, 88);
const HANDLE = "brisk-bishop-204";
/** Sample server text, for the one state that shows a server line verbatim. Not a real server message. */
const SAMPLE_SERVER_LINE = "session_start_failed: board did not answer within 60s";
/** Share images carry at most 200 characters of a model's words, cut at a word with an ellipsis, as the sample file does. */
const trimQuote = (words: string) => (words.length <= 200 ? words : `${words.slice(0, 199).replace(/\s+\S*$/u, "")}\u2026`);
const featured = { board: samplePosition(B, 105).board, ply: 105, san: B.plies[104]?.san ?? "", speaker: B.white.name, date: B.date };

export const chessFixtures: FixtureSet = [
  screenFixtures(welcomeScreen, [
    { id: "welcome", label: "First launch, signed out", props: { featured } },
    { id: "offline", label: "Signed out and offline", props: { offline: true, featured } },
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
    { id: "authenticator", label: "Two-factor step", props: { mode: "authenticator", code: "" } },
    { id: "authenticator-error", label: "Error: wrong two-factor code", props: { mode: "authenticator", code: "120934", error: true } },
    { id: "code-too-many", label: "Error: too many tries", props: { mode: "email", code: "482913", email: "you@example.com", error: "too-many" } },
  ]),
  screenFixtures(setupScreen, [
    { id: "unset", label: "New account, nothing chosen", props: { handle: HANDLE, visibility: null } },
    { id: "unset-error", label: "Tried to go on without choosing", props: { handle: HANDLE, visibility: null, visibilityError: true } },
    { id: "set", label: "Chosen, bio typed", props: { handle: HANDLE, visibility: "followers", bio: "Plays the Sicilian badly on purpose", location: "Leeds" } },
    { id: "handle-taken", label: "Handle taken", props: { handle: "a-very-long-handle-for-testing-the-field-2026", visibility: "only-you", handleError: SIGN_IN_ERRORS.handleTaken } },
  ]),
  screenFixtures(homeScreen, [
    { id: "new", label: "Signed in, never played", props: { next: { side: "white", opponent: m.atlas, visibility: "everyone" } } },
    { id: "played", label: "Signed in, has played", props: { next: { side: "white", opponent: m.atlas, visibility: "followers", record: SAMPLE_RECORDS.some, lastGame: { board: samplePosition(A, 43).board, ply: 43, san: A.plies[42]?.san ?? "" } } } },
    { id: "your-move", label: "Game in progress, your move", props: { game: { opponent: REAL.mini, side: "white", board: samplePosition(A, 12).board, plies: 12, lastSan: A.plies[11]?.san ?? "" } } },
    { id: "model-move", label: "Game in progress, the model's move", props: { game: { opponent: m.atlas, side: "white", board: samplePosition(A, 13).board, plies: 13, lastSan: A.plies[12]?.san ?? "", waitSeconds: 14 } } },
    { id: "offline", label: "Cached and offline", props: { offline: true, game: { opponent: REAL.mini, side: "white", board: samplePosition(A, 12).board, plies: 12, lastSan: A.plies[11]?.san ?? "" } } },
    { id: "offline-no-game", label: "Offline, no game", props: { offline: true, next: { side: "black", opponent: m.atlas, visibility: "only-you" } } },
    { id: "replace", label: "Another game is active: confirm", props: { confirmReplace: true, game: { opponent: REAL.mini, side: "white", board: samplePosition(A, 12).board, plies: 12, lastSan: A.plies[11]?.san ?? "" } } },
    { id: "long-name", label: "Long opponent name, no maker", props: { next: { side: "black", opponent: m.lyra, visibility: "everyone", record: SAMPLE_RECORDS.many } } },
  ]),
  screenFixtures(opponentsScreen, [
    { id: "by-maker", label: "By maker, every row state", props: { query: "", view: "makers", selected: m.atlas.id, sections: [
      { title: "Example Lab", rows: [{ model: m.atlas, record: SAMPLE_RECORDS.some }, { model: m.nova, record: SAMPLE_RECORDS.some }, { model: m.vega, record: SAMPLE_RECORDS.some }, { model: m.unnamed }] },
      { title: "Northwind Research Collective", rows: [{ model: m.lyra, record: SAMPLE_RECORDS.many }] },
      { title: "Other makers", rows: [{ model: m.orion }] },
    ] } },
    { id: "played", label: "Played", props: { query: "", view: "played", sections: [{ title: "Played", rows: [{ model: m.atlas, record: SAMPLE_RECORDS.some }, { model: m.lyra, record: SAMPLE_RECORDS.many }, { model: m.vega, record: SAMPLE_RECORDS.some }] }] } },
    { id: "search", label: "Search", props: { query: "at", view: "makers", sections: [{ title: "Results", rows: [{ model: m.atlas, record: SAMPLE_RECORDS.some }] }] } },
    { id: "search-none", label: "Search, nothing matches", props: { query: "zz", view: "makers", sections: [] } },
    { id: "played-none", label: "Played, never played", props: { query: "", view: "played", sections: [] } },
    { id: "error", label: "List did not load", props: { query: "", view: "makers", sections: [], error: "The list did not load." } },
  ]),
  screenFixtures(modelScreen, [
    { id: "played", label: "With a record", props: { model: m.atlas, record: SAMPLE_RECORDS.some, games: [
      { outcome: "won", detail: "Checkmate, move 22", side: "white", date: SAMPLE_DATES.recent },
      { outcome: "lost", detail: "Resignation, move 31", side: "black", date: SAMPLE_DATES.older },
      { outcome: "drawn", detail: "Repetition, move 38", side: "white", date: SAMPLE_DATES.older },
    ] } },
    { id: "never", label: "Never played, no maker", props: { model: m.orion, record: null, games: [] } },
    { id: "retired", label: "Retired (fictional)", props: { model: m.vega, record: { won: 1, lost: 0, drawn: 0 }, games: [{ outcome: "won", detail: "Checkmate, move 29", side: "black", date: SAMPLE_DATES.older }] } },
    { id: "unavailable", label: "Unavailable (fictional)", props: { model: m.nova, record: SAMPLE_RECORDS.some, games: [{ outcome: "lost", detail: "Checkmate, move 41", side: "white", date: SAMPLE_DATES.recent }] } },
    { id: "long", label: "Long name, large counts", props: { model: m.lyra, record: SAMPLE_RECORDS.many, games: [{ outcome: "won", detail: "Checkmate, move 22", side: "white", date: SAMPLE_DATES.recent }] } },
    { id: "unnamed", label: "No name from the host", props: { model: m.unnamed, record: null, games: [] } },
  ]),
  screenFixtures(wakingScreen, [
    { id: "waking", label: "Game starting", props: { phase: "waking", opponent: m.atlas, side: "white", seconds: 9 } },
    { id: "joined", label: "Model joined", props: { phase: "joined", opponent: m.atlas, side: "white" } },
    { id: "failed", label: "Game cannot start", props: { phase: "failed", opponent: m.atlas, side: "black", hasLastGame: true } },
    { id: "failed-server", label: "Cannot start, server line", props: { phase: "failed", opponent: m.lyra, side: "white", hasLastGame: true, serverLine: SAMPLE_SERVER_LINE } },
    { id: "failed-never-played", label: "Cannot start, no last game", props: { phase: "failed", opponent: m.atlas, side: "white" } },
  ]),
  screenFixtures(playScreen, [
    { id: "start", label: "Your move, no moves yet", props: playAt(A, 0, "white", REAL.mini) },
    { id: "turn", label: "Your turn", props: playAt(A, 12, "white", REAL.mini) },
    { id: "flipped", label: "Board flipped: name bars move", props: playAt(A, 12, "white", REAL.mini, { flipped: true }) },
    { id: "selected", label: "Piece chosen by tap", props: playAt(A, 12, "white", REAL.mini, { selection: { square: "d4", targets: targetsFrom(selectA.position, "d4") } }) },
    { id: "drag", label: "Piece dragged", props: playAt(A, 2, "white", REAL.mini, { drag: { from: "g1", over: "f3", targets: targetsFrom(dragA.position, "g1") } }) },
    { id: "promotion", label: "Promotion, queen has the focus", props: playAt(B, 88, "white", REAL.astra, { selection: { square: "b7", targets: targetsFrom(promoB.position, "b7") }, overlay: "promotion" }) },
    { id: "promotion-knight", label: "Promotion, knight has the focus", props: playAt(B, 88, "white", REAL.astra, { selection: { square: "b7", targets: targetsFrom(promoB.position, "b7") }, overlay: "promotion", promotionFocus: "n" }) },
    { id: "sending", label: "Move sent, waiting for confirmation", props: playAt(A, 13, "white", REAL.mini, { phase: "sending" }) },
    { id: "model-0", label: "Model to move, under 10 seconds", props: playAt(A, 13, "white", m.atlas, { phase: "model", waitSeconds: 3 }) },
    { id: "model-10", label: "Model thinking, 10 to 30 seconds", props: playAt(A, 13, "white", m.atlas, { phase: "model", waitSeconds: 14 }) },
    { id: "model-30", label: "Model thinking, 30 to 120 seconds", props: playAt(A, 13, "white", m.atlas, { phase: "model", waitSeconds: 47 }) },
    { id: "model-120", label: "Model thinking, over 120 seconds", props: playAt(A, 13, "white", m.atlas, { phase: "model", waitSeconds: 121 }) },
    { id: "model-opens", label: "You are Black, the model opens", props: playAt(B, 0, "black", m.atlas, { phase: "model", waitSeconds: 2 }) },
    { id: "check", label: "In check", props: playAt(A, 16, "white", REAL.mini) },
    { id: "check-black", label: "In check as Black", props: playAt(B, 39, "black", REAL.fable) },
    { id: "draw-claim", label: "Draw claim: threefold repetition (constructed)", props: playAt(THREE, THREEFOLD_CLAIM_PLY, "white", m.atlas, { drawClaim: true }) },
    { id: "viewing", label: "Viewing an earlier move", props: viewingAt(A, 24, 7, "white", REAL.mini) },
    { id: "score", label: "All the moves, mid-game", props: playAt(A, 24, "white", REAL.mini, { overlay: "score" }) },
    { id: "score-long", label: "All the moves, near the move limit (constructed)", props: playAt(LONG, 238, "white", m.atlas, { overlay: "score" }) },
    { id: "near-limit", label: "Your move, half-move 239 (constructed)", props: playAt(LONG, 238, "white", m.atlas) },
    { id: "reconnecting", label: "Connection lost, under 8 seconds", props: playAt(A, 12, "white", REAL.mini, { phase: "reconnecting" }) },
    { id: "offline", label: "Connection lost, over 8 seconds", props: playAt(A, 12, "white", REAL.mini, { phase: "offline" }) },
    { id: "changed", label: "Game changed on another device", props: playAt(A, 14, "white", REAL.mini, { phase: "changed" }) },
    { id: "unconfirmed", label: "Previous move unconfirmed", props: playAt(A, 13, "white", REAL.mini, { phase: "unconfirmed" }) },
    { id: "signed-out", label: "Sign-in expired mid-game", props: playAt(A, 12, "white", REAL.mini, { phase: "signed-out" }) },
    { id: "over", label: "The final move", props: playAt(A, 43, "white", REAL.mini, { phase: "over", overLine: "Checkmate." }) },
    { id: "menu", label: "Game menu", props: playAt(A, 12, "white", REAL.mini, { overlay: "menu" }) },
    { id: "copied", label: "FEN copied", props: playAt(A, 12, "white", REAL.mini, { copied: "FEN" }) },
    { id: "resign", label: "Resign confirm, thirteen pieces taken", props: playAt(B, 89, "black", REAL.fable, { overlay: "resign" }) },
    { id: "long-name", label: "Long opponent name, thinking", props: playAt(A, 13, "white", m.lyra, { phase: "model", waitSeconds: 22 }) },
  ]),
  screenFixtures(resultScreen, [
    { id: "won", label: "1. Checkmate, won", props: { opponent: REAL.mini, side: "white", ending: "won-checkmate", plies: 43, date: A.date, board: samplePosition(A, 43).board, record: { won: 1, lost: 0, drawn: 0 }, visibility: "everyone" } },
    { id: "lost", label: "1. Checkmate, lost", props: { opponent: REAL.fable, side: "black", ending: "lost-checkmate", plies: 107, date: B.date, board: samplePosition(B, 107).board, record: { won: 0, lost: 1, drawn: 0 }, visibility: "everyone" } },
    { id: "stalemate", label: "2. Stalemate (no sample position)", props: { opponent: m.atlas, side: "white", ending: "stalemate", plies: 121, date: SAMPLE_DATES.recent, record: SAMPLE_RECORDS.some, visibility: "followers" } },
    { id: "insufficient", label: "3. Insufficient material", props: { opponent: m.atlas, side: "black", ending: "insufficient", plies: 98, date: SAMPLE_DATES.recent, record: SAMPLE_RECORDS.some, visibility: "followers" } },
    { id: "repetition", label: "4. Repetition, claimed (constructed)", props: { opponent: m.atlas, side: "white", ending: "repetition", plies: THREEFOLD_CLAIM_PLY, date: THREE.date, board: samplePosition(THREE, THREEFOLD_CLAIM_PLY).board, record: { won: 3, lost: 5, drawn: 2 }, visibility: "only-you" } },
    { id: "move-rule", label: "5. Move rule", props: { opponent: m.atlas, side: "white", ending: "move-rule", plies: 187, date: SAMPLE_DATES.recent, record: SAMPLE_RECORDS.some, visibility: "everyone" } },
    { id: "move-limit", label: "6. Move limit (constructed)", props: { opponent: m.atlas, side: "white", ending: "move-limit", plies: 240, date: LONG.date, board: samplePosition(LONG, 240).board, record: SAMPLE_RECORDS.some, visibility: "everyone" } },
    { id: "resigned", label: "7. Resignation", props: { opponent: REAL.fable, side: "black", ending: "resigned", plies: 89, date: B.date, board: samplePosition(B, 89).board, record: { won: 0, lost: 1, drawn: 0 }, visibility: "everyone" } },
    { id: "win-claimed", label: "8. Win claimed after a long wait", props: { opponent: m.atlas, side: "white", ending: "win-claimed", plies: 33, date: SAMPLE_DATES.recent, board: samplePosition(A, 33).board, record: SAMPLE_RECORDS.some, visibility: "everyone" } },
    { id: "model-unavailable", label: "9. Model unavailable", props: { opponent: m.atlas, side: "white", ending: "model-unavailable", plies: 21, date: SAMPLE_DATES.recent, board: samplePosition(A, 21).board, visibility: "everyone" } },
    { id: "abandoned", label: "10. Closed after seven days", props: { opponent: m.atlas, side: "white", ending: "abandoned", plies: 9, date: SAMPLE_DATES.older, board: samplePosition(A, 9).board, visibility: "everyone" } },
    { id: "ended", label: "11. Ended by you", props: { opponent: m.atlas, side: "white", ending: "ended", plies: 5, date: SAMPLE_DATES.recent, board: samplePosition(A, 5).board, visibility: "everyone" } },
    { id: "replay-pending", label: "Replay still being published", props: { opponent: REAL.mini, side: "white", ending: "won-checkmate", plies: 43, date: A.date, board: samplePosition(A, 43).board, record: { won: 1, lost: 0, drawn: 0 }, visibility: "everyone", replayPending: true } },
    { id: "ask", label: "The one notification request", props: { opponent: REAL.mini, side: "white", ending: "won-checkmate", plies: 43, date: A.date, board: samplePosition(A, 43).board, record: { won: 1, lost: 0, drawn: 0 }, visibility: "everyone", askNotifications: true } },
    { id: "pgn-copied", label: "PGN copied", props: { opponent: REAL.mini, side: "white", ending: "won-checkmate", plies: 43, date: A.date, board: samplePosition(A, 43).board, record: { won: 1, lost: 0, drawn: 0 }, visibility: "everyone", copied: "PGN" } },
    { id: "fen-copied", label: "FEN copied", props: { opponent: REAL.fable, side: "black", ending: "lost-checkmate", plies: 107, date: B.date, board: samplePosition(B, 107).board, record: { won: 0, lost: 1, drawn: 0 }, visibility: "only-you", copied: "FEN" } },
    { id: "long-name", label: "Long opponent name", props: { opponent: m.lyra, side: "white", ending: "move-rule", plies: 187, date: SAMPLE_DATES.recent, record: SAMPLE_RECORDS.many, visibility: "everyone" } },
  ]),
  screenFixtures(replayScreen, [
    { id: "words", label: "Move with reasoning, a named square", props: replayAt(A, 4, "white", REAL.mini, A_RESULT) },
    { id: "start", label: "At the start", props: replayAt(A, 0, "white", REAL.mini, A_RESULT) },
    { id: "person", label: "Your own move", props: replayAt(A, 13, "white", REAL.mini, A_RESULT) },
    { id: "playing", label: "Playing", props: replayAt(A, 22, "white", REAL.mini, A_RESULT, { playing: true }) },
    { id: "sheet", label: "Share, copy and flip", props: replayAt(A, 22, "white", REAL.mini, A_RESULT, { sheet: true }) },
    { id: "pgn-copied", label: "PGN copied", props: replayAt(A, 22, "white", REAL.mini, A_RESULT, { copied: "PGN" }) },
    { id: "fen-copied", label: "FEN copied", props: replayAt(A, 22, "white", REAL.mini, A_RESULT, { copied: "FEN" }) },
    { id: "flipped", label: "Flipped", props: replayAt(A, 16, "white", REAL.mini, A_RESULT, { flipped: true }) },
    { id: "moves", label: "All the moves", props: replayAt(A, 12, "white", REAL.mini, A_RESULT, { view: "moves" }) },
    { id: "silent-start", label: "Silent stretch: the start", props: replayAt(B, 0, "black", REAL.fable, B_RESULT) },
    { id: "silent-39", label: "Silent stretch: move 20", props: replayAt(B, 39, "black", REAL.fable, B_RESULT) },
    { id: "silent-87", label: "Silent stretch: its last move", props: replayAt(B, 87, "black", REAL.fable, B_RESULT) },
    { id: "words-begin", label: "Silent stretch: the words begin", props: replayAt(B, 89, "black", REAL.fable, B_RESULT) },
    { id: "sample-words", label: "Longest words in the real sample", props: replayAt(B, 97, "black", REAL.fable, B_RESULT) },
    { id: "long-words", label: "Long words, over 600 characters (constructed)", props: replayAt(LONG, 230, "white", m.atlas, LONG_RESULT) },
    { id: "long-words-open", label: "Long words, read in full", props: replayAt(LONG, 230, "white", m.atlas, LONG_RESULT, { wordsOpen: true }) },
    { id: "ke6", label: "Words naming squares", props: replayAt(B, 105, "black", REAL.fable, B_RESULT) },
    { id: "end", label: "At the end", props: replayAt(B, 107, "black", REAL.fable, B_RESULT) },
    { id: "long-moves", label: "All the moves of a 240 half-move game (constructed)", props: replayAt(LONG, 230, "white", m.atlas, LONG_RESULT, { view: "moves" }) },
    { id: "sample-moves", label: "All the moves of the longest real sample", props: replayAt(B, 105, "black", REAL.fable, B_RESULT, { view: "moves" }) },
  ]),
  screenFixtures(gamesScreen, [
    { id: "newest", label: "History", props: { view: "newest", totals: { won: 1, lost: 2, drawn: 1 }, rows: [
      { opponent: m.atlas, outcome: "your-move", detail: "Move 7", side: "white", date: SAMPLE_DATES.today },
      { opponent: REAL.mini, outcome: "won", detail: "Checkmate, move 22", side: "white", date: A.date },
      { opponent: REAL.fable, outcome: "lost", detail: "Checkmate, move 54", side: "black", date: B.date },
      { opponent: m.lyra, outcome: "drawn", detail: "Repetition, move 38", side: "white", date: SAMPLE_DATES.older },
      { opponent: m.vega, outcome: "lost", detail: "Resignation, move 31", side: "black", date: SAMPLE_DATES.older },
      { opponent: m.orion, outcome: "won", outcomeLabel: "Claimed", detail: "Win claimed, move 17", side: "black", date: SAMPLE_DATES.older },
      { opponent: m.nova, outcome: "no-result", detail: "Model unavailable, move 6", side: "white", date: SAMPLE_DATES.older },
    ] } },
    { id: "by-model", label: "History, by model", props: { view: "models", totals: { won: 1, lost: 2, drawn: 1 }, rows: [{ opponent: REAL.mini, outcome: "won", detail: "Checkmate, move 22", side: "white", date: A.date }], models: [
      { model: m.atlas, record: SAMPLE_RECORDS.some }, { model: m.lyra, record: SAMPLE_RECORDS.many }, { model: m.vega, record: { won: 0, lost: 1, drawn: 0 } }, { model: m.orion, record: SAMPLE_RECORDS.none },
    ] } },
    { id: "offline", label: "Cached and offline", props: { view: "newest", offline: true, totals: { won: 1, lost: 1, drawn: 0 }, rows: [
      { opponent: REAL.mini, outcome: "won", detail: "Checkmate, move 22", side: "white", date: A.date },
      { opponent: REAL.fable, outcome: "lost", detail: "Checkmate, move 54", side: "black", date: B.date, offline: true },
    ] } },
    { id: "empty", label: "Empty", props: { view: "newest", rows: [] } },
  ]),
  screenFixtures(settingsScreen, [
    { id: "list", label: "Settings, notifications not asked", props: { view: "list", handle: HANDLE, theme: "system", sound: false, haptics: true, coordinates: true, notifications: "not-asked", visibility: "everyone", email: "you@example.com" } },
    { id: "list-on", label: "Sound on, notifications on", props: { view: "list", handle: HANDLE, theme: "club", sound: true, haptics: false, coordinates: false, notifications: "on", visibility: "only-you", email: "a.very.long.address.for.testing@example-domain-for-the-catalogue.co.uk" } },
    { id: "appearance", label: "Appearance, nothing picked", props: { view: "appearance", handle: HANDLE, theme: "system", sound: false, haptics: true, coordinates: true, notifications: "on", visibility: "everyone", email: "you@example.com" } },
    { id: "appearance-picked", label: "Appearance, Midnight picked", props: { view: "appearance", handle: HANDLE, theme: "midnight", sound: false, haptics: true, coordinates: true, notifications: "on", visibility: "everyone", email: "you@example.com" } },
    { id: "account", label: "Account details", props: { view: "account", handle: HANDLE, theme: "system", sound: false, haptics: true, coordinates: true, notifications: "on", visibility: "everyone", email: "you@example.com",
      twoFactor: { on: true, recoveryCodes: 8 },
      signInMethods: [{ label: "Email code", value: "Always on" }, { label: "Google", value: "Linked" }, { label: "GitHub", value: "Not linked" }, { label: "Apple", value: "Not linked" }] } },
  ]),
  screenFixtures(notificationsScreen, [
    { id: "not-asked", label: "Not yet asked", props: { state: "not-asked" } },
    { id: "on", label: "Allowed, with recent", props: { state: "on", items: [{ line: "Atlas 2 has moved. Your move.", date: SAMPLE_DATES.today }, { line: "The replay of your game against Orion is ready.", date: SAMPLE_DATES.recent }] } },
    { id: "on-empty", label: "Allowed, none to show", props: { state: "on", items: [] } },
    { id: "off", label: "Refused on the phone", props: { state: "off" } },
  ]),
  screenFixtures(rulesScreen, [{ id: "rules", label: "Rules only, one line each", props: {} }]),
  screenFixtures(shareScreen, [
    { id: "won", label: "A win, public", props: { outcome: "won", handle: HANDLE, opponent: A.black.name, detail: "Checkmate, move 22.", date: A.date, side: "white", board: samplePosition(A, 43).board, quote: { words: A.plies[41]?.words ?? "", speaker: A.black.name }, named: namedSquares(A.plies[41]?.words), isPublic: true } },
    { id: "lost", label: "A loss, public", props: { outcome: "lost", handle: HANDLE, opponent: B.white.name, detail: "Checkmate, move 54.", date: B.date, side: "black", board: samplePosition(B, 107).board, quote: { words: B.plies[106]?.words ?? "", speaker: B.white.name }, named: namedSquares(B.plies[106]?.words), isPublic: true } },
    { id: "not-public", label: "A win, game not public", props: { outcome: "won", handle: HANDLE, opponent: A.black.name, detail: "Checkmate, move 22.", date: A.date, side: "white", board: samplePosition(A, 43).board, quote: { words: A.plies[41]?.words ?? "", speaker: A.black.name }, named: namedSquares(A.plies[41]?.words), isPublic: false } },
    { id: "drawn", label: "A draw by repetition (constructed)", props: { outcome: "drawn", handle: HANDLE, opponent: m.atlas.name, detail: "Repetition, move 5.", date: THREE.date, side: "white", board: samplePosition(THREE, THREEFOLD_CLAIM_PLY).board, isPublic: true } },
    { id: "long-quote", label: "A draw at the move limit, quote at the 200-character trim (constructed)", props: { outcome: "drawn", handle: HANDLE, opponent: m.atlas.name, detail: "Move limit, move 120.", date: LONG.date, side: "white", board: samplePosition(LONG, 240).board, quote: { words: trimQuote(LONG.plies[229]?.words ?? ""), speaker: m.atlas.name }, isPublic: true } },
    { id: "won-dark", label: "A win, image in Classic Dark", props: { outcome: "won", handle: HANDLE, opponent: A.black.name, detail: "Checkmate, move 22.", date: A.date, side: "white", board: samplePosition(A, 43).board, quote: { words: A.plies[41]?.words ?? "", speaker: A.black.name }, isPublic: true, imageTheme: "classic-dark" } },
]),
];
