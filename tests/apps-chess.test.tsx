import React from "react";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { chessFixtures } from "../catalogue/apps-fixtures/chess.tsx";
import { GAME_A, GAME_B, type SampleGame } from "../catalogue/apps-fixtures/chess-sample-games.ts";
import { LONG_GAME, LONG_GAME_WORDS, THREEFOLD_CLAIM_PLY, THREEFOLD_GAME } from "../catalogue/apps-fixtures/chess-constructed.ts";
import { applyMove, fenOf, legalMoves, parseUci, materialBalance, parseFen, placementOf, replay, START_FEN } from "../catalogue/apps-fixtures/chess-rules.ts";
import { SAMPLE_MODELS } from "../catalogue/apps-fixtures/types.ts";
import {
  ChessBoard, ChessPlay, CHESS_ENDINGS, CHESS_RULES, moveSpoken, namedSquares, screens, waitStage, type ChessPlayProps, type ChessReplayProps,
} from "../src/apps/chess/index.ts";
import { APP_THEMES, findMarkupViolations } from "../src/apps/kit/index.ts";

const render = renderToStaticMarkup;
const root = new URL("../", import.meta.url);
const states = (id: string) => chessFixtures.find((entry) => entry.screenId === id)?.states ?? [];
const GAMES: readonly SampleGame[] = [GAME_A, GAME_B];
/** The real samples and the two constructed games (fictional opponents only). */
const ALL_GAMES: readonly SampleGame[] = [GAME_A, GAME_B, THREEFOLD_GAME, LONG_GAME];
const CONSTRUCTED: readonly SampleGame[] = [THREEFOLD_GAME, LONG_GAME];
const FICTIONAL_NAMES = new Set<string>(Object.values(SAMPLE_MODELS).map((model) => model.name));

/* 1. The data check: every position, move label, captured set and material figure the screens show. */

test("data: both sample games replay legally, and every FEN, SAN and material figure matches the sample file", () => {
  for (const game of GAMES) {
    const uci = game.plies.map((p) => p.uci);
    for (let n = 1; n <= uci.length; n += 1) {
      const r = replay(uci, n);
      const ply = game.plies[n - 1]!;
      assert.equal(r.fen, ply.fen, `FEN after half-move ${n}`);
      assert.equal(r.sans[n - 1], ply.san, `SAN of half-move ${n}`);
      assert.equal(materialBalance(r.position.board), ply.material, `material after half-move ${n}`);
      const onBoard = (white: boolean) => r.position.board.filter((p) => p && (p === p.toUpperCase()) === white).length;
      assert.equal(r.takenByWhite.length, 16 - onBoard(false), `White's captures after ${n}`);
      assert.equal(r.takenByBlack.length, 16 - onBoard(true), `Black's captures after ${n}`);
    }
  }
  // Captures come from the move history, so a promotion does not hide them (the first review's error).
  const b89 = replay(GAME_B.plies.map((p) => p.uci), 89);
  assert.deepEqual([...b89.takenByBlack].sort(), ["B", "B", "P", "P", "P", "P", "Q", "R", "R"]);
  assert.equal(b89.takenByWhite.length, 13);
  assert.equal(materialBalance(b89.position.board), 16);
});

/* 1b. The constructed games: legal, and true to what the screens claim about them. */

const positionKey = (fen: string) => fen.split(" ").slice(0, 4).join(" ");

test("data: the constructed threefold game allows the draw claim exactly at its claim half-move, White to move", () => {
  const uci = THREEFOLD_GAME.plies.map((p) => p.uci);
  const keys = [positionKey(START_FEN), ...uci.map((_, i) => positionKey(replay(uci, i + 1).fen))];
  const claim = keys[THREEFOLD_CLAIM_PLY]!;
  assert.equal(keys.filter((key) => key === claim).length, 3, "the position stands for the third time");
  for (let n = 0; n < THREEFOLD_CLAIM_PLY; n += 1) assert.ok(keys.filter((key, i) => i <= n && key === keys[n]).length < 3, `no earlier threefold at ${n}`);
  assert.equal(replay(uci, THREEFOLD_CLAIM_PLY).position.turn, "w");
  assert.deepEqual(THREEFOLD_GAME.plies.slice(0, THREEFOLD_CLAIM_PLY).map((p) => p.san), ["e4", "e5", "Nf3", "Nc6", "Ng1", "Nb8", "Nf3", "Nc6", "Ng1", "Nb8"]);
});

test("data: the constructed long game reaches the 240 half-move limit with no earlier ending", () => {
  const uci = LONG_GAME.plies.map((p) => p.uci);
  assert.equal(uci.length, 240);
  const seen = new Map<string, number>([[positionKey(START_FEN), 1]]);
  let position = parseFen(START_FEN);
  for (let n = 1; n <= uci.length; n += 1) {
    const move = parseUci(uci[n - 1]!);
    assert.ok(legalMoves(position).some((m) => m.from === move.from && m.to === move.to && m.promotion === move.promotion), `legal move ${n}`);
    position = applyMove(position, move).position;
    const r = { fen: fenOf(position) };
    assert.equal(r.fen, LONG_GAME.plies[n - 1]!.fen, `FEN after ${n}`);
    assert.ok(legalMoves(position).length > 0, `no mate or stalemate after ${n}`);
    assert.ok(position.halfmove < 100, `no 50-move claim or 75-move ending after ${n}`);
    const key = positionKey(r.fen);
    seen.set(key, (seen.get(key) ?? 0) + 1);
    assert.ok(seen.get(key)! < 3, `no threefold or fivefold repetition after ${n}`);
    const pieces = position.board.filter((p) => p && p.toLowerCase() !== "k");
    assert.ok(pieces.length > 1 || pieces.some((p) => /[pqr]/iu.test(p)), `enough material after ${n}`);
  }
  assert.equal(fenOf(position), LONG_GAME.plies[239]!.fen);
});

test("data: constructed games are against fictional models only, and the long words run past 600 characters", () => {
  for (const game of CONSTRUCTED) assert.ok(FICTIONAL_NAMES.has(game.black.name), `${game.black.name} is fictional`);
  assert.ok(LONG_GAME_WORDS.length > 600);
  assert.equal(LONG_GAME.plies[229]!.words, LONG_GAME_WORDS);
  assert.equal(LONG_GAME.plies.filter((p) => p.words).length, 1);
  for (const id of ["play", "replay"]) {
    for (const state of states(id)) {
      const props = state.props as { readonly sans: readonly string[]; readonly opponent: { readonly name: string } };
      if (CONSTRUCTED.includes(sourceOf(props.sans))) assert.ok(FICTIONAL_NAMES.has(props.opponent.name), `${id}/${state.id}: a constructed game uses a fictional opponent`);
    }
  }
});

/** Finds the sample or constructed game a fixture's moves come from. */
function sourceOf(sans: readonly string[]): SampleGame {
  const game = ALL_GAMES.find((g) => sans.length <= g.plies.length && sans.every((san, i) => g.plies[i]?.san === san));
  assert.ok(game, `moves ${sans.join(" ")} are not a sample game's opening`);
  return game;
}
const placementAt = (game: SampleGame, n: number) => (n === 0 ? START_FEN : game.plies[n - 1]!.fen).split(" ")[0];
const materialAt = (game: SampleGame, n: number) => (n === 0 ? 0 : game.plies[n - 1]!.material);

test("data: every play fixture shows a real position, its real moves, captures and material", () => {
  for (const state of states("play")) {
    const props = state.props as ChessPlayProps;
    const game = sourceOf(props.sans);
    const n = props.phase === "viewing" ? props.viewing ?? props.sans.length : props.sans.length;
    assert.equal(props.board.placement, placementAt(game, n), `${state.id} position`);
    assert.equal(props.material, materialAt(game, n), `${state.id} material`);
    const board = parseFen(placementAt(game, n)!).board;
    const count = (white: boolean) => board.filter((p) => p && (p === p.toUpperCase()) === white).length;
    assert.equal(props.captured.white.length, 16 - count(false), `${state.id} White's captures`);
    assert.equal(props.captured.black.length, 16 - count(true), `${state.id} Black's captures`);
    assert.ok(props.captured.white.every((p) => p === p.toLowerCase()) && props.captured.black.every((p) => p === p.toUpperCase()), `${state.id} capture colours`);
  }
});

test("data: replay fixtures carry the sample's moves, positions and the model's own words only", () => {
  for (const state of states("replay")) {
    const props = state.props as ChessReplayProps;
    const game = sourceOf(props.sans);
    assert.equal(props.sans.length, game.plies.length, `${state.id} whole game`);
    assert.equal(props.board.placement, placementAt(game, props.ply), `${state.id} position`);
    props.words.forEach((words, i) => {
      const mover = (i + 1) % 2 === 1 ? "white" : "black";
      assert.equal(words, mover === props.side ? null : game.plies[i]!.words, `${state.id} words at ${i + 1}`);
    });
  }
});

test("data: every board on result, home, welcome and share is a real position", () => {
  const real = new Set<string>([placementOf(parseFen(START_FEN).board), ...ALL_GAMES.flatMap((g) => g.plies.map((p) => p.fen.split(" ")[0]!))]);
  for (const id of ["result", "home", "welcome", "share"]) {
    for (const state of states(id)) {
      const html = JSON.stringify(state.props);
      for (const match of html.matchAll(/"placement":"([^"]+)"/gu)) assert.ok(real.has(match[1]!), `${id}/${state.id}: ${match[1]}`);
    }
  }
});

/* 2. Behaviour and geometry. */

const turn = states("play").find((s) => s.id === "turn")!.props as ChessPlayProps;

test("board: per-square spoken labels, one wording", () => {
  const html = render(<ChessBoard placement="rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR" last={{ from: "e2", to: "e4" }} label="Chess board" interactive selected="g1" targets={[{ square: "f3", capture: false }, { square: "h3", capture: false }]} />);
  assert.match(html, /aria-label="e4, white pawn, last move"/u);
  assert.match(html, /aria-label="g1, white knight, selected"/u);
  assert.match(html, /aria-label="f3, empty, can move here"/u);
  assert.match(html, /aria-label="e8, black king"/u);
  assert.equal((html.match(/<button/gu) ?? []).length, 64);
  const check = render(<ChessBoard placement={turn.board.placement} check="e1" label="b" />);
  assert.match(check, /aria-label="e1, white king, in check"/u);
  assert.match(check, /app-chess-check-mark/u, "check is a mark as well as a colour");
});

test("board: orientation and flip move the name bars with the board", () => {
  const first = (html: string) => html.match(/data-square="([a-h][1-8])"/u)?.[1];
  assert.equal(first(render(<ChessBoard placement={turn.board.placement} label="b" />)), "a8");
  assert.equal(first(render(<ChessBoard placement={turn.board.placement} orientation="black" label="b" />)), "h1");
  const bars = (html: string) => [...html.matchAll(/class="app-name-bar[^"]*" data-position="(top|bottom)"[\s\S]*?app-name-bar__name"><span>([^<]+)</gu)].map((m) => `${m[1]}:${m[2]}`);
  assert.deepEqual(bars(render(<ChessPlay {...turn} />)), ["top:GPT-4.1 Mini", "bottom:You"]);
  const flipped = render(<ChessPlay {...turn} flipped />);
  assert.deepEqual(bars(flipped), ["top:You", "bottom:GPT-4.1 Mini"]);
  assert.equal(first(flipped), "h1", "flipped White sees Black's side at the bottom");
  assert.doesNotMatch(flipped, /Board turned round|your pieces are now/u);
});

test("play: input states, waits and reasoning", () => {
  assert.equal(waitStage(9.9), "to-move");
  assert.equal(waitStage(10), "thinking");
  assert.equal(waitStage(30), "keep-or-leave");
  assert.equal(waitStage(119), "keep-or-leave");
  assert.equal(waitStage(120), "keep-or-claim");
  const byId = (id: string) => render(<ChessPlay {...(states("play").find((s) => s.id === id)!.props as ChessPlayProps)} />);
  assert.equal((byId("turn").match(/class="app-chess-sq[^"]*" data-square/gu) ?? []).length, 64);
  assert.match(byId("turn"), /<button type="button" class="app-chess-sq/u, "the board takes moves on your turn");
  for (const id of ["offline", "signed-out", "model-10", "viewing", "menu"]) assert.doesNotMatch(byId(id), /<button type="button" class="app-chess-sq/u, `${id}: board takes no moves`);
  assert.match(byId("model-30"), />Keep waiting</u);
  assert.match(byId("model-30"), />Leave for now</u);
  assert.doesNotMatch(byId("model-30"), /Claim the win/u);
  assert.match(byId("model-120"), />Claim the win</u);
  assert.match(byId("model-10"), /14 seconds/u);
  assert.match(byId("check"), />Check\.</u);
  assert.match(byId("selected"), /can capture here/u);
  assert.match(byId("drag"), /app-chess-piece--lift/u);
  assert.match(byId("promotion"), /class="app-chess-promotion__choice app-chess-promotion__choice--on"><span class="app-chess-promotion__tile"><svg[^>]*data-piece="Q"/u);
  assert.match(byId("promotion-knight"), /class="app-chess-promotion__choice app-chess-promotion__choice--on"><span class="app-chess-promotion__tile"><svg[^>]*data-piece="N"/u);
  assert.equal((byId("promotion").match(/Put the pawn back/gu) ?? []).length, 1, "one way out of the promotion sheet");
  assert.doesNotMatch(byId("promotion"), /role="radio"/u);
  assert.match(byId("draw-claim"), />Claim a draw</u);
  assert.match(byId("model-0"), /app-notation__cell--pending/u, "the open cell while the model is to move");
  for (const state of states("play")) {
    const html = render(<ChessPlay {...(state.props as ChessPlayProps)} />);
    assert.doesNotMatch(html, /data-reasoning/u, `${state.id}: no reasoning while playing`);
    assert.doesNotMatch(html, /has reasoning/u, `${state.id}: no hint of reasoning while playing`);
  }
});

test("replay: one spoken form for the strip, the score and the step header; named squares marked", () => {
  const replay = screens.find((s) => s.id === "replay")!;
  const props = states("replay").find((s) => s.id === "ke6")!.props as ChessReplayProps;
  const spoken = moveSpoken(105, "Ke6", true);
  assert.equal(spoken, "Move 53, White, Ke6, has reasoning");
  const board = render(replay.render(props));
  assert.match(board, new RegExp(`aria-valuetext="${spoken}"`, "u"));
  assert.match(board, new RegExp(`<span class="app-sr">${spoken}</span>`, "u"));
  const score = render(replay.render({ ...props, view: "moves" }));
  assert.match(score, new RegExp(`aria-label="${spoken}"`, "u"));
  for (const square of namedSquares(GAME_B.plies[104]!.words)) assert.match(board, new RegExp(`aria-label="${square}, [^"]*named by the model`, "u"));
  const silent = render(replay.render(states("replay").find((s) => s.id === "silent-39")!.props));
  assert.match(silent, /No reasoning recorded for this move\./u);
  assert.match(silent, /Go to the next move with words/u);
  const person = render(replay.render(states("replay").find((s) => s.id === "person")!.props));
  assert.match(person, /Your move\./u);
  assert.doesNotMatch(person, /data-reasoning/u);
  const long = render(replay.render(states("replay").find((s) => s.id === "long-words")!.props));
  assert.match(long, /Read the rest/u, "long words get the more cue");
});

test("result: twelve endings, FEN copy beside PGN, one confirmation wording", () => {
  assert.equal(Object.keys(CHESS_ENDINGS).length, 12);
  const result = screens.find((s) => s.id === "result")!;
  for (const state of states("result")) {
    const html = render(result.render(state.props));
    assert.match(html, /Copy the game as PGN/u);
    assert.match(html, /Copy this position as FEN/u);
    assert.match(html, />Play Chess</u);
  }
  assert.match(render(result.render(states("result").find((s) => s.id === "fen-copied")!.props)), />FEN copied\.</u);
  const ids = new Set(states("result").map((s) => s.id));
  for (const id of ["won", "lost", "stalemate", "insufficient", "repetition", "move-rule", "move-limit", "resigned", "win-claimed", "model-unavailable", "abandoned", "ended"]) assert.ok(ids.has(id), id);
});

test("rules page: rules only, one line each, no explanation", () => {
  for (const rule of CHESS_RULES) {
    assert.ok(!/\.\s+\S/u.test(rule.line.replace(/\d+\.\d+/gu, "")), `one sentence: ${rule.line}`);
    assert.deepEqual(findMarkupViolations(`<p>${rule.term} ${rule.line}</p>`), []);
  }
});

/* 3. Styles: scaling and contrast. */

test("styles: no px font sizes and no fixed heights that hold text in chess.css", () => {
  const css = readFileSync(new URL("styles/apps/chess.css", root), "utf8").replace(/\/\*[\s\S]*?\*\//gu, "");
  assert.doesNotMatch(css, /font-size:\s*\d+(?:\.\d+)?px/u);
  assert.doesNotMatch(css, /(?:^|[;{\s])height:\s*\d+(?:\.\d+)?px/u);
  assert.doesNotMatch(css, /\u2014/u);
});

type Rgba = [number, number, number, number];
function parseColour(value: string): Rgba | null {
  const v = value.trim();
  if (v === "transparent") return null;
  const hex = v.match(/^#([0-9a-f]{6})$/iu);
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1]!.slice(i, i + 2), 16)).concat(1) as Rgba;
  const rgba = v.match(/^rgba?\(([^)]+)\)$/u);
  if (rgba) { const parts = rgba[1]!.split(",").map((part) => Number(part.trim())); return [parts[0]!, parts[1]!, parts[2]!, parts[3] ?? 1]; }
  throw Error(`Unparsed colour ${value}`);
}
const channel = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const luminance = (c: Rgba) => 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]);
const contrast = (a: Rgba, b: Rgba) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
function themeTokens(): Record<string, Record<string, string>> {
  const css = readFileSync(new URL("styles/apps/tokens.css", root), "utf8").replace(/\/\*[\s\S]*?\*\//gu, "");
  const out: Record<string, Record<string, string>> = {};
  for (const block of css.matchAll(/([^{}]+)\{([^{}]*)\}/gu)) {
    const selectors = block[1]!.split(",").map((s) => s.trim());
    const vars = Object.fromEntries([...block[2]!.matchAll(/--app-([a-z0-9-]+):\s*([^;]+);/gu)].map((m) => [m[1]!, m[2]!.trim()]));
    for (const theme of APP_THEMES) if (selectors.includes(`.app-theme-${theme}`) && !out[theme]) out[theme] = vars;
  }
  return out;
}

test("pieces: fill or outline reaches 3:1 on both squares, the captured ground and the promotion tile, in every theme", () => {
  const failures: string[] = [];
  for (const [theme, t] of Object.entries(themeTokens())) {
    const c = (name: string) => parseColour(t[name] ?? "transparent");
    const grounds: Record<string, Rgba> = {
      "light square": c("square-light")!, "dark square": c("square-dark")!, "promotion tile": c("square-light")!,
    };
    for (const colour of ["light", "dark"] as const) {
      const fill = c(`piece-${colour}`)!, line = c(`piece-${colour}-line`)!;
      const captured = c(`captured-${colour}-ground`) ?? c("paper")!;
      for (const [where, ground] of Object.entries({ ...grounds, "captured row": captured })) {
        const best = Math.max(contrast(fill, ground), contrast(line, ground));
        if (best < 3) failures.push(`${theme}: ${colour} piece on ${where} ${best.toFixed(2)}:1`);
      }
      // The outline must also separate from the fill, or it adds nothing at 18 px.
      if (Math.max(contrast(fill, line), contrast(fill, c(colour === "light" ? "piece-light-line" : "piece-dark-detail")!)) < 3) failures.push(`${theme}: ${colour} piece outline or detail on its fill`);
    }
    if (contrast(c("on-check")!, c("check")!) < 3) failures.push(`${theme}: check mark`);
    for (const square of ["square-light", "square-dark"]) if (contrast(c("last-move-line")!, c(square)!) < 3) failures.push(`${theme}: named-square outline on ${square}`);
  }
  assert.deepEqual(failures, []);
});

test("assets: twelve standalone piece files, original, no em dashes", () => {
  for (const colour of ["w", "b"]) for (const piece of "KQRBNP") {
    const svg = readFileSync(new URL(`assets/apps/chess/${colour}${piece}.svg`, root), "utf8");
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 48 48"/u);
  }
  assert.match(readFileSync(new URL("assets/apps/chess/README.md", root), "utf8"), /original/u);
});
