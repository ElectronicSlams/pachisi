import React from "react";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ActionMenu, BoardCards, HoldemCard, HoleCards, PlayersLedger, actionLabel, bestHand, choicesFor, handEndLines, handResult,
  ledgerFromPlay, legalTokens, playHand, playViewAt, playerList, replayViewAt, screens, stepsOf, stepSpoken, wordsWithCards,
  FAILED_ACTION_LABEL, HOLDEM_ACTION_CAP, type HoldemHandEndView,
} from "../src/apps/holdem/index.ts";
import { APP_THEMES, renderScreenState, findMarkupViolations as kitFind } from "../src/apps/kit/index.ts";
import { FAILED_STEPS, holdemFixtures, playAt, REAL_NAMES, REAL_STEPS } from "../catalogue/apps-fixtures/holdem.tsx";
import { HAND_ALL_IN, HAND_FAILED, HAND_FOLDS, HAND_SAMPLE, HAND_SPLIT } from "../catalogue/apps-fixtures/holdem-hands.ts";
import { SAMPLE_ASSUMED_CARDS, SAMPLE_DEAL, SAMPLE_HAND_DATE, SAMPLE_MOVES, SAMPLE_SCORES, SAMPLE_START } from "../catalogue/apps-fixtures/holdem-sample.ts";

const render = renderToStaticMarkup;
const root = new URL("../", import.meta.url);
const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

/* The data check: the real sample hand, replayed through the rules, matches the platform's record exactly. */

test("sample hand: every action is legal and every pot, stack, amount in, fold, street and board matches the record", () => {
  const states = playHand(SAMPLE_DEAL, SAMPLE_MOVES.map((move) => move.token));
  const start = states[0]!;
  assert.deepEqual([start.street, start.pot, [...start.stacks], [...start.committed]], [SAMPLE_START.street, SAMPLE_START.pot, SAMPLE_START.stacks, SAMPLE_START.committed]);
  SAMPLE_MOVES.forEach((move, k) => {
    const before = states[k]!, after = states[k + 1]!;
    assert.equal((before.toAct ?? -1) + 1, move.order, `action ${move.ply}: order ${move.order} acts`);
    assert.ok(legalTokens(before).includes(move.token), `action ${move.ply}: ${move.token} is legal`);
    const want = move.state;
    assert.equal(after.street, want.street, `action ${move.ply} street`);
    assert.deepEqual([...after.board], want.board, `action ${move.ply} board`);
    assert.equal(after.pot, want.pot, `action ${move.ply} pot`);
    assert.deepEqual([...after.stacks], want.stacks, `action ${move.ply} stacks`);
    assert.deepEqual([...after.committed], want.committed, `action ${move.ply} amounts in`);
    assert.deepEqual(after.folded.map((f, i) => (f ? i + 1 : 0)).filter(Boolean).sort(), [...want.folded].sort(), `action ${move.ply} folded`);
    assert.equal(after.pot + sum(after.stacks), 80, "chips are conserved");
  });
  const end = states[states.length - 1]!;
  assert.ok(end.over && end.ending === "showdown");
  const result = handResult(end, SAMPLE_DEAL);
  assert.deepEqual([...result.score], [...SAMPLE_SCORES], "winner matches the platform's hands-won scores");
  assert.equal(result.pot, 58);
  assert.equal(result.values[2]!.name, "Full house, eights full of nines");
  assert.equal(result.values[3]!.name, "Two pair, eights and threes");
});

test("sample hand: assumed suits change no hand value and no winner", () => {
  const board = SAMPLE_DEAL.board;
  const used = new Set([...SAMPLE_DEAL.hole.flat(), ...board]);
  for (const assumed of SAMPLE_ASSUMED_CARDS) assert.ok(used.has(assumed));
  const order4 = ["3C", "3D", "3H"].map((three) => bestHand(["KD", three], board).name);
  assert.equal(new Set(order4).size, 1, "any three gives order 4 the same hand");
  for (const queen of ["QC", "QD", "QH", "QS"]) for (const ten of ["TC", "TD", "TH", "TS"]) {
    if (queen.slice(1) === ten.slice(1)) continue; // "offsuit"
    assert.equal(bestHand([queen, ten], board).category, "pair", "order 1 has a pair of eights whatever the suits");
  }
  // The models' own words name the cards the fixtures show.
  assert.match(SAMPLE_MOVES[1]!.reasoning, /JH 2H/u);
  assert.match(SAMPLE_MOVES[2]!.reasoning, /9S8H/u);
  assert.match(SAMPLE_MOVES[3]!.reasoning, /KD3/u);
  assert.match(SAMPLE_MOVES[4]!.reasoning, /Q-T offsuit/u);
});

test("built hands: legal, chips conserved, pots and winners as the rules give", () => {
  const expected: Record<string, { pot: number; winners: number[]; ending: string; name?: string }> = {
    folds: { pot: 8, winners: [1], ending: "fold" },
    split: { pot: 8, winners: [0, 1], ending: "showdown", name: "Straight, nine high" },
    "all-in": { pot: 42, winners: [1], ending: "showdown", name: "Three aces" },
    failed: { pot: 14, winners: [1], ending: "showdown", name: "Three kings" },
  };
  for (const hand of [HAND_FOLDS, HAND_SPLIT, HAND_ALL_IN, HAND_FAILED]) {
    const cards = [...hand.deal.hole.flat(), ...hand.deal.board];
    assert.equal(new Set(cards).size, 13, `${hand.id}: no card twice`);
    const states = playHand(hand.deal, hand.tokens);
    for (const state of states) assert.equal(state.pot + sum(state.stacks), 80, `${hand.id}: chips conserved`);
    const end = states[states.length - 1]!;
    const result = handResult(end, hand.deal);
    const want = expected[hand.id]!;
    assert.equal(result.pot, want.pot, `${hand.id} pot`);
    assert.deepEqual([...result.winners], want.winners, `${hand.id} winners`);
    assert.equal(result.ending, want.ending);
    if (want.name) assert.equal(result.values[want.winners[0]!]!.name, want.name);
    assert.equal(sum(result.score), 1, "one hand scores 1 in all");
  }
});

test("rules: one raise per round, fixed sizes, the cap, and the menu order", () => {
  const states = playHand(SAMPLE_DEAL, SAMPLE_MOVES.map((move) => move.token));
  // Before the flop, nothing owed: check, bets, all-in. No call or fold.
  assert.deepEqual(choicesFor(states[1]!).map((c) => c.label), ["Check", "Bet 2", "Bet 4", "All-in 19"]);
  assert.deepEqual(choicesFor(states[5]!).map((c) => c.label), ["Fold", "Call 2", "Raise by 4", "All-in 19"]);
  // After the flop raise, no second raise.
  assert.deepEqual(choicesFor(states[13]!).map((c) => c.label), ["Fold", "Call 4", "All-in 13"]);
  // A player with no chips left can only check.
  assert.deepEqual(legalTokens(states[17]!), ["check"]);
  assert.equal(HOLDEM_ACTION_CAP, 32);
  assert.equal(actionLabel("raise:4", 8), "Raise by 4", "the raise is by 4, never 'to 4'");
  // A call that takes every chip is offered once, as the call (order 1 at action 17 owes 9 with 9 left).
  assert.deepEqual(choicesFor(states[16]!).map((c) => c.label), ["Fold", "Call 9"]);
});

/* Hidden information: nothing hidden reaches the markup while it could still affect play. */

const names = ["A", "You", "B", "C"] as const;
const opts = { names, you: 2 } as const;

/** Every card face drawn in some markup. */
const faces = (html: string) => [...html.matchAll(/data-card="([^"]+)"/gu)].map((m) => m[1]!);

test("play view: holds no other player's cards and no words, in any state", () => {
  for (const hand of [HAND_SAMPLE, HAND_FOLDS, HAND_SPLIT, HAND_ALL_IN, HAND_FAILED]) {
    for (let at = 0; at <= hand.tokens.length; at += 1) {
      const view = playViewAt(hand.deal, hand.tokens, at, opts);
      for (const player of view.players) assert.ok(!("cards" in player), `${hand.id}/${at}: a player carries cards`);
      assert.ok(!("words" in view), "no words on a play view");
      const json = JSON.stringify(view);
      const allowed = new Set<string>([...hand.deal.hole[1], ...view.board, ...(view.phase === "hand-end" ? view.shown.flatMap((s) => s.cards) : [])]);
      for (const card of hand.deal.hole.flat()) if (!allowed.has(card)) assert.ok(!json.includes(`"${card}"`), `${hand.id}/${at}: ${card} is in the play view`);
      if (view.phase === "live") assert.ok(!("shown" in view), "a hand in progress shows nothing");
      else for (const shown of view.shown) assert.ok(!view.players[shown.order - 1]!.folded, "folded cards are never shown in play");
    }
  }
});

test("play, result, home, welcome: every card face drawn is the person's own, the board, or shown at a showdown", () => {
  for (const fixture of holdemFixtures) {
    const screen = screens.find((s) => s.id === fixture.screenId)!;
    if (screen.group === "replay" || screen.group === "share") continue;
    for (const state of fixture.states) {
      const html = render(renderScreenState(screen, state));
      assert.ok(!html.includes('data-reasoning="true"'), `${screen.id}/${state.id}: reasoning outside the replay`);
      const props = state.props as { view?: { you: { cards: string[] }; board: string[]; phase: string; shown?: { cards: string[] }[] }; hand?: { board: string[]; shown: { cards: string[] }[] } };
      const view = typeof props.view === "object" ? props.view : typeof props.hand === "object" ? props.hand : null;
      if (!view) continue;
      const allowed = new Set<string>([...("you" in view && view.you ? view.you.cards : []), ...view.board, ...(view.shown ?? []).flatMap((s) => s.cards)]);
      for (const card of faces(html)) assert.ok(allowed.has(card), `${screen.id}/${state.id}: ${card} drawn`);
    }
  }
});

test("hand end: showdown cards shown for players still in; folded cards stay hidden until the replay", () => {
  const end = playViewAt(SAMPLE_DEAL, HAND_SAMPLE.tokens, HAND_SAMPLE.tokens.length, opts) as HoldemHandEndView;
  assert.equal(end.phase, "hand-end");
  assert.deepEqual(end.shown.map((s) => s.order), [3, 4], "orders 3 and 4 went to the showdown");
  const html = render(<PlayersLedger rows={ledgerFromPlay(end)} />);
  for (const card of SAMPLE_DEAL.hole[0]) assert.ok(!html.includes(`data-card="${card}"`), "order 1 folded: nothing drawn");
  for (const card of SAMPLE_DEAL.hole[1]) assert.ok(!html.includes(`data-card="${card}"`), "the person folded: not shown in the ledger");
  const folds = playViewAt(HAND_FOLDS.deal, HAND_FOLDS.tokens, HAND_FOLDS.tokens.length, opts) as HoldemHandEndView;
  assert.deepEqual(folds.shown, [], "a hand won by folds shows no cards");
  const replay = replayViewAt(SAMPLE_DEAL, HAND_SAMPLE.tokens, HAND_SAMPLE.tokens.length, opts);
  assert.deepEqual(replay.players[0]!.cards, SAMPLE_DEAL.hole[0], "the replay shows folded hands");
});

test("assumed cards: only the kit's fictional models and no real date sit beside them; the real replay draws stated cards only", () => {
  const real = new Set<string>(REAL_NAMES);
  const stated = new Set<string>([...SAMPLE_DEAL.board, ...SAMPLE_DEAL.hole.flat()].filter((card) => !SAMPLE_ASSUMED_CARDS.includes(card)));
  for (const fixture of holdemFixtures) {
    const screen = screens.find((s) => s.id === fixture.screenId)!;
    for (const state of fixture.states) {
      const html = render(renderScreenState(screen, state));
      const text = html.replace(/<[^>]+>/gu, " ");
      const named = [...real].some((name) => text.includes(name)) || html.includes(SAMPLE_HAND_DATE.label);
      if (!named) continue;
      assert.equal(screen.id, "replay", `${screen.id}/${state.id}: a real model name or the real date outside the real replay`);
      for (const card of faces(html)) assert.ok(stated.has(card), `${screen.id}/${state.id}: ${card} is assumed, shown beside real names`);
      for (const card of SAMPLE_ASSUMED_CARDS) assert.ok(!html.includes(`data-card="${card}"`));
    }
  }
  const start = render(renderScreenState(screens.find((s) => s.id === "replay")!, holdemFixtures.find((f) => f.screenId === "replay")!.states.find((s) => s.id === "start")!));
  assert.equal((start.match(/app-holdem-card--unrecorded/gu) ?? []).length, 3, "three assumed cards draw as not known");
  assert.match(start, /Card not known/u);
});

test("a model that fails: folded, labelled, and the hand plays on (play and replay)", () => {
  const view = playViewAt(HAND_FAILED.deal, HAND_FAILED.tokens, 4, { ...opts, failed: HAND_FAILED.failed });
  assert.equal(view.phase, "live");
  assert.ok(view.players[3]!.folded && view.players[3]!.failed);
  assert.equal(view.players[3]!.lastAction, FAILED_ACTION_LABEL);
  const play = holdemFixtures.find((f) => f.screenId === "play")!;
  const html = render(renderScreenState(screens.find((s) => s.id === "play")!, play.states.find((s) => s.id === "model-failed")!));
  assert.match(html, /No action, folded/u);
  const failedStep = FAILED_STEPS[3]!;
  assert.equal(failedStep.label, FAILED_ACTION_LABEL);
  assert.equal(failedStep.words, null, "no words for an action the model did not give");
  const replay = holdemFixtures.find((f) => f.screenId === "replay")!;
  const rhtml = render(renderScreenState(screens.find((s) => s.id === "replay")!, replay.states.find((s) => s.id === "model-failed")!));
  assert.match(rhtml, /No reasoning recorded for this action\./u);
  assert.match(render(renderScreenState(screens.find((s) => s.id === "rules")!, { id: "x", label: "x", props: { page: "rules" } })), /A model that fails ends the game with no result\./u, "the rules page keeps today's rule");
});

/* Behaviour and labels */

test("action menu: verb and amount on every button, one order, spoken group", () => {
  const states = playHand(SAMPLE_DEAL, SAMPLE_MOVES.map((move) => move.token));
  const html = render(<ActionMenu choices={choicesFor(states[9]!)} onChoose={() => {}} />);
  assert.match(html, /role="group" aria-label="Your action"/u);
  const labels = [...html.matchAll(/<button[^>]*>([^<]+)<\/button>/gu)].map((m) => m[1]);
  assert.deepEqual(labels, ["Fold", "Call 4", "Raise by 4", "All-in 17"]);
  for (const label of labels) assert.ok(/^[A-Z][a-z-]+/u.test(label!) && !/^\d+$/u.test(label!), "never a bare number");
  const off = render(<ActionMenu choices={choicesFor(states[9]!)} onChoose={() => {}} disabled />);
  assert.equal((off.match(/disabled=""/gu) ?? []).length, 4, "offline: nothing can be sent");
});

test("cards: spoken by name, suits drawn as distinct shapes, backs and places carry no value", () => {
  assert.match(render(<HoldemCard face="up" card="TD" />), /aria-label="10 of diamonds"/u);
  assert.match(render(<HoldemCard face="up" card="9S" best />), /9 of spades, in the winning hand/u);
  const back = render(<HoldemCard face="back" card="AS" />);
  assert.ok(!back.includes("AS") && back.includes("Face-down card"));
  assert.match(render(<BoardCards cards={["8D", "8S", "9H"]} />), /Board: 8 of diamonds, 8 of spades, 9 of hearts/u);
  assert.equal((render(<BoardCards cards={["8D"]} />).match(/app-holdem-card--slot/gu) ?? []).length, 4);
  assert.match(render(<HoleCards cards={["JH", "2H"]} />), /aria-label="Jack of hearts and 2 of hearts"/u);
  // Spoken labels say which cards are in the winning hand.
  assert.match(render(<HoleCards cards={["9S", "8H"]} best={["9S", "8H", "8D", "8S", "9H"]} />), /aria-label="9 of spades and 8 of hearts, both in the winning hand"/u);
  assert.match(render(<HoleCards cards={["AH", "2C"]} best={["AH", "AC", "AD", "9H", "7S"]} owner="Orion" />), /aria-label="Orion: Ace of hearts and 2 of clubs\. In the winning hand: Ace of hearts"/u);
  assert.match(render(<BoardCards cards={["8D", "8S", "9H", "3S", "6C"]} best={["8D", "8S", "9H", "9S", "8H"]} />), /In the winning hand: 8 of diamonds, 8 of spades, 9 of hearts"/u);
  assert.match(render(<HoleCards cards={["KD", null]} />), /King of diamonds and Card not known/u);
  const paths = readFileSync(new URL("src/apps/holdem/cards.tsx", root), "utf8").match(/^ {2}[SHDC]: "([^"]+)"/gmu) ?? [];
  assert.equal(new Set(paths).size, 4, "four different suit outlines");
  for (const suit of ["spade", "heart", "diamond", "club"]) assert.ok(readFileSync(new URL(`assets/apps/holdem/suit-${suit}.svg`, root), "utf8").includes("<path"));
});

test("ledger: order numerals spoken, whose action marked, folded struck, all-in named", () => {
  const view = playViewAt(SAMPLE_DEAL, HAND_SAMPLE.tokens, 16, { names: ["Atlas 2", "You", "Orion", "Lyra"], you: 2 });
  const html = render(<PlayersLedger rows={ledgerFromPlay(view)} />);
  assert.match(html, /Plays first/u);
  assert.match(html, /app-holdem-order--acting/u);
  assert.match(html, /app-holdem-ledger__name--out[^>]*>You/u);
  assert.match(html, /All-in/u);
});

test("replay: one spoken form per step, every action of the real hand, words only for models", () => {
  assert.equal(REAL_STEPS.length, SAMPLE_MOVES.length);
  assert.equal(stepSpoken(REAL_STEPS[10]!, false), "Flop, GPT-5.4: Raise by 4");
  assert.equal(REAL_STEPS.filter((s) => s.isYou).length, 4);
  assert.ok(REAL_STEPS.filter((s) => s.isYou).every((s) => s.words === undefined), "the person has no words");
  const html = render(renderScreenState(screens.find((s) => s.id === "replay")!, holdemFixtures.find((f) => f.screenId === "replay")!.states.find((s) => s.id === "raise")!));
  assert.match(html, /aria-valuetext="Flop, GPT-5.4: Raise by 4"/u);
  assert.match(html, /data-reasoning="true"[^>]*>Top full house/u);
  const steps = stepsOf([{ deal: HAND_FOLDS.deal, tokens: HAND_FOLDS.tokens }], ["A", "You", "B", "C"], 2);
  assert.ok(steps.filter((s) => !s.isYou).every((s) => s.words === null));
});

test("words: the person first and lower case mid-sentence; repeated card codes only where the cards are shown", () => {
  assert.equal(playerList(["Atlas 2", "You"]), "you and Atlas 2");
  assert.equal(playerList(["Atlas 2", "You", "Orion"]), "you, Atlas 2 and Orion");
  const split = playViewAt(HAND_SPLIT.deal, HAND_SPLIT.tokens, HAND_SPLIT.tokens.length, { names: ["Atlas 2", "You", "Orion", "Lyra"], you: 2 }) as HoldemHandEndView;
  assert.equal(handEndLines(split).sentence, "Split pot: you and Atlas 2, 4 each.");
  const marked = render(<p>{wordsWithCards("AS I said, 9S8H and 8D beat AD.", ["9S", "8H", "8D"])}</p>);
  assert.equal((marked.match(/app-named-token/gu) ?? []).length, 2, "only shown cards are underlined");
  assert.ok(!/<em[^>]*>AS</u.test(marked) && !/<em[^>]*>AD</u.test(marked));
});

test("small screens: the record never breaks a word and stacks by street; the action menu is compact", () => {
  const css = readFileSync(new URL("styles/apps/holdem.css", root), "utf8");
  assert.match(css, /\.app-holdem-record__cell \{[^}]*white-space: nowrap/u);
  assert.match(css, /@container holdem-record \(max-width: [\d.]+em\)/u);
  const states = playHand(SAMPLE_DEAL, SAMPLE_MOVES.map((move) => move.token));
  const menu = render(<ActionMenu choices={choicesFor(states[9]!)} onChoose={() => {}} />);
  assert.match(menu, /app-action-row--compact/u);
  assert.equal((menu.match(/app-button--compact/gu) ?? []).length, 4);
  const play = holdemFixtures.find((f) => f.screenId === "play")!;
  for (const state of play.states) {
    const html = render(renderScreenState(screens.find((s) => s.id === "play")!, state));
    assert.match(html, /app-shell--fit/u, `${state.id}: fit layout`);
    assert.match(html, /app-shell__status[\s\S]*aria-label="Your cards: /u, `${state.id}: the person's cards sit in the footer status`);
  }
});

test("share: the kit share card, the handle and never You, an owner on every shown hand", () => {
  const share = holdemFixtures.find((f) => f.screenId === "share")!;
  for (const state of share.states) {
    const html = render(renderScreenState(screens.find((s) => s.id === "share")!, state));
    assert.match(html, /app-share__board--fill/u);
    assert.match(html, /eSlams Hold&#x27;em|eSlams Hold'em/u);
    assert.match(html, /steady-river-412/u);
    const image = html.slice(html.indexOf("<figure"), html.indexOf("</figure>"));
    assert.ok(!/>You\b|\bYou</u.test(image.replace(/<[^>]+>/gu, ">")), `${state.id}: "You" on the image`);
    assert.equal(image.includes("Replay on eslams.com"), (state.props as { isPublic: boolean }).isPublic, `${state.id}: replay line only when public`);
    for (const hole of image.match(/app-holdem-hole[^"]*" role="img" aria-label="[^"]*"/gu) ?? []) assert.match(hole, /aria-label="[^":]+: /u, "each shown hand names its owner");
  }
});

test("copy: every fixture state passes the copy rules; no money words, no banned words for places", () => {
  const failures: string[] = [];
  for (const fixture of holdemFixtures) {
    const screen = screens.find((s) => s.id === fixture.screenId)!;
    for (const state of fixture.states) {
      const html = render(renderScreenState(screen, state));
      for (const v of kitFind(html)) failures.push(`${screen.id}/${state.id}: ${v.rule} ${v.match}`);
      const visible = html.replace(/<blockquote[^>]*data-reasoning="true"[\s\S]*?<\/blockquote>/gu, "");
      if (/[$£€]|\b(?:cash|money|stake|buy-in|jackpot|prize|casino|wager)\b/iu.test(visible.replace(/<[^>]+>/gu, " "))) failures.push(`${screen.id}/${state.id}: money word`);
    }
  }
  assert.deepEqual(failures, []);
});

test("tokens: card colours readable on every theme", () => {
  const css = readFileSync(new URL("styles/apps/holdem.css", root), "utf8").replace(/\/\*[\s\S]*?\*\//gu, "");
  const tokens: Record<string, Record<string, string>> = {};
  for (const block of css.matchAll(/([^{}]+)\{([^{}]*)\}/gu)) {
    const selectors = block[1]!.split(",").map((s) => s.trim());
    const vars = Object.fromEntries([...block[2]!.matchAll(/--app-holdem-([a-z-]+):\s*([^;]+);/gu)].map((m) => [m[1]!, m[2]!.trim()]));
    for (const theme of APP_THEMES) if (selectors.includes(`.app-theme-${theme}`) && !tokens[theme]) tokens[theme] = vars;
  }
  const lum = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((s) => (s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  };
  const ratio = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const paper: Record<string, string> = { "classic-light": "#F3F4EF", "classic-dark": "#12171D", neon: "#0B0B0E", club: "#152B1D", arcade: "#FFD93B", midnight: "#0C1226" };
  for (const theme of APP_THEMES) {
    const t = tokens[theme]!;
    assert.ok(t, `${theme} has card tokens`);
    assert.ok(ratio(t["card-ink"]!, t["card-face"]!) >= 4.5, `${theme} ink on card`);
    assert.ok(ratio(t["card-red"]!, t["card-face"]!) >= 4.5, `${theme} red on card`);
    assert.ok(ratio(t["back-line"]!, t.back!) >= 3, `${theme} back lines`);
    assert.ok(Math.max(ratio(t["card-face"]!, paper[theme]!), ratio(t["card-edge"]!, paper[theme]!)) >= 3, `${theme} card edge on paper`);
    assert.ok(ratio(t["back-line"]!, paper[theme]!) >= 3, `${theme} back edge on paper`);
  }
  assert.ok(!/font-size:\s*[\d.]+px|font:[^;]*\d+px/u.test(css), "no px font sizes");
  assert.ok(!/(?:^|[\s;{])height:\s*\d+px/u.test(css), "no fixed px heights");
});
