import React from "react";
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { APP_WALLS } from "../catalogue/apps-fixtures/index.ts";
import { ALL_SHARED_COPY, ONE_LINE_COPY, collectCopy, findCopyViolations, findMarkupViolations, renderScreenState } from "../src/apps/kit/index.ts";
import { APP_SCREENS } from "../dist/apps/index.js";

/*
 * The copy rules, applied to every screen of every game in every fixture state. Passes with empty
 * registries and starts checking as soon as a game registers a screen. Text inside
 * data-reasoning="true" (the models' own words, replays only) is exempt. See docs/apps.md.
 */

test("copy checker: catches each rule and exempts reasoning", () => {
  const html = renderToStaticMarkup(
    <div>
      <p>Live now</p><p>Top of the Leaderboard</p><p>No clock.</p><p>Well played!</p><p>A long pause {"\u2014"} then a move</p>
      <p>[Retired model]</p><p>No clock. Take as long as you like.</p><button aria-label="Refresh the table">x</button>
      <blockquote data-reasoning="true"><p>The rook on the seventh rank is live. The bot is locked in!</p></blockquote>
    </div>,
  );
  const rules = findMarkupViolations(html).map((v) => `${v.rule}:${v.match}`);
  for (const expected of ["banned-word:Live", "banned-word:Leaderboard", "banned-word:clock", "exclamation:!", "em-dash:\u2014", "placeholder:[Retired model]", "denied-line:Take as long as you like", "banned-word:Refresh", "banned-word:table"]) {
    assert.ok(rules.includes(expected), `${expected} in ${rules.join(", ")}`);
  }
  assert.ok(!rules.some((rule) => /rank|bot|locked/iu.test(rule)), "reasoning is exempt");
  assert.deepEqual(findCopyViolations("Both sides deliver. Robots alive. Seated."), [{ rule: "banned-word", match: "Seated", text: "Both sides deliver. Robots alive. Seated." }]);
});

/** Sentences in one piece of copy: a full stop, question mark or exclamation followed by more text. */
function sentenceCount(text: string): number {
  return text.trim().split(/(?<=[.?!])\s+(?=\S)/u).filter(Boolean).length;
}

/* "match" in the sense of a game is not app copy. These verb uses are the only exceptions. */
const MATCH_VERB_PHRASES = [/\bmatch my phone\b/giu, /\bmodels? match\b/giu, /\bdid not match\b/giu, /\bdoes not match\b/giu];
function matchWord(text: string): string | null {
  let rest = text;
  for (const phrase of MATCH_VERB_PHRASES) rest = rest.replace(phrase, "");
  return rest.match(/\bmatch(?:es|ed|ing)?\b/iu)?.[0] ?? null;
}

/* ErrorLine and EmptyLine: one line each. */
const ONE_LINE_ELEMENTS = /<div class="app-(error|empty)"><p role="(?:alert|status)">([^<]*)<\/p>/gu;
const decode = (value: string) => value.replace(/&#x27;|&#39;/gu, "'").replace(/&quot;/gu, '"').replace(/&lt;/gu, "<").replace(/&gt;/gu, ">").replace(/&amp;/gu, "&");

/** Groups where a model's words may appear. Everywhere else, reasoning markup fails the suite. */
const REASONING_GROUPS = new Set(["replay", "share"]);

/*
 * Known failures, reported here so the suite stays green while the game agents fix them in round two.
 * Both lists must be emptied: remove an id as soon as its screen is fixed, and never add one.
 */
const REASONING_OUTSIDE_REPLAY_ALLOWED = new Set<string>([]);
const MATCH_WORD_ALLOWED = new Set<string>([]);

test("shared copy: every kit constant passes the copy rules, and every one-line constant is one sentence", () => {
  const failures: string[] = [];
  for (const line of ALL_SHARED_COPY) {
    for (const violation of findCopyViolations(line)) failures.push(`${violation.rule} "${violation.match}" in "${line}"`);
    const match = matchWord(line);
    if (match) failures.push(`match word in "${line}"`);
  }
  for (const line of ONE_LINE_COPY) if (sentenceCount(line) !== 1) failures.push(`more than one sentence: "${line}"`);
  assert.deepEqual(failures, []);
  assert.equal(sentenceCount("No connection. Saved 13:40."), 2);
  assert.equal(matchWord("The match changed on another device."), "match");
  assert.equal(matchWord("Match my phone"), null);
});

test("registries: the package exports the same screens the walls render", () => {
  for (const wall of APP_WALLS) {
    if (wall.id === "kit") continue;
    assert.deepEqual(APP_SCREENS[wall.id].map((s: { id: string }) => s.id), wall.screens.map((s) => s.id), wall.id);
  }
});

for (const wall of APP_WALLS) {
  test(`${wall.id}: every screen has fixtures, ids are unique, every state passes the copy rules`, () => {
    const ids = wall.screens.map((screen) => screen.id);
    assert.equal(new Set(ids).size, ids.length, "screen ids are unique");
    for (const fixture of wall.fixtures) assert.ok(ids.includes(fixture.screenId), `fixtures for unknown screen ${fixture.screenId}`);
    const failures: string[] = [];
    for (const screen of wall.screens) {
      assert.match(screen.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/u, `screen id ${screen.id}`);
      const entry = wall.fixtures.find((fixture) => fixture.screenId === screen.id);
      assert.ok(entry && entry.states.length > 0, `${screen.id} has no fixtures`);
      const stateIds = entry.states.map((state) => state.id);
      assert.equal(new Set(stateIds).size, stateIds.length, `${screen.id} state ids are unique`);
      for (const state of entry.states) {
        const html = renderToStaticMarkup(renderScreenState(screen, state));
        const where = `${screen.id}/${state.id}`;
        for (const violation of findMarkupViolations(html)) failures.push(`${where}: ${violation.rule} "${violation.match}" in "${violation.text.slice(0, 120)}"`);
        if (!REASONING_GROUPS.has(screen.group) && html.includes('data-reasoning="true"')) {
          const key = `${wall.id}/${screen.id}`;
          if (REASONING_OUTSIDE_REPLAY_ALLOWED.has(key)) knownReasoning.add(key);
          else failures.push(`${where}: reasoning markup in a ${screen.group} screen; reasoning appears in replays and share images only`);
        }
        for (const piece of collectCopy(html)) {
          const match = matchWord(piece);
          if (!match) continue;
          const key = `${wall.id}/${screen.id}`;
          if (MATCH_WORD_ALLOWED.has(key)) knownMatch.add(key);
          else failures.push(`${where}: the word "${match}" in "${piece.slice(0, 120)}"`);
        }
        for (const found of html.matchAll(ONE_LINE_ELEMENTS)) {
          const text = decode(found[2] ?? "");
          if (sentenceCount(text) > 1) failures.push(`${where}: ${found[1] === "error" ? "ErrorLine" : "EmptyLine"} with more than one sentence: "${text}"`);
        }
      }
    }
    assert.deepEqual(failures, []);
  });
}

const knownReasoning = new Set<string>();
const knownMatch = new Set<string>();
test("known failures: every allow-listed screen still fails (empty the lists as screens are fixed)", () => {
  assert.deepEqual([...knownReasoning].sort(), [...REASONING_OUTSIDE_REPLAY_ALLOWED].sort(), "remove fixed screens from REASONING_OUTSIDE_REPLAY_ALLOWED");
  assert.deepEqual([...knownMatch].sort(), [...MATCH_WORD_ALLOWED].sort(), "remove fixed screens from MATCH_WORD_ALLOWED");
});
