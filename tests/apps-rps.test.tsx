import React from "react";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import {
  RPS_GLYPH_PATHS, RPS_PICKS, RPS_RULES, RPS_SERIES_LENGTHS, RpsDuel, RpsPicker, RpsPlay, RpsRecord, RpsTendencyTable, beats, counterOf,
  decidedWith, offersReplay, picksOnly, pointsSpoken, pointsText, replayPositionText, resultSentence, roundWinner, samePickThroughout,
  scoreText, screens, spokenRound, tally, tendencies, verdictLine, type RpsPlayProps, type RpsRound,
} from "../src/apps/rps/index.ts";
import { RESIGN_CONFIRM, RULE_TERMS, SHARED_RULE_LINES, findMarkupViolations, renderScreenState } from "../src/apps/kit/index.ts";
import { rpsFixtures, REAL_MODEL } from "../catalogue/apps-fixtures/rps.tsx";
import { RPS_ROSTER_NAMES, RPS_SAMPLE_MATCH } from "../catalogue/apps-fixtures/rps-sample.ts";
import { ATLAS_NINE, ATLAS_SIX_DRAWN, LYRA_SIX, ORION_SIXTY, REAL_ROUND } from "../catalogue/apps-fixtures/rps-series.ts";
import { SAMPLE_MODELS } from "../catalogue/apps-fixtures/types.ts";

const render = renderToStaticMarkup;
const root = new URL("../", import.meta.url);
const states = rpsFixtures.flatMap((entry) => {
  const screen = screens.find((item) => item.id === entry.screenId)!;
  return entry.states.map((state) => ({ screen, state, key: `${entry.screenId}/${state.id}`, html: render(renderScreenState(screen, state)) }));
});
const textOf = (html: string) => html.replace(/<[^>]+>/gu, " ").replace(/&#x27;/gu, "'").replace(/&amp;/gu, "&").replace(/\s+/gu, " ");

/* ---------- The rules ---------- */

test("rules: who beats whom, the verdict line and the counter pick", () => {
  assert.ok(beats("rock", "scissors") && beats("scissors", "paper") && beats("paper", "rock"));
  for (const pick of RPS_PICKS) {
    assert.ok(!beats(pick, pick));
    assert.ok(beats(counterOf(pick), pick), `counter of ${pick}`);
  }
  assert.equal(verdictLine({ you: "paper", model: "rock" }), "Paper covers rock.");
  assert.equal(verdictLine({ you: "rock", model: "paper" }), "Paper covers rock.");
  assert.equal(verdictLine({ you: "rock", model: "scissors" }), "Rock blunts scissors.");
  assert.equal(verdictLine({ you: "paper", model: "scissors" }), "Scissors cut paper.");
  assert.equal(verdictLine({ you: "rock", model: "rock" }), "Rock each.");
});

test("rules: series lengths are one, or 3 to 60 in steps of 3", () => {
  assert.deepEqual(RPS_SERIES_LENGTHS, [1, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60]);
});

test("rules: half points, score text and a decided series", () => {
  assert.deepEqual([0, 1, 2, 3, 9].map(pointsText), ["0", "½", "1", "1½", "4½"]);
  assert.equal(scoreText({ you: 9, model: 7 }), "4½–3½");
  const rounds: RpsRound[] = [{ you: "rock", model: "scissors" }, { you: "rock", model: "scissors" }];
  assert.equal(decidedWith(rounds, 3), "you", "2 points up with 1 to play");
  assert.equal(decidedWith(rounds, 4), null, "2 up with 2 to play can still be drawn");
  assert.equal(decidedWith(rounds, 2), null, "no rounds left: finished, not decided early");
});

test("rules: points are spoken with their noun, digits for whole points", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(pointsSpoken), ["0 points", "half a point", "1 point", "1 and a half points", "2 points", "4 and a half points"]);
  for (const { key, html } of states) assert.doesNotMatch(html, /(?<!and )a half point|(?<!and a )half points/u, `${key}: spoken points`);
});

/* ---------- The real sample ---------- */

test("sample: the real round replays to the recorded result", () => {
  const [p1, p2] = RPS_SAMPLE_MATCH.moves;
  const round = { you: p2.raw, model: p1.raw };
  assert.equal(roundWinner(round), "you", "player 2 won");
  assert.equal(RPS_SAMPLE_MATCH.result.winner_seat, "player_2");
  const score = tally([round]);
  assert.deepEqual({ player_1: score.model / 2, player_2: score.you / 2 }, RPS_SAMPLE_MATCH.result.seat_scores);
  assert.equal(RPS_SAMPLE_MATCH.result.draw, false);
  assert.deepEqual(REAL_ROUND, [{ you: "paper", model: "rock", words: p1.reasoning }], "the person takes player 2's seat; only player 1's words are used");
  assert.equal(REAL_MODEL.name, p1.model);
});

/* ---------- The composed series ---------- */

test("series fixtures: every round legal, every winner, every tally, every result sentence", () => {
  const winners = (rounds: readonly RpsRound[]) => rounds.map((round) => roundWinner(round)[0]).join("");
  for (const rounds of [ATLAS_NINE, LYRA_SIX, ATLAS_SIX_DRAWN, ORION_SIXTY, REAL_ROUND]) {
    for (const round of rounds) assert.ok(RPS_PICKS.includes(round.you) && RPS_PICKS.includes(round.model));
  }
  assert.equal(winners(ATLAS_NINE), "mmdydyymy");
  assert.deepEqual(ATLAS_NINE.map((_, index) => scoreText(tally(ATLAS_NINE.slice(0, index + 1)))), ["0–1", "0–2", "½–2½", "1½–2½", "2–3", "3–3", "4–3", "4–4", "5–4"]);
  assert.equal(winners(LYRA_SIX), "mymmdm");
  assert.equal(scoreText(tally(LYRA_SIX)), "1½–4½");
  assert.equal(decidedWith(LYRA_SIX.slice(0, 4), 6), null);
  assert.equal(decidedWith(LYRA_SIX.slice(0, 5), 6), "model");
  assert.equal(winners(ATLAS_SIX_DRAWN), "ymdymd");
  assert.equal(scoreText(tally(ATLAS_SIX_DRAWN)), "3–3");
  assert.equal(ORION_SIXTY.length, 60);
  assert.ok(samePickThroughout(ORION_SIXTY, "model"));
  assert.equal(scoreText(tally(ORION_SIXTY)), "51–9");
  assert.equal(decidedWith(ORION_SIXTY.slice(0, 47), 60), "you");

  const sentence = (props: Parameters<typeof resultSentence>[0]) => resultSentence(props);
  assert.deepEqual(sentence({ model: SAMPLE_MODELS.atlas, length: 9, rounds: ATLAS_NINE }), { outcome: "won", sentence: "You won the series. Somewhere, a datacenter is embarrassed.", ending: "9 rounds, 5–4." });
  assert.deepEqual(sentence({ model: SAMPLE_MODELS.atlas, length: 6, rounds: ATLAS_SIX_DRAWN }), { outcome: "drawn", sentence: "A drawn series. Nobody read anybody.", ending: "6 rounds, 3–3." });
  assert.equal(sentence({ model: SAMPLE_MODELS.lyra, length: 6, rounds: LYRA_SIX }).outcome, "lost");
  assert.equal(sentence({ model: REAL_MODEL, length: 1, rounds: REAL_ROUND }).sentence, "You won. Paper covers rock.");
  assert.equal(sentence({ model: SAMPLE_MODELS.atlas, length: 1, rounds: [{ you: "rock", model: "paper" }] }).sentence, "Atlas 2 won. Paper covers rock.");
  assert.equal(sentence({ model: SAMPLE_MODELS.orion, length: 1, rounds: [{ you: "rock", model: "rock" }] }).sentence, "A draw. Rock each.");
});

test("series fixtures: what the screens print matches the rules", () => {
  const html = (key: string) => states.find((state) => state.key === key)!.html;
  assert.match(textOf(html("result/won")), /You won the series\. Somewhere, a datacenter is embarrassed\./u);
  assert.match(textOf(html("result/won")), /9 rounds, 5–4\./u);
  assert.match(textOf(html("result/sixty")), /60 rounds, 51–9\./u);
  assert.match(textOf(html("play/reveal-won")), /Paper covers rock\. .*Round 6 to you\./u);
  assert.match(textOf(html("play/reveal-lost")), /Scissors cut paper\. .*Round 2 to Atlas 2\./u);
  assert.match(textOf(html("play/reveal-drawn")), /Rock each\. .*Round 5 drawn\./u);
  assert.match(textOf(html("play/decided")), /Series decided, 13 to play\./u);
  assert.match(html("share/won"), /5–4/u);
});

test("tendencies: counts by what happened the round before", () => {
  const t = tendencies([ATLAS_NINE], "you");
  assert.deepEqual(t.all, { rock: 3, paper: 3, scissors: 3 });
  assert.deepEqual(t.first, { rock: 1, paper: 0, scissors: 0 });
  // After your wins (rounds 4, 6, 7): rock, scissors, scissors.
  assert.deepEqual(t.afterWin, { rock: 1, paper: 0, scissors: 2 });
  // After your losses (rounds 1, 2, 8): paper, scissors, paper.
  assert.deepEqual(t.afterLoss, { rock: 0, paper: 2, scissors: 1 });
  // After draws (rounds 3, 5): rock, paper.
  assert.deepEqual(t.afterDraw, { rock: 1, paper: 1, scissors: 0 });
});

/* ---------- Hidden information ---------- */

test("hidden picks: before the reveal the model's slot never holds a pick, and play never shows words", () => {
  const open = render(<RpsDuel phase="open" modelName="Atlas 2" roundLabel="Round 4" model="sealed" you={{ state: "sealed", pick: "rock" }} />);
  const modelSlot = open.match(/data-side="model"[^>]*>([\s\S]*?)<\/span><span class="app-rps-duel__rule/u)![1]!;
  assert.doesNotMatch(modelSlot, /app-rps-glyph--(rock|paper|scissors)/u);
  assert.match(modelSlot, /app-rps-glyph--sealed/u);
  for (const { key, html } of states.filter((state) => state.screen.group === "play" || state.screen.group === "result")) {
    assert.doesNotMatch(html, /data-reasoning/u, `${key} shows no reasoning`);
    for (const rounds of [ATLAS_NINE, LYRA_SIX, ORION_SIXTY]) for (const round of rounds) if (round.words) assert.ok(!html.includes(round.words.slice(0, 40)), `${key} leaks words`);
  }
  for (const { key, state, html } of states.filter((item) => item.screen.id === "play")) {
    const props = state.props as { moment: string };
    if (props.moment === "reveal") continue;
    const slot = html.match(/data-side="model"[^>]*>([\s\S]*?)<\/span><span class="app-rps-duel__rule/u)![1]!;
    assert.doesNotMatch(slot, /app-rps-glyph--(rock|paper|scissors)/u, `${key}: model slot`);
  }
});

test("play: the rounds it takes carry picks only, so reasoning cannot reach it", () => {
  const withWords: readonly RpsRound[] = [{ you: "rock", model: "paper", words: "A secret plan." }];
  // @ts-expect-error A round carrying the model's words is not a played round.
  const props: RpsPlayProps = { model: SAMPLE_MODELS.atlas, length: 9, rounds: withWords, moment: "reveal" };
  const html = render(<RpsPlay {...props} />);
  assert.ok(!html.includes("A secret plan"), "words passed at run time are dropped");
  assert.deepEqual(picksOnly(withWords), [{ you: "rock", model: "paper" }]);
  assert.ok(!("words" in picksOnly(withWords)[0]!));
});

test("play: during a reveal neither name bar says 'to pick' over the revealed picks", () => {
  for (const { key, state, html } of states.filter((item) => item.screen.id === "play")) {
    const props = state.props as { moment: string };
    if (props.moment !== "reveal") continue;
    assert.doesNotMatch(html, /app-name-bar__mark/u, `${key}: no to-pick mark during the reveal`);
  }
  assert.match(states.find((item) => item.key === "play/first-pick")!.html, /app-name-bar__mark"> to pick/u);
});

test("play: the resign question is the kit's, with no 'series'", () => {
  const html = states.find((item) => item.key === "play/resign")!.html;
  assert.ok(html.includes(RESIGN_CONFIRM.question));
  assert.doesNotMatch(textOf(html), /Resign this series/u);
});

test("result: no replay is offered after a resigned or claimed series (unconfirmed platform fact)", () => {
  assert.equal(offersReplay("complete"), true);
  assert.equal(offersReplay("resigned"), false);
  assert.equal(offersReplay("claimed"), false);
  for (const key of ["result/resigned", "result/claimed"]) assert.doesNotMatch(states.find((item) => item.key === key)!.html, /Read the replay/u, key);
  assert.match(states.find((item) => item.key === "result/won")!.html, /Read the replay/u);
});

test("rules page: kit terms, one sentence per rule, resigning included", () => {
  const terms = RPS_RULES.map((rule) => rule.term);
  for (const term of [RULE_TERMS.game, RULE_TERMS.length, RULE_TERMS.score, RULE_TERMS.resigning, RULE_TERMS.longWaits, RULE_TERMS.oneGame, RULE_TERMS.reasoning]) assert.ok(terms.includes(term), term);
  assert.ok(!terms.includes("Waiting."));
  assert.ok(RPS_RULES.some((rule) => rule.line === SHARED_RULE_LINES.resigning));
  for (const rule of RPS_RULES) assert.equal(rule.line.split(/[.?]\s+(?=[A-Z0-9])/u).length, 1, `one sentence: ${rule.line}`);
});

test("tendencies: only a strict maximum is underlined; a tie marks nothing", () => {
  const counts = (rock: number, paper: number, scissors: number) => ({ rock, paper, scissors });
  const zero = counts(0, 0, 0);
  const html = render(<RpsTendencyTable label="Picks" tendencies={{ all: counts(3, 3, 1), first: counts(2, 0, 1), afterWin: zero, afterLoss: zero, afterDraw: zero }} />);
  assert.equal((html.match(/data-most="true"/gu) ?? []).length, 1, "the tie in all rounds marks nothing; first round marks rock");
});

test("share: the image says the handle, never You; the not-public image has no replay line", () => {
  for (const { key, html } of states.filter((item) => item.screen.id === "share")) {
    const image = html.slice(html.indexOf("<figure"), html.indexOf("</figure>"));
    assert.doesNotMatch(textOf(image), /\bYou\b/u, `${key}: no "You" on the image`);
    assert.match(image, /eSlams Rock Paper Scissors/u, `${key}: app name`);
    assert.match(image, /steady-scissors-311/u, `${key}: handle`);
  }
  assert.doesNotMatch(states.find((item) => item.key === "share/not-public")!.html, /Replay on eslams\.com/u);
  assert.match(states.find((item) => item.key === "share/won")!.html, /Replay on eslams\.com/u);
});

test("screen ids mean the same job in every app: setup is account setup, opponents is the new-game page", () => {
  const ids = Object.fromEntries(screens.map((screen) => [screen.id, screen.group]));
  assert.equal(ids.setup, "sign-in");
  assert.equal(ids.opponents, "opponents");
  for (const id of ["welcome", "sign-in", "sign-in-code", "notifications"]) assert.ok(id in ids, id);
  assert.match(states.find((item) => item.key === "opponents/chosen")!.html, /Choose an opponent/u);
  assert.match(states.find((item) => item.key === "home/no-game")!.html, />eSlams Rock Paper Scissors</u);
});

/* ---------- Input states and labels ---------- */

test("picker: three picks, held and busy states, nothing to tap when off", () => {
  const choose = render(<RpsPicker state="choose" />);
  assert.equal((choose.match(/<button/gu) ?? []).length, 3);
  assert.doesNotMatch(choose, /disabled/u);
  for (const word of ["Rock", "Paper", "Scissors"]) assert.match(choose, new RegExp(`>${word}<`, "u"));
  const sending = render(<RpsPicker state="sending" chosen="paper" />);
  assert.equal((sending.match(/disabled=""/gu) ?? []).length, 3);
  assert.equal((sending.match(/aria-pressed="true"/gu) ?? []).length, 1);
  assert.match(sending, /aria-busy="true"/u);
  const off = render(<RpsPicker state="off" />);
  assert.equal((off.match(/disabled=""/gu) ?? []).length, 3);
  assert.doesNotMatch(off, /aria-pressed="true"/u);
});

test("one spoken form per round: strip, record and replay agree", () => {
  const spoken = spokenRound(ATLAS_NINE[3]!, 4, "Atlas 2");
  assert.equal(spoken, "Round 4, your rock against Atlas 2's scissors, you won");
  assert.equal(replayPositionText(ATLAS_NINE, 4, "Atlas 2"), spoken);
  const record = render(<RpsRecord rounds={ATLAS_NINE} modelName="Atlas 2" onSelect={() => {}} current={4} showWords />);
  assert.ok(record.includes(`aria-label="${spoken.replace(/'/gu, "&#x27;")}"`), "record cell label");
  const replay = states.find((state) => state.key === "replay/no-words")!.html;
  assert.ok(replay.includes(`aria-valuetext="${spoken.replace(/'/gu, "&#x27;")}"`), "strip value text");
  assert.match(replay, /No reasoning recorded for this round\./u);
});

test("record: winner filled, loser drawn in line, draws both in line, pending row has no model pick", () => {
  const html = render(<RpsRecord rounds={[{ you: "paper", model: "rock" }, { you: "rock", model: "rock" }]} modelName="Atlas 2" pending={{ you: "scissors", model: "open" }} />);
  assert.match(html, /app-rps-glyph--solid app-rps-glyph--paper/u);
  assert.match(html, /app-rps-glyph--outline app-rps-glyph--rock app-rps-glyph--lost/u);
  assert.match(html, /Round 3, your scissors sealed, Atlas 2 to pick/u);
  assert.match(html, /app-rps-record__open app-pending/u);
  assert.match(html, /1½–½/u);
});

/* ---------- Copy and names ---------- */

test("copy: every rps state passes the copy rules", () => {
  const failures = states.flatMap(({ key, html }) => findMarkupViolations(html).map((v) => `${key}: ${v.rule} ${v.match}`));
  assert.deepEqual(failures, []);
  const withoutWords = (html: string) => html.replace(/<blockquote[^>]*data-reasoning="true"[\s\S]*?<\/blockquote>/gu, "");
  for (const { key, html } of states) assert.doesNotMatch(textOf(withoutWords(html)), /\bthrow(s|n)?\b/iu, `${key}: one name for a pick`);
});

test("real names: only beside their own real pick and words; GPT-5 Mini's words nowhere", () => {
  const allowed = new Set(["welcome/welcome", "welcome/offline", "replay/real-round", "share/real-round"]);
  for (const { key, html } of states) {
    assert.ok(!html.includes(RPS_SAMPLE_MATCH.moves[1].reasoning.replace(/'/gu, "&#x27;").slice(0, 30)), `${key} uses GPT-5 Mini's words`);
    assert.ok(!html.includes("previous turn"), `${key} uses GPT-5 Mini's words`);
    const text = textOf(html);
    const found = RPS_ROSTER_NAMES.filter((name) => text.includes(name));
    if (!found.length) continue;
    assert.ok(allowed.has(key), `${key} names ${found.join(", ")}`);
    if (key.startsWith("welcome/")) {
      const slots = html.match(/aria-label="(Rock|Paper|Scissors)"/gu)!.map((m) => m.slice(12, -1));
      const names = [...html.matchAll(/app-rps-pair__name">([^<]+)</gu)].map((m) => m[1]);
      assert.deepEqual(slots, ["Rock", "Paper"]);
      assert.deepEqual(names, ["GPT-5.4", "GPT-5 Mini"]);
      assert.doesNotMatch(html, /data-reasoning/u);
    } else {
      assert.deepEqual(found, ["GPT-5.4"]);
      assert.ok(html.includes(RPS_SAMPLE_MATCH.moves[0].reasoning.replace(/'/gu, "&#x27;")), `${key} carries its real words`);
    }
  }
});

/* ---------- Artwork, contrast and styles ---------- */

test("glyphs: standalone SVGs carry the same paths; each pick has its own silhouette", () => {
  for (const name of ["rock", "paper", "scissors", "sealed"] as const) {
    const svg = readFileSync(new URL(`assets/apps/rps/${name}.svg`, root), "utf8");
    assert.ok(svg.includes(RPS_GLYPH_PATHS[name].outline), `${name}.svg outline`);
    assert.match(svg, /viewBox="0 0 24 24"/u);
    assert.doesNotMatch(svg, /<image|href=/u, `${name}.svg is pure vector`);
  }
  assert.ok(readFileSync(new URL("assets/apps/rps/README.md", root), "utf8").toLowerCase().includes("original vector work"));
  // Silhouettes: rock is the only shape with nothing above y 7.5; paper the only one with a thumb out past x 3.5; scissors the only one with two raised fingers.
  const ys = (d: string) => [...d.matchAll(/[ML]\s*[\d.]+\s+([\d.]+)|V\s*([\d.]+)/gu)].map((m) => Number(m[1] ?? m[2]));
  assert.ok(Math.min(...ys(RPS_GLYPH_PATHS.rock.outline)) >= 7.5);
  assert.ok(Math.min(...ys(RPS_GLYPH_PATHS.paper.outline)) < 5);
  assert.equal(RPS_GLYPH_PATHS.scissors.fingers.length, 2);
  assert.notEqual(RPS_GLYPH_PATHS.rock.outline, RPS_GLYPH_PATHS.scissors.outline);
});

type Rgb = [number, number, number];
const hex = (value: string): Rgb => { const h = value.trim().slice(1); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb; };
const channel = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const lum = (c: Rgb) => 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]);
const contrast = (a: Rgb, b: Rgb) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

test("contrast: picks, seals and held buttons read in all six themes", () => {
  const css = readFileSync(new URL("styles/apps/tokens.css", root), "utf8").replace(/\/\*[\s\S]*?\*\//gu, "");
  const themes: Record<string, Record<string, string>> = {};
  for (const block of css.matchAll(/([^{}]+)\{([^{}]*)\}/gu)) {
    const vars = Object.fromEntries([...block[2]!.matchAll(/--app-([a-z0-9-]+):\s*([^;]+);/gu)].map((m) => [m[1]!, m[2]!.trim()]));
    for (const selector of block[1]!.split(",").map((s) => s.trim())) {
      const name = selector.replace(".app-theme-", "");
      if (selector.startsWith(".app-theme-") && name !== "system" && vars.paper && !themes[name]) themes[name] = vars;
    }
  }
  assert.deepEqual(Object.keys(themes).sort(), ["arcade", "classic-dark", "classic-light", "club", "midnight", "neon"]);
  const failures: string[] = [];
  for (const [theme, t] of Object.entries(themes)) {
    const pairs: [string, string, string, number][] = [
      ["pick line on paper", "ink", "paper", 3], ["pick line on its slot", "ink", "paper-2", 3], ["lost pick on paper", "ink-2", "paper", 3],
      ["lost pick on its slot", "ink-2", "paper-2", 3], ["held pick on ink", "paper", "ink", 3], ["seal hatch on slot", "ink-2", "paper-2", 3],
      ["open slot edge", "ink-2", "paper", 3], ["points", "ink", "paper", 4.5],
    ];
    for (const [what, fg, bg, min] of pairs) {
      const ratio = contrast(hex(t[fg]!), hex(t[bg]!));
      if (ratio < min) failures.push(`${theme}: ${what} ${ratio.toFixed(2)}`);
    }
  }
  assert.deepEqual(failures, []);
});

test("styles: text scales, no fixed text heights, classes are the game's own", () => {
  const css = readFileSync(new URL("styles/apps/rps.css", root), "utf8").replace(/\/\*[\s\S]*?\*\//gu, "");
  assert.doesNotMatch(css, /font(-size)?:[^;]*\d+px/u, "no px font sizes");
  assert.doesNotMatch(css, /(^|[^-])height:\s*\d+px/u, "no fixed px heights");
  assert.doesNotMatch(css, /\u2014/u);
  for (const selector of css.matchAll(/\.(app-rps-[a-z0-9_-]+)/gu)) assert.match(selector[1]!, /^app-rps-/u);
});

test("registry: every screen has fixtures and covers every job", () => {
  const groups = new Set(screens.map((screen) => screen.group));
  for (const group of ["entry", "sign-in", "home", "opponents", "model", "waking", "play", "result", "replay", "games", "settings", "rules", "share"]) assert.ok(groups.has(group as never), group);
  for (const key of ["home/reconnecting", "play/reconnecting", "play/unconfirmed", "notifications/on", "result/ask", "replay/playing", "sign-in/too-many", "sign-in-code/too-many", "share/not-public"]) assert.ok(states.some((item) => item.key === key), key);
  for (const screen of screens) assert.ok(rpsFixtures.some((entry) => entry.screenId === screen.id && entry.states.length), screen.id);
});
