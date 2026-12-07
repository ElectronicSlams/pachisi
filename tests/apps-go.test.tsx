import React from "react";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { goFixtures, KO_MOVES, KO_POINT, REAL, SAMPLE_MOVES } from "../catalogue/apps-fixtures/go.tsx";
import { GO_SAMPLE } from "../catalogue/apps-fixtures/go-sample.ts";
import {
  count, EMPTY_BOARD, GO_ENDINGS, GO_RULES, GO_SIZE, GoBoard, GoNamedLine, GoPlay, moveSpoken, moverOf, namedPoints, play, pointFromName, pointName, refusalAt, refusals,
  replay, ROW_COLUMN_BASE, rowColumnPoint, screens, toSgf, waitStage, type GoPlayProps, type GoReplayProps, type GoResultProps, type GoShareProps,
} from "../src/apps/go/index.ts";
import { APP_THEMES, findMarkupViolations } from "../src/apps/kit/index.ts";

const render = renderToStaticMarkup;
const root = new URL("../", import.meta.url);
const states = (id: string) => goFixtures.find((entry) => entry.screenId === id)?.states ?? [];
const sampleBoard = (n: number) => (n === 0 ? EMPTY_BOARD : GO_SAMPLE.moves[n - 1]!.board);
const sampleCaptures = (n: number) => (n === 0 ? { black: 0, white: 0 } : GO_SAMPLE.moves[n - 1]!.captures);

/* 1. The data check: the rules engine against every position, capture count and the final score of the sample game. */

test("data: the sample game replays legally; every board and capture count matches the platform's", () => {
  assert.equal(SAMPLE_MOVES.length, 57);
  for (let n = 1; n <= SAMPLE_MOVES.length; n += 1) {
    const p = replay(SAMPLE_MOVES, n);
    assert.equal(p.board, sampleBoard(n), `board after move ${n}`);
    assert.deepEqual(p.captures, sampleCaptures(n), `captures after move ${n}`);
    assert.equal(GO_SAMPLE.moves[n - 1]!.colour, moverOf(n), `mover of move ${n}`);
  }
  // The two captures in the game: Black at G6 (move 37) takes G5; White at C1 (move 46) takes C2.
  assert.deepEqual(replay(SAMPLE_MOVES, 37).removed.map(pointName), ["G5"]);
  assert.deepEqual(replay(SAMPLE_MOVES, 46).removed.map(pointName), ["C2"]);
  assert.equal(replay(SAMPLE_MOVES).passes, 2, "two passes end the game");
});

test("data: the final count, nothing removed, matches the platform's winner", () => {
  const c = count(sampleBoard(57));
  assert.deepEqual(c.black, { stones: 27, territory: 0, total: 27 });
  assert.deepEqual(c.white, { stones: 26, territory: 0, komi: 6.5, total: 32.5 });
  assert.equal(c.neutral, 28, "the open top counts for nobody: it touches both colours");
  assert.equal(c.winner, GO_SAMPLE.winner);
  assert.equal(c.margin, 5.5);
  assert.equal(27 + 26 + 28, 81);
});

test("rules: captures, suicide, positional superko, coordinates and SGF", () => {
  // Suicide: after move 46 Black may not play C2, where its stone was just taken.
  const p46 = replay(SAMPLE_MOVES, 46);
  assert.equal(refusalAt(p46.board, pointFromName("C2")!, "black", p46.history), "suicide");
  // Superko on the constructed ko: Black retaking at C8 would repeat the position after move 7.
  const ko = replay(KO_MOVES);
  assert.equal(pointName(KO_POINT), "C8");
  assert.deepEqual(ko.removed, [KO_POINT]);
  assert.equal(refusalAt(ko.board, KO_POINT, "black", ko.history), "superko");
  assert.equal(refusalAt(ko.board, KO_POINT, "black", new Set()), null, "the same move is legal without the history");
  // A suicide that captures is legal.
  const at = (cells: Record<number, string>) => [...EMPTY_BOARD].map((c, i) => cells[i] ?? c).join("");
  const corner = at({ 0: "W", 1: "B", 10: "W", 18: "W" });
  const capture = play(corner, 9, "black");
  assert.ok(capture.ok && capture.captured.length === 1 && capture.captured[0] === 0, "a move with no liberties that captures is legal");
  assert.deepEqual(play(at({ 0: "W", 10: "W", 18: "W", 1: "W" }), 9, "black"), { ok: false, refusal: "suicide" });
  assert.deepEqual(play(corner, 0, "black"), { ok: false, refusal: "occupied" });
  assert.equal(pointName(0), "A9");
  assert.equal(pointName(40), "E5");
  assert.equal(pointName(45), "A4");
  assert.equal(pointName(80), "J1");
  assert.equal(pointFromName("E6"), 31);
  for (let p = 0; p < 81; p += 1) assert.equal(pointFromName(pointName(p)), p);
  // Points are named as the sample's own plain text names them.
  const sgf = toSgf(SAMPLE_MOVES, { black: "GPT-5.4", white: "GPT-4.1", date: "2026-06-26", result: "W+5.5" });
  assert.match(sgf, /^\(;GM\[1\]FF\[4\]SZ\[9\]KM\[6\.5\]/u);
  assert.match(sgf, /;B\[ee\];W\[ed\]/u, "E5 then E6");
  assert.match(sgf, /;W\[\];B\[\]\)$/u, "two passes");
});

/* The points a model names, proven against the sample before anything is marked on a board. */

const SAMPLE_WORDS = GO_SAMPLE.moves.map((m) => ({ ply: m.ply, move: m.move, words: m.words }));
const NUMBER_FORM = /(?<=(?:\bat|\bpoint|\bposition) )\d{1,2}(?![\d.,]?\d)(?![A-Za-z])|(?<=\()\d{1,2}(?=\))/gu;
const ROW_COLUMN_FORM = /row (\d), column (\d)/gu;
const LETTER_FORM = /(?<![A-Za-z0-9])[A-HJ][1-9](?![A-Za-z0-9])/gu;

test("words: row and column are counted from 0, proven on every sample move that gives a point number with them", () => {
  const pairs = SAMPLE_WORDS.flatMap(({ ply, words }) => {
    const numbers = [...words.matchAll(NUMBER_FORM)].map((m) => Number(m[0]));
    return [...words.matchAll(ROW_COLUMN_FORM)].map((m) => ({ ply, row: Number(m[1]), col: Number(m[2]), numbers }));
  }).filter((pair) => pair.numbers.length > 0);
  assert.ok(pairs.length >= 3, "the sample gives at least three pairs to prove the base");
  const contradicts0 = pairs.filter(({ row, col, numbers }) => !numbers.includes(row * GO_SIZE + col));
  // If any pair contradicted base 0, no row and column text could be read at all.
  assert.deepEqual(contradicts0.map((pair) => pair.ply), [], "every pair agrees with base 0");
  assert.equal(ROW_COLUMN_BASE, 0);
  for (const { row, col } of pairs) assert.equal(rowColumnPoint(`row ${row}, column ${col}`), row * GO_SIZE + col);
  assert.deepEqual(namedPoints(GO_SAMPLE.moves[15]!.words).map((n) => `${n.text}:${pointName(n.point)}`), ["52:H4", "row 5, column 7:H4"]);
  assert.deepEqual(namedPoints(GO_SAMPLE.moves[19]!.words).map((n) => `${n.text}:${pointName(n.point)}`), ["66:D2", "row 7, column 3:D2"]);
  assert.deepEqual(namedPoints(GO_SAMPLE.moves[43]!.words).map((n) => `${n.text}:${pointName(n.point)}`), ["30:D6", "row 3, column 3:D6"]);
});

test("words: every point number is the move played; letter coordinates and pairs are not read; no false mismatch", () => {
  for (const { ply, move, words } of SAMPLE_WORDS) {
    for (const m of words.matchAll(NUMBER_FORM)) assert.equal(Number(m[0]), move, `move ${ply}: the number it names is the move played`);
    // Every point the app marks for a move is the move played: the replay never shows a mismatch the model did not make.
    for (const { point } of namedPoints(words)) assert.equal(point, move, `move ${ply}: marked point`);
  }
  // Letters contradict the board's reading on every sample move that gives a number with them ("45 (E6)", "60 (G7)").
  const letters = SAMPLE_WORDS.flatMap(({ ply, move, words }) => [...words.matchAll(LETTER_FORM)].map((m) => ({ ply, move, name: m[0] })));
  assert.ok(letters.length > 0);
  assert.ok(letters.some(({ move, name }) => pointFromName(name) !== move), "the sample contradicts the letter reading");
  assert.deepEqual(namedPoints("Playing at 45 (E6)").map((n) => n.text), ["45"], "letters are not read");
  assert.deepEqual(namedPoints(GO_SAMPLE.moves[1]!.words), [], "coordinate pairs such as (3,4) are not read");
  assert.deepEqual(namedPoints("Move 64 strengthens the group."), [], "a move number is not a point");
  assert.deepEqual(namedPoints("Opening on an empty 9x9 board, 7th row."), []);
  assert.deepEqual(namedPoints("Playing at the top left corner (0)").map((n) => n.point), [0]);
});

/** Every board the sample game passes through. */
const REAL_BOARDS = new Set<string>([EMPTY_BOARD, ...GO_SAMPLE.moves.map((m) => m.board)]);

test("data: every play fixture shows a real position, its moves, captures and refused points", () => {
  for (const state of states("play")) {
    const props = state.props as GoPlayProps;
    const constructed = state.id === "superko";
    const moves = constructed ? KO_MOVES : SAMPLE_MOVES;
    assert.deepEqual(props.moves, moves.slice(0, props.moves.length), `${state.id}: the sample's moves`);
    if (constructed) assert.ok(!Object.values(REAL).some((r) => r.name === props.opponent.name), "the constructed position is never shown against a real model");
    const n = props.phase === "viewing" ? props.viewing ?? props.moves.length : props.moves.length;
    const p = replay(moves, n);
    if (!constructed) {
      assert.equal(props.board.board, sampleBoard(n), `${state.id} position`);
      assert.deepEqual(props.captures, sampleCaptures(n), `${state.id} captures`);
    }
    assert.equal(props.board.board, p.board);
    assert.deepEqual(props.board.removed ?? [], p.removed, `${state.id} removed`);
    const now = replay(moves, props.moves.length);
    const refused = props.refused ?? {};
    for (const [point, why] of Object.entries(refused)) assert.equal(refusalAt(now.board, Number(point), props.side, now.history), why, `${state.id} refused ${point}`);
    if (props.phase === "your-move") assert.equal(Object.keys(refused).length, refusals(now.board, props.side, now.history).size, `${state.id} every refused point`);
    if (props.chosen) assert.equal(props.chosen.refusal ?? null, refusalAt(now.board, props.chosen.point, props.side, now.history), `${state.id} chosen`);
  }
  const byId = (id: string) => states("play").find((s) => s.id === id)!.props as GoPlayProps;
  assert.equal(byId("occupied").chosen?.refusal, "occupied");
  assert.equal(byId("suicide").chosen?.refusal, "suicide");
  assert.equal(byId("superko").chosen?.refusal, "superko");
  assert.equal(byId("chosen").chosen?.refusal, null);
});

test("data: replay fixtures carry the sample's moves, positions and the model's own words only", () => {
  for (const state of states("replay")) {
    const props = state.props as GoReplayProps;
    assert.deepEqual(props.moves, SAMPLE_MOVES, `${state.id} whole game`);
    assert.equal(props.board.board, sampleBoard(props.ply), `${state.id} position`);
    const real = Object.values(REAL).some((r) => r.name === props.opponent.name);
    props.words.forEach((words, i) => {
      if (moverOf(i + 1) === props.side) assert.equal(words, null, `${state.id}: no words on the person's move ${i + 1}`);
      else if (real) assert.equal(words, GO_SAMPLE.moves[i]!.words, `${state.id} words at ${i + 1}`);
      else assert.ok(!GO_SAMPLE.moves.some((m) => m.words === words), `${state.id}: a fictional model never speaks a real model's words`);
    });
    if (real) assert.equal(props.opponent.name, props.side === "black" ? GO_SAMPLE.white.name : GO_SAMPLE.black.name, `${state.id} opponent`);
  }
});

test("data: every board on result, home, welcome and share is a real position; counted results agree with the count", () => {
  for (const id of ["result", "home", "welcome", "share"]) {
    for (const state of states(id)) {
      for (const match of JSON.stringify(state.props).matchAll(/"board":"([.BW]{81})"/gu)) assert.ok(REAL_BOARDS.has(match[1]!), `${id}/${state.id}`);
    }
  }
  for (const state of states("result")) {
    const props = state.props as GoResultProps;
    const copy = GO_ENDINGS[props.ending];
    if (!copy.counted || !props.board) continue;
    const c = count(props.board.board);
    assert.equal(c.winner === props.side ? "won" : "lost", copy.outcome, `${state.id}: the outcome is the count's`);
  }
  const share = states("share").find((s) => s.id === "moment")!.props as GoShareProps;
  assert.deepEqual(share.named?.map(pointName), ["A4"]);
});

/* 2. Behaviour and geometry. */

const turn = states("play").find((s) => s.id === "turn")!.props as GoPlayProps;
const playHtml = (id: string) => render(<GoPlay {...(states("play").find((s) => s.id === id)!.props as GoPlayProps)} />);

test("board: 81 points, per-point spoken labels in one wording, buttons only on the person's turn", () => {
  const html = render(<GoBoard board={turn.board.board} last={45} chosen={{ point: 39, colour: "black" }} refused={{ 80: "suicide" }} label="Go board" interactive />);
  assert.equal((html.match(/<button/gu) ?? []).length, 81);
  assert.match(html, /aria-label="A4, white stone, last move"/u);
  assert.match(html, /aria-label="E5, black stone"/u);
  assert.match(html, /aria-label="D5, black stone to place"/u);
  assert.match(html, /aria-label="J1, empty, not allowed, no liberties"/u);
  assert.match(html, /aria-label="A9, empty"/u);
  assert.equal((html.match(/app-go-board__star/gu) ?? []).length, 5, "five star points");
  assert.match(html, /app-go-last--on-white/u, "the last stone is marked, not by colour alone");
  const coords = render(<GoBoard board={EMPTY_BOARD} label="b" />);
  assert.match(coords, />A<\/span><span>B<\/span><span>C<\/span><span>D<\/span><span>E<\/span><span>F<\/span><span>G<\/span><span>H<\/span><span>J</u, "letters skip I");
  assert.doesNotMatch(render(<GoBoard board={EMPTY_BOARD} coordinates={false} label="b" />), /app-go-board__cols/u);
  for (const id of ["offline", "signed-out", "model-10", "viewing", "menu", "sending", "pass"]) assert.doesNotMatch(playHtml(id), /<button type="button" class="app-go-pt/u, `${id}: board takes no stones`);
  assert.match(playHtml("turn"), /<button type="button" class="app-go-pt/u);
});

test("play: choosing, refusing, passing, waits; no reasoning while playing", () => {
  assert.equal(waitStage(9.9), "to-move");
  assert.equal(waitStage(10), "thinking");
  assert.equal(waitStage(30), "keep-or-leave");
  assert.equal(waitStage(120), "keep-or-claim");
  assert.match(playHtml("chosen"), />Place at D5</u);
  assert.match(playHtml("occupied"), />E5: Occupied</u);
  assert.match(playHtml("suicide"), />C2: No liberties</u);
  assert.match(playHtml("superko"), />C8: Repeats a position</u);
  assert.match(playHtml("superko"), /<button class="app-button app-button--primary" type="button" disabled="">Place at C8</u, "Place is disabled on a refused point");
  for (const id of ["chosen", "occupied", "pass", "pass-end", "model-30", "offline"]) assert.match(playHtml(id), /app-action-row--compact/u, `${id}: the footer bar is compact`);
  for (const state of states("play")) assert.match(render(<GoPlay {...(state.props as GoPlayProps)} />), /app-shell--fit[\s\S]*app-play-area--fit[\s\S]*app-shell__status/u, `${state.id}: the small-screen pattern`);
  assert.match(playHtml("no-coordinates"), /aria-label="A1, empty, not allowed, no liberties"/u, "refused points are marked before they are tapped");
  assert.match(playHtml("captured-yours"), /GPT-4\.1 played C1 and captured 1\./u);
  assert.match(playHtml("captured-yours"), /aria-label="C2, empty, captured/u);
  assert.match(playHtml("sending"), /You played G6 and captured 1\./u);
  const passed = playHtml("model-passed");
  assert.match(passed, /app-status__who">GPT-4\.1<\/span> passed\.</u);
  assert.match(passed, />Pass and end the game</u, "one pass from the end shows on the control");
  assert.match(passed, />Passed</u, "the pass is marked on the model's bar");
  assert.match(playHtml("turn"), />Pass</u);
  assert.doesNotMatch(playHtml("turn"), /Pass and end the game/u);
  const end = playHtml("pass-end");
  assert.match(end, /Pass and end the game\?/u);
  assert.doesNotMatch(end, /32\.5|counts for nobody|app-go-area/u, "no count and no totals mid-game: the count is on the result");
  assert.doesNotMatch(end, /app-overlay/u, "no scrim over the board");
  assert.match(playHtml("pass"), /Pass this turn\?/u);
  assert.match(playHtml("unconfirmed"), />Your last move was not confirmed\.</u);
  assert.match(playHtml("unconfirmed"), />Send it again</u);
  assert.match(playHtml("changed"), />This game changed on another device\.</u);
  assert.match(playHtml("moves"), />Moves</u);
  assert.match(playHtml("model-30"), />Keep waiting</u);
  assert.doesNotMatch(playHtml("model-30"), /Claim the win/u);
  assert.match(playHtml("model-120"), />Claim the win</u);
  assert.match(playHtml("moves"), /app-notation__cell--next/u, "the open cell in the moves sheet");
  assert.match(playHtml("sending"), /Captured 1 white stone/u);
  for (const state of states("play")) {
    const html = render(<GoPlay {...(state.props as GoPlayProps)} />);
    assert.doesNotMatch(html, /data-reasoning/u, `${state.id}: no reasoning while playing`);
    assert.doesNotMatch(html, /has reasoning|named by the model/u, `${state.id}: no hint of reasoning while playing`);
  }
});

test("replay: one spoken form for the strip, the moves and the step header; named points marked", () => {
  const replayScreen = screens.find((s) => s.id === "replay")!;
  const props = states("replay").find((s) => s.id === "point-number")!.props as GoReplayProps;
  const spoken = moveSpoken(12, 45, true);
  assert.equal(spoken, "Move 12, White, A4, has reasoning");
  assert.equal(moveSpoken(56, "pass", true), "Move 56, White, pass, has reasoning");
  const board = render(replayScreen.render(props));
  assert.match(board, new RegExp(`aria-valuetext="${spoken}"`, "u"));
  assert.match(board, new RegExp(`<span class="app-sr">${spoken}</span>`, "u"));
  const moves = render(replayScreen.render({ ...props, view: "moves" }));
  assert.match(moves, new RegExp(`aria-label="${spoken}"`, "u"));
  assert.match(moves, /aria-label="A4, white stone, move 12"/u, "numbered stones");
  assert.match(board, /aria-label="A4, white stone, last move, named by the model"/u);
  assert.doesNotMatch(board, /aria-label="E6[^"]*named by the model"/u, "E6 is not read, so not marked");
  assert.match(render(<GoNamedLine words={GO_SAMPLE.moves[11]!.words} />), /45 is A4/u, "the named-points line, as written and as the board's coordinate");
  assert.equal(render(<GoNamedLine words={GO_SAMPLE.moves[11]!.words} except={45} />), "", "the move just played is named by the step header, not repeated");
  const rowColumn = render(replayScreen.render(states("replay").find((s) => s.id === "row-column")!.props));
  assert.match(rowColumn, /aria-label="H4, white stone, last move, named by the model"/u);
  assert.doesNotMatch(rowColumn, /G5[^"]*named by the model/u);
  for (const state of states("replay")) {
    const html = render(replayScreen.render(state.props));
    assert.match(html, /app-shell--fit/u, `${state.id}: fitted`);
    assert.match(html, /app-replay-footer/u, `${state.id}: the kit footer`);
  }
  const long = render(replayScreen.render(states("replay").find((s) => s.id === "long-words")!.props));
  assert.match(long, /Read the rest/u);
  const end = render(replayScreen.render(states("replay").find((s) => s.id === "end")!.props));
  assert.match(end, /counts for nobody/u);
  assert.match(end, /Black 27, White 32\.5, nobody 28/u, "the count in scaled text on the last step");
  assert.match(end, /You passed\./u);
  assert.doesNotMatch(render(replayScreen.render(states("replay").find((s) => s.id === "end-stones")!.props)), /counts for nobody/u);
  assert.match(render(replayScreen.render(states("replay").find((s) => s.id === "moves-end")!.props)), /aria-label="Count"/u);
  const silent = render(replayScreen.render(states("replay").find((s) => s.id === "silent-stretch")!.props));
  assert.match(silent, /No reasoning recorded for this move\./u);
  assert.match(silent, /Go to the next move with words/u);
  const person = render(replayScreen.render(states("replay").find((s) => s.id === "person")!.props));
  assert.match(person, /Your move\./u);
  assert.doesNotMatch(person, /data-reasoning/u);
});

test("no draws: no Go record, row or fixture carries or shows a draw", () => {
  for (const entry of goFixtures) {
    for (const state of entry.states) {
      assert.doesNotMatch(JSON.stringify(state.props), /"drawn"/u, `${entry.screenId}/${state.id}: no drawn count`);
      const screen = screens.find((s) => s.id === entry.screenId)!;
      assert.doesNotMatch(render(screen.render(state.props)), /drawn|Drawn/u, `${entry.screenId}/${state.id}: no draw shown`);
    }
  }
});

test("result and past games: the count shows only where the game was counted; rows never depend on it", () => {
  const result = screens.find((s) => s.id === "result")!;
  for (const state of states("result")) {
    const html = render(result.render(state.props));
    assert.match(html, />Play Go</u);
    assert.match(html, /Copy the game as SGF/u);
    const props = state.props as GoResultProps;
    assert.equal(/aria-label="Count"/u.test(html), GO_ENDINGS[props.ending].counted && Boolean(props.board), `${state.id} count table`);
  }
  const lost = render(result.render(states("result").find((s) => s.id === "lost-count")!.props));
  assert.match(lost, />You lost by 5\.5\.</u);
  assert.match(lost, /Two passes, move 57\./u);
  assert.match(render(result.render(states("result").find((s) => s.id === "won-count")!.props)), />You won by 5\.5\./u);
  for (const state of states("games")) assert.doesNotMatch(JSON.stringify(state.props), /by \d|\d\.5/u, `${state.id}: no margins on rows`);
  const ids = new Set(states("result").map((s) => s.id));
  for (const id of ["lost-count", "won-count", "won-cap", "lost-cap", "resigned", "win-claimed", "ended"]) assert.ok(ids.has(id), id);
});

test("rules page: rules only, one line each, no explanation; the counting rule is on it", () => {
  for (const rule of GO_RULES) {
    assert.ok(!/\.\s+\S/u.test(rule.line.replace(/\d+\.\d+/gu, "")), `one sentence: ${rule.line}`);
    assert.deepEqual(findMarkupViolations(`<p>${rule.term} ${rule.line}</p>`), []);
  }
  const text = GO_RULES.map((r) => r.line).join(" ");
  assert.match(text, /every stone on the board counts/u);
  assert.match(text, /earlier position of the whole board/u, "positional superko, not just the last position");
  assert.doesNotMatch(text, /draw/iu, "no draws in Go");
});

/* 3. Styles and assets: scaling and contrast. */

test("styles: no px font sizes, no fixed heights that hold text, no em dashes in go.css", () => {
  const css = readFileSync(new URL("styles/apps/go.css", root), "utf8").replace(/\/\*[\s\S]*?\*\//gu, "");
  assert.doesNotMatch(css, /font-size:\s*\d+(?:\.\d+)?px/u);
  assert.doesNotMatch(css, /(?:^|[;{\s])height:\s*\d+(?:\.\d+)?px/u);
  assert.doesNotMatch(readFileSync(new URL("styles/apps/go.css", root), "utf8"), /\u2014/u);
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

test("contrast: stones, lines, marks and the count read on the board and paper in every theme", () => {
  const failures: string[] = [];
  const tokens = themeTokens();
  assert.equal(Object.keys(tokens).length, 6);
  for (const [theme, t] of Object.entries(tokens)) {
    const c = (name: string) => parseColour(t[name] ?? "transparent")!;
    const ground = c("square-light"), paper = c("paper");
    for (const colour of ["light", "dark"] as const) {
      // Stones and the area squares on the board ground: fill or outline at 3:1.
      const best = Math.max(contrast(c(`piece-${colour}`), ground), contrast(c(`piece-${colour}-line`), ground));
      if (best < 3) failures.push(`${theme}: ${colour} stone on the board ${best.toFixed(2)}:1`);
    }
    // The last-move ring and move numbers on each stone.
    if (contrast(c("piece-dark-detail"), c("piece-dark")) < 3) failures.push(`${theme}: mark on a black stone`);
    if (contrast(c("piece-light-line"), c("piece-light")) < 3) failures.push(`${theme}: mark on a white stone`);
    // Lines, star points, the nobody cross and the named-point outline on the board ground.
    if (contrast(c("coord"), ground) < 3) failures.push(`${theme}: grid lines`);
    if (contrast(c("last-move-line"), ground) < 3) failures.push(`${theme}: named point and chosen ring`);
    // The pass chip and the refusal words are text on paper.
    if (contrast(c("mark"), paper) < 4.5) failures.push(`${theme}: pass chip and refusal text`);
    if (contrast(c("ink-2"), paper) < 4.5) failures.push(`${theme}: coordinates`);
    // A black stone in the current record cell keeps an outline against the ink.
    if (contrast(c("paper"), c("ink")) < 3) failures.push(`${theme}: current cell`);
  }
  assert.deepEqual(failures, []);
});

test("assets: two original stone files, no third-party art", () => {
  for (const name of ["black", "white"]) assert.match(readFileSync(new URL(`assets/apps/go/${name}.svg`, root), "utf8"), /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 40 40"/u);
  assert.match(readFileSync(new URL("assets/apps/go/README.md", root), "utf8"), /original/u);
  for (const file of ["board.tsx", "stones.tsx"]) assert.doesNotMatch(readFileSync(new URL(`src/apps/go/${file}`, root), "utf8").replace(/\/\*[\s\S]*?\*\//gu, ""), /go-stones-shudan/u);
});
