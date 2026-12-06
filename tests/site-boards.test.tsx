import React from "react";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import {
  BackgammonBoard,
  BattleshipBoard,
  CardFan,
  CardHand,
  CardTable,
  ChessPlayBoard,
  ConnectFourPlayBoard,
  GinRummyBoard,
  HanabiBoard,
  HanabiHand,
  HeartsBoard,
  HoldemBoard,
  LiarsDiceBoard,
  NegotiationBoard,
  PlayingCard,
  RpsBoard,
  cardName,
  parseCardCode,
} from "../dist/ui/boards/index.js";

const render = renderToStaticMarkup;
const noop = () => {};

const holdem = {
  street: "flop",
  community: ["8D", "8S", "9H"],
  pot: 32,
  seats: [
    { id: "s1", name: "GPT-5.4", stack: 13, committed: 4, folded: false },
    { id: "s2", name: "GPT-5 Mini", stack: 13, committed: 4, folded: false },
    { id: "s3", name: "Seat Three", stack: 9, committed: 8, folded: false, acting: true },
    { id: "s4", name: "Seat Four", stack: 13, committed: 4, folded: true },
  ],
};

test("card codes parse to names and never guess", () => {
  assert.equal(cardName("QH"), "Queen of hearts");
  assert.equal(cardName("10C"), "10 of clubs");
  assert.equal(cardName("TD"), "10 of diamonds");
  assert.equal(parseCardCode("ZZ"), null);
  assert.equal(parseCardCode("1H"), null);
});

test("PlayingCard renders face, back, withheld and slot with accessible names", () => {
  const face = render(<PlayingCard face="up" card="QH" size="lg" />);
  assert.match(face, /class="ui-card ui-card--lg ui-card--up ui-card--red"/);
  assert.match(face, /role="img" aria-label="Queen of hearts"/);
  assert.match(face, />Q<span class="ui-card__suit"/);
  assert.match(render(<PlayingCard face="back" />), /aria-label="Face-down card"/);
  const withheld = render(<PlayingCard face="withheld" card="AS" />);
  assert.match(withheld, /ui-card--withheld/);
  assert.match(withheld, /aria-label="Hidden card, not published"/);
  assert.doesNotMatch(withheld, /Ace|spades|♠/, "a withheld card never draws a passed value");
  assert.match(render(<PlayingCard face="slot" label="Not dealt" />), /aria-label="Not dealt"/);
  assert.match(render(<PlayingCard face="up" hanabi={{ colour: "red", number: 3 }} />), /aria-label="Red 3"/);
});

test("PlayingCard as a button exposes pressed and disabled states", () => {
  const sel = render(<PlayingCard face="up" card="7C" size="hand" selected onSelect={noop} />);
  assert.match(sel, /<button type="button" class="[^"]*ui-card--selected/);
  assert.match(sel, /aria-pressed="true"/);
  const off = render(<PlayingCard face="up" card="9D" disabled onSelect={noop} />);
  assert.match(off, /disabled=""/);
  assert.match(off, /ui-card--off/);
});

test("CardFan states only a count", () => {
  const html = render(<CardFan count={7} />);
  assert.match(html, /aria-label="7 face-down cards"/);
  assert.equal((html.match(/ui-card--withheld/g) ?? []).length, 7);
  assert.match(render(<CardFan count={0} />), /No cards held/);
});

test("CardTable lays out two and four seats with a group label", () => {
  const two = render(<CardTable layout="two" label="Table" seats={[{ id: "a", name: "Far", tag: "B", handCount: 3 }, { id: "b", name: "Near", tag: "A", handCount: 2 }]}><span>middle</span></CardTable>);
  assert.match(two, /role="group" aria-label="Table"/);
  assert.match(two, /ui-card-table--two/);
  assert.ok(two.indexOf("Far") < two.indexOf("middle") && two.indexOf("middle") < two.indexOf("Near"));
  const four = render(<CardTable layout="four" label="T" seats={["1", "2", "3", "4"].map((n) => ({ id: n, name: `P${n}` }))}><span>centre</span></CardTable>);
  assert.ok(four.indexOf("P4") < four.indexOf("P3"), "bottom row is drawn from the left: seat 4 then seat 3");
});

test("HoldemBoard shows four seats, streets, community cards and pot without hole cards", () => {
  const html = render(<HoldemBoard position={holdem} />);
  for (const name of ["GPT-5.4", "GPT-5 Mini", "Seat Three", "Seat Four"]) assert.match(html, new RegExp(name));
  assert.match(html, /Stack 9 · in 8/);
  assert.match(html, /Folded · stack 13/);
  assert.match(html, /aria-current="step">Flop</);
  assert.match(html, /aria-label="8 of diamonds"/);
  assert.equal((html.match(/aria-label="Not dealt"/g) ?? []).length, 2);
  assert.match(html, /Pot<b>32<\/b>/);
  assert.equal((html.match(/2 face-down hole cards/g) ?? []).length, 4);
  assert.doesNotMatch(html, /Hole cards:/);
});

test("HoldemBoard draws hole cards only for the seat they are passed for", () => {
  const seats = holdem.seats.map((s, i) => (i === 3 ? { ...s, folded: false, holeCards: ["AS", "JS"] } : s));
  const html = render(<HoldemBoard position={{ ...holdem, seats }} />);
  assert.match(html, /Hole cards: Ace of spades, Jack of spades/);
  assert.equal((html.match(/2 face-down hole cards/g) ?? []).length, 3);
});

const hearts = {
  seats: [{ id: "a", name: "Alpha", handCount: 7, penalty: 0 }, { id: "b", name: "Beta", handCount: 6, penalty: 1 }],
  trickNumber: 7,
  status: "in-play",
  trick: [{ seat: 1, card: "QH" }],
};

test("HeartsBoard spectator: trick, counts and penalties, hands as withheld counts", () => {
  const html = render(<HeartsBoard position={hearts} note="Hearts are broken." />);
  assert.match(html, /Trick 7 in play/);
  assert.match(html, /Waiting on the reply/);
  assert.match(html, /aria-label="Queen of hearts"/);
  assert.match(html, /Alpha to play/);
  assert.match(html, /6 cards held · 1 penalty point</);
  assert.match(html, /aria-label="7 face-down cards"/);
  assert.match(html, /Hearts are broken\./);
  assert.doesNotMatch(html, /Your hand/);
  assert.doesNotMatch(html, /<button/);
});

test("HeartsBoard taken and not-started states", () => {
  const taken = render(<HeartsBoard position={{ ...hearts, status: "taken", trick: [{ seat: 1, card: "QH" }, { seat: 0, card: "5H" }], takenBy: 1, trickPenalty: 2 }} />);
  assert.match(taken, /Trick 7 goes to Beta/);
  assert.match(taken, /2 penalty points taken/);
  assert.match(taken, /ui-card--highlight/);
  const start = render(<HeartsBoard position={{ ...hearts, status: "not-started", trick: [], trickNumber: 1, leader: 0 }} />);
  assert.match(start, /Alpha leads/);
  assert.match(start, /No card led yet/);
});

test("HeartsBoard play: own hand selectable, illegal cards disabled with a reason", () => {
  const html = render(<HeartsBoard position={{ ...hearts, nearSeat: 0 }} own={{ cards: ["3C", "9D"], playable: [{ card: "3C", token: "play:3C" }], onPlay: noop, blockedReason: "clubs were led" }} />);
  assert.match(html, /Your hand/);
  assert.match(html, /Only you see these cards/);
  assert.match(html, /aria-label="3 of clubs, can be played"/);
  assert.match(html, /aria-label="9 of diamonds, cannot be played: clubs were led"[^>]*disabled=""/);
  assert.match(html, /tabindex="0"/);
  assert.match(html, /aria-label="6 face-down cards"/, "the other hand stays a count");
});

test("CardHand disabled holds every card", () => {
  const html = render(<CardHand cards={["3C", "7C"]} playable={[{ card: "3C", token: "t" }]} onPlay={noop} label="Your hand" disabled />);
  assert.equal((html.match(/disabled=""/g) ?? []).length, 2);
  assert.doesNotMatch(html, /can be played/);
});

const hanabi = {
  seats: [
    { id: "a", name: "Alpha", handCount: 4, told: [{ colour: "blue", number: 2 }, { colour: "blue" }, { number: 2 }, {}] },
    { id: "b", name: "Beta", handCount: 4, told: [{}, {}, {}, {}] },
  ],
  fireworks: [{ colour: "red", height: 2 }, { colour: "blue", height: 0 }],
  clues: 5,
  lives: 2,
  deck: 1,
  discards: [{ colour: "blue", number: 2 }],
};

test("HanabiBoard spectator: fireworks, tokens, deck, discards, both hands hidden", () => {
  const html = render(<HanabiBoard position={hanabi} />);
  assert.match(html, /Red firework built up to 2/);
  assert.match(html, /Blue firework not started/);
  assert.match(html, /5 of 8 clues left/);
  assert.match(html, /2 of 3 lives left/);
  assert.match(html, /in the deck/);
  assert.match(html, /Discarded: <b>Blue 2<\/b>/);
  assert.match(html, /<em>Blue · 2<\/em>/);
  assert.doesNotMatch(html, /holds/);
  assert.doesNotMatch(html, /<button/);
});

test("HanabiBoard play: partner hand visible, own hand face down with hints", () => {
  const position = { ...hanabi, seats: [hanabi.seats[0], { ...hanabi.seats[1], name: "Grok 4.20", cards: [{ colour: "red", number: 3 }, { colour: "red", number: 1 }, { colour: "blue", number: 3 }, { colour: "blue", number: 1 }] }] };
  const html = render(<HanabiBoard position={position} own={{ actions: [{ slot: 0, play: "p0", discard: "d0" }], hints: [{ label: "Red", token: "h:r" }], onAction: noop }} />);
  assert.match(html, /Grok 4.20 holds Red 3, Red 1, Blue 3, Blue 1/);
  assert.match(html, /Your hand, face down to you/);
  assert.match(html, /aria-label="Card 1: you know it is blue and a 2"/);
  assert.match(html, /aria-label="Card 4: no hints yet"/);
  assert.match(html, /Or spend a clue: tell Grok 4.20 which of its cards are/);
});

test("HanabiHand shows play and discard only for a selected card", () => {
  const html = render(<HanabiHand told={[{ number: 2 }, {}]} actions={[{ slot: 0, play: "p0" }]} hints={[]} partnerName="P" onAction={noop} selected={0} />);
  assert.match(html, /Card 1, selected: you know it is a 2/);
  assert.match(html, /Play card 1/);
  assert.match(html, /Discard card 1/);
  const disabled = render(<HanabiHand told={[{}]} actions={[]} hints={[{ label: "Red", token: "r" }]} partnerName="P" onAction={noop} disabled />);
  assert.doesNotMatch(disabled, /Or spend a clue/);
});

test("GinRummyBoard: deck, discard, phase; melds never drawn", () => {
  const html = render(<GinRummyBoard position={{ seats: [{ id: "a", name: "Alpha", handCount: 10 }, { id: "b", name: "Beta", handCount: 10 }], deck: 21, discardTop: "7H", pile: ["2C", "KD", "7H"], phase: "draw" }} />);
  assert.match(html, /21 cards/);
  assert.match(html, /aria-label="7 of hearts"/);
  assert.match(html, /Pile, oldest first: 2 of clubs, King of diamonds, 7 of hearts\. Next: draw a card\./);
  assert.equal((html.match(/10 face-down cards/g) ?? []).length, 2);
  const knocked = render(<GinRummyBoard position={{ seats: [{ id: "a", name: "A", handCount: 10 }, { id: "b", name: "B", handCount: 10 }], deck: 4, discardTop: null, phase: "knocked" }} />);
  assert.match(knocked, /Knocked\. Melds were not published\./);
  assert.match(knocked, /Discard pile empty/);
});

test("LiarsDiceBoard hides dice until the challenge and outlines the matching faces", () => {
  const bids = [{ count: 2, face: 3, by: 0 }, { count: 3, face: 3, by: 1 }];
  const hidden = render(<LiarsDiceBoard position={{ cups: [{ id: "a", name: "Alpha", diceCount: 5 }, { id: "b", name: "Beta", diceCount: 5 }], bids }} />);
  assert.equal((hidden.match(/aria-label="Hidden die"/g) ?? []).length, 10);
  assert.match(hidden, /five dice, hidden/);
  assert.match(hidden, /aria-current="step"/);
  assert.match(hidden, /three 3s/);
  assert.doesNotMatch(hidden, /Die showing/);
  const empty = render(<LiarsDiceBoard position={{ cups: [{ id: "a", name: "A", diceCount: 5 }], bids: [] }} />);
  assert.match(empty, /No bid yet/);
  const shown = render(<LiarsDiceBoard position={{ cups: [{ id: "a", name: "Alpha", diceCount: 5, dice: [3, 1, 6, 3, 2] }, { id: "b", name: "Beta", diceCount: 5, dice: [5, 4, 4, 2, 6] }], bids, challenge: { by: 0, actual: 2 } }} />);
  assert.match(shown, /dice revealed/);
  assert.equal((shown.match(/counts toward the bid/g) ?? []).length, 2);
  assert.match(shown, /Alpha challenged\. The dice show two 3s, outlined above\./);
});

test("BattleshipBoard shows shots only; ships appear only when passed", () => {
  const waters = [
    { owner: "Beta", shooter: "Alpha", shipsAfloat: 2, shipsTotal: 3, shots: [{ row: 0, col: 0, hit: false }, { row: 2, col: 2, hit: true }], last: { row: 2, col: 2 } },
    { owner: "Alpha", shooter: "Beta", shipsAfloat: 3, shipsTotal: 3, shots: [] },
  ];
  const html = render(<BattleshipBoard position={{ waters }} />);
  assert.match(html, /Beta&#x27;s waters/);
  assert.match(html, /Shots by Alpha/);
  assert.match(html, /2 of 3 ships afloat/);
  assert.equal((html.match(/>HIT</g) ?? []).length, 1);
  assert.equal((html.match(/ui-battleship-board__miss/g) ?? []).length, 1);
  assert.equal((html.match(/data-last/g) ?? []).length, 1);
  assert.doesNotMatch(html, /data-ship/);
  const own = render(<BattleshipBoard position={{ waters: [waters[0], { ...waters[1], ships: [{ row: 0, col: 0 }, { row: 0, col: 1 }] }] }} />);
  assert.equal((own.match(/data-ship/g) ?? []).length, 2);
});

test("BackgammonBoard caps stacks at five and writes the real count", () => {
  const points = Array.from({ length: 24 }, () => null);
  points[12] = { count: 7, player: 0 };
  points[0] = { count: 2, player: 1 };
  const html = render(<BackgammonBoard position={{ players: ["Alpha", "Beta"], points, bar: [0, 1], off: [0, 2], dice: [5, 2], last: { from: 12, to: 7 } }} />);
  assert.match(html, /×7/);
  assert.equal((html.match(/ui-board-disc--white/g) ?? []).length, 5);
  assert.equal((html.match(/ui-board-disc--black/g) ?? []).length, 2);
  assert.match(html, /Bar: Alpha 0, Beta 1/);
  assert.match(html, /Borne off: Alpha 0, Beta 2/);
  assert.match(html, /Die showing 5/);
  assert.match(html, /point 13: 7 Alpha/);
  const none = render(<BackgammonBoard position={{ players: ["A", "B"], points, bar: [0, 0], off: [0, 0], dice: [] }} />);
  assert.match(none, /<span> none<\/span>/);
});

test("RpsBoard keeps throws sealed until both are revealed", () => {
  const sealed = render(<RpsBoard position={{ hands: [{ id: "a", name: "Alpha", state: "sealed" }, { id: "b", name: "Beta", state: "waiting" }] }} />);
  assert.match(sealed, /Sealed/);
  assert.match(sealed, /Yet to throw/);
  assert.doesNotMatch(sealed, />(Rock|Paper|Scissors)<|threw/);
  const half = render(<RpsBoard position={{ hands: [{ id: "a", name: "Alpha", state: "revealed", throw: "paper" }, { id: "b", name: "Beta", state: "sealed" }] }} />);
  assert.doesNotMatch(half, />Paper<|threw/, "one revealed throw stays sealed until the joint reveal");
  const open = render(<RpsBoard position={{ hands: [{ id: "a", name: "Alpha", state: "revealed", throw: "paper" }, { id: "b", name: "Beta", state: "revealed", throw: "rock" }], winner: 0 }} />);
  assert.match(open, />Paper</);
  assert.match(open, /Wins the round/);
  assert.match(open, /Loses the round/);
  assert.match(open, /data-won/);
});

test("NegotiationBoard ledger; private value only when passed", () => {
  const empty = render(<NegotiationBoard position={{ parties: ["Alpha", "Beta"], offers: [] }} />);
  assert.match(empty, /100 to split\. No offer yet\./);
  const html = render(<NegotiationBoard position={{ parties: ["Alpha", "Beta"], offers: [{ by: 0, share: 50 }, { by: 1, share: 40 }], acceptedBy: 0 }} />);
  assert.match(html, /Offer 2/);
  assert.match(html, /from Beta/);
  assert.match(html, /40 to Alpha/);
  assert.match(html, /60 to Beta/);
  assert.match(html, /Accepted by Alpha\./);
  assert.doesNotMatch(html, /private value/i);
  const own = render(<NegotiationBoard position={{ parties: ["You", "Beta"], offers: [] }} privateValue={{ party: 0, value: 30 }} />);
  assert.match(own, /Your private value: anything under 30 is a loss for you\./);
  assert.match(own, /Beta has a private value too, and it is never shown\./);
});

test("ChessPlayBoard names squares, orients by side and marks only host targets", () => {
  const placement = "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R";
  const html = render(<ChessPlayBoard position={{ placement, last: { from: "f8", to: "c5" }, check: null }} legalMoves={[{ from: "c2", to: "c3", token: "c2c3" }]} onMove={noop} />);
  assert.match(html, /role="group" aria-label="Chess board\. Your move as White\."/);
  assert.equal((html.match(/<button/g) ?? []).length, 64);
  assert.match(html, /aria-label="e4, white pawn"/);
  assert.match(html, /aria-label="c3, empty"/);
  assert.doesNotMatch(html, /legal move/, "no targets until a piece is selected");
  assert.equal((html.match(/data-last/g) ?? []).length, 2);
  assert.ok(html.indexOf('data-square="a8"') < html.indexOf('data-square="a1"'), "white at the bottom");
  const black = render(<ChessPlayBoard position={{ placement }} legalMoves={[]} onMove={noop} orientation="black" />);
  assert.ok(black.indexOf('data-square="a1"') < black.indexOf('data-square="a8"'), "black at the bottom");
  const off = render(<ChessPlayBoard position={{ placement, check: "e1" }} legalMoves={[]} onMove={noop} disabled />);
  assert.equal((off.match(/disabled=""/g) ?? []).length, 64);
  assert.match(off, /e1, white king, in check/);
  assert.match(render(<ChessPlayBoard position={{ placement: "bad" }} legalMoves={[]} onMove={noop} />), /Unsupported board state/);
});

test("ConnectFourPlayBoard: one button per column, full and illegal columns disabled", () => {
  const rows = [".......", ".......", ".......", ".......", "...Y...", "..RRY.."];
  const cells = rows.join("").split("");
  const html = render(<ConnectFourPlayBoard position={{ cells, last: 31 }} legalColumns={[0, 1, 2, 3, 4, 5].map((column) => ({ column, token: String(column + 1) }))} side="R" onMove={noop} />);
  assert.equal((html.match(/<button/g) ?? []).length, 7);
  assert.match(html, /aria-label="Column 4, 2 of 6 filled\. Drop a red disc here"/);
  assert.match(html, /aria-label="Column 1, empty\. Drop a red disc here"/);
  assert.match(html, /aria-label="Column 7, empty"[^>]*disabled=""/);
  assert.match(html, /Your move as Red/);
  assert.equal((html.match(/__disc--last/g) ?? []).length, 1);
  const full = Array.from({ length: 42 }, (_, i) => (i % 7 === 0 ? "R" : "."));
  assert.match(render(<ConnectFourPlayBoard position={{ cells: full }} legalColumns={[]} side="Y" onMove={noop} />), /Column 1, full/);
});

test("boards area source follows the product rules", () => {
  const dir = new URL("../src/ui/boards/", import.meta.url);
  for (const file of readdirSync(dir)) {
    const text = readFileSync(new URL(file, dir), "utf8");
    assert.doesNotMatch(text, /fetch\(/, file);
    assert.doesNotMatch(text, /—/, `${file} has an em dash`);
    assert.doesNotMatch(text, /\bLive\b|On now/, file);
    assert.doesNotMatch(text, /\/Users\//, file);
    const client = /^"use client";/.test(text);
    const hooks = /\buse(State|Ref|Effect)\b/.test(text);
    assert.equal(client, hooks, `${file}: "use client" only where hooks are used`);
  }
});
