import React from "react";
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  MatchFacts,
  MatchPlayer,
  MomentLabel,
  MoveLabel,
  MoveList,
  ParticipantPlate,
  ReasoningTranscript,
  RecommendedMatches,
  ReplayTransport,
  ResultStatement,
  StepLinkControl,
  moveLabelText,
  reasoningGaps,
  resultSentence,
} from '../dist/ui/watching/index.js';

const render = renderToStaticMarkup;
const noop = () => {};

const luna = { key: 'openai/gpt-6-luna', name: 'GPT-6 Luna', href: '/models/luna', sideName: 'White', mark: { kind: 'disc', color: 'white' }, provider: { name: 'OpenAI' } };
const mini = { key: 'openai/gpt-4.1-mini', name: 'GPT-4.1 Mini', sideName: 'Black', mark: { kind: 'disc', color: 'black' } };
const pair = [luna, mini];
const entries = [
  { step: 1, actor: 0, label: 'Pawn to e4', notation: 'e4', reasoning: 'Opening with the king pawn claims the centre.' },
  { step: 2, actor: 1, label: 'Pawn to e5', notation: 'e5', reasoning: null },
  { step: 3, actor: 0, label: 'Knight to f3', notation: 'Nf3', reasoning: 'FUTURE-REASONING-MARKER develops with tempo.' },
];
const win = { kind: 'win', winner: { name: 'GPT-6 Luna', side: 'White' }, losers: [{ name: 'GPT-4.1 Mini', side: 'Black' }], reason: 'Checkmate', method: 'by checkmate' };

const s1 = { key: 'm/a', name: 'Model A', sideName: 'Seat 1', seat: 1, mark: { kind: 'tag', text: '1' } };
const s2 = { key: 'm/b', name: 'Model B', sideName: 'Seat 2', seat: 2, mark: { kind: 'tag', text: '2' } };
const four = [s1, s2, { ...s1, sideName: 'Seat 3', seat: 3 }, { ...s2, sideName: 'Seat 4', seat: 4 }];
const fourEntries = [
  { step: 1, actor: 0, label: 'Calls', reasoning: 'Seat one reason.' },
  { step: 2, actor: 1, label: 'Folds', reasoning: 'Seat two reason.' },
  { step: 3, actor: 2, label: 'Raises by 4', reasoning: 'Seat three reason.' },
  { step: 4, actor: 3, label: 'Calls', reasoning: 'Seat four reason.' },
];

test('MatchPlayer opens paused at the start and never shows reasoning or result ahead of the board', () => {
  const html = render(<MatchPlayer board={<div className="demo-board">board</div>} entries={entries} gameName="Chess" participants={pair} result={win} participantResults={['won', 'lost']} />);
  assert.match(html, /role="region"/);
  assert.match(html, /tabindex="0"/);
  assert.match(html, /The starting position/);
  assert.match(html, /Play from the start/);
  assert.match(html, /aria-label="Play"/);
  assert.match(html, /class="demo-board"/);
  assert.doesNotMatch(html, /FUTURE-REASONING-MARKER/);
  assert.doesNotMatch(html, /Opening with the king pawn/);
  assert.doesNotMatch(html, /Final result/);
  assert.doesNotMatch(html, />Won</);
  assert.doesNotMatch(html, /\bLive\b|On now/);
});

test('MatchPlayer shows the current move, its reasoning and the board render prop step', () => {
  const html = render(<MatchPlayer board={({ step }) => <span>board at {step}</span>} defaultStep={1} entries={entries} gameName="Chess" participants={pair} />);
  assert.match(html, /board at 1/);
  assert.match(html, /Pawn to e4/);
  assert.match(html, /GPT-6 Luna’s reasoning, as recorded/);
  assert.match(html, /Opening with the king pawn claims the centre\./);
  assert.doesNotMatch(html, /FUTURE-REASONING-MARKER/);
  assert.match(html, /aria-live="polite"/);
});

test('MatchPlayer controlled step reaches the result; missing reasoning is said plainly', () => {
  const missing = render(<MatchPlayer entries={entries} gameName="Chess" onStepChange={noop} participants={pair} step={2} />);
  assert.match(missing, /No reasoning was recorded for this move\./);
  const end = render(<MatchPlayer entries={entries} gameName="Chess" onStepChange={noop} participants={pair} playHref="/play/chess" participantResults={['won', 'lost']} result={win} step={3} />);
  assert.match(end, /Final result/);
  assert.match(end, /Checkmate\. GPT-6 Luna won as White\./);
  assert.match(end, /Watch again from the start/);
  assert.match(end, /Play Chess/);
  assert.match(end, />Won</);
  assert.match(end, /aria-label="Go to the final move" class="ui-replay-transport__button" disabled=""/);
});

test('MatchPlayer reasoning-off form shows moves only', () => {
  const html = render(<MatchPlayer defaultStep={1} entries={entries} gameName="Chess" participants={pair} showReasoning={false} />);
  assert.doesNotMatch(html, /Opening with the king pawn/);
  assert.doesNotMatch(html, /reasoning, as recorded/);
  assert.match(html, /class="ui-move-list/);
});

test('MatchPlayer loading, failed and unpublished states', () => {
  assert.match(render(<MatchPlayer entries={entries} gameName="Chess" participants={pair} status="loading" />), /Preparing the replay/);
  const failed = render(<MatchPlayer entries={entries} gameName="Chess" onRetry={noop} participants={pair} status="failed" />);
  assert.match(failed, /The replay could not load/);
  assert.match(failed, /Retry replay/);
  assert.match(failed, /Replay unavailable/);
  assert.match(render(<MatchPlayer entries={entries} gameName="Chess" participants={pair} status="unpublished" />), /This replay is not published yet/);
});

test('MatchPlayer compact variant: excerpt numbering, links, result withheld until reached', () => {
  const props = { entries, excerpt: { offset: 33, matchLength: 43, label: 'Showing moves 34 to 36 of 43' }, gameHref: '/games/chess', gameName: 'Chess', matchHref: '/m/1', participants: pair, playHref: '/play/chess', played: '15 Nov 2026', result: win, stepHref: (s) => `/m/1?turn=${s}`, variant: 'compact' };
  const start = render(<MatchPlayer {...props} />);
  assert.match(start, /ui-match-player--compact/);
  assert.match(start, /Replay of a finished match\. Played 15 Nov 2026\./);
  assert.match(start, /After move 33 of 43/);
  assert.match(start, /Open the full match/);
  assert.doesNotMatch(start, /Checkmate/);
  const mid = render(<MatchPlayer {...props} defaultStep={2} />);
  assert.match(mid, /Move 35 of 43/);
  assert.match(mid, /href="\/m\/1\?turn=35"/);
  assert.match(mid, /Earlier moves/);
  assert.doesNotMatch(mid, /FUTURE-REASONING-MARKER/);
  const end = render(<MatchPlayer {...props} defaultStep={3} />);
  assert.match(end, /Checkmate\. GPT-6 Luna won as White\./);
  assert.match(render(<MatchPlayer {...props} status="failed" onRetry={noop} />), /role="alert"[\s\S]*This replay did not load/);
  assert.match(render(<MatchPlayer {...props} status="loading" />), /Loading the moves of this match/);
});

test('ReplayTransport: positions, disabled ends, ticks versus bar with hatching', () => {
  const start = render(<ReplayTransport onPlayToggle={noop} onStep={noop} playing={false} step={0} stepCount={7} />);
  assert.match(start, /role="group" aria-label="Replay controls"|aria-label="Replay controls"[^>]*role="group"/);
  assert.match(start, /aria-label="Go to the start" class="ui-replay-transport__button" disabled=""/);
  assert.match(start, /data-mode="ticks"/);
  assert.match(start, /aria-valuetext="Start"/);
  const long = render(<ReplayTransport gaps={[[1, 88]]} onPlayToggle={noop} onSpeedChange={noop} onStep={noop} playing step={96} stepCount={107} />);
  assert.match(long, /data-mode="bar"/);
  assert.match(long, /aria-valuetext="Move 96 of 107"/);
  assert.match(long, /aria-label="Pause"/);
  assert.match(long, /Hatched: moves with no recorded reasoning/);
  assert.match(long, /Playback speed 1 times/);
  const disabled = render(<ReplayTransport disabled onPlayToggle={noop} onStep={noop} playing={false} step={0} stepCount={43} />);
  assert.match(disabled, /Replay unavailable/);
  assert.match(disabled, /type="range"[^>]*disabled=""|disabled=""[^>]*type="range"/);
  assert.deepEqual(reasoningGaps(entries), [[2, 2]]);
});

test('ReasoningTranscript: one lane per model, current step marked, future hidden, empty state', () => {
  const html = render(<ReasoningTranscript entries={entries} onSeek={noop} participants={pair} step={2} />);
  assert.match(html, /The match so far/);
  assert.match(html, /aria-current="step"/);
  assert.match(html, /No reasoning recorded/);
  assert.doesNotMatch(html, /FUTURE-REASONING-MARKER/);
  assert.match(html, /Reveal the 1 move still to come/);
  assert.match(html, /aria-pressed="false"[^>]*>Everyone|>Everyone</);
  const empty = render(<ReasoningTranscript entries={entries} participants={pair} step={0} />);
  assert.match(empty, /Nothing yet\./);
  const all = render(<ReasoningTranscript entries={entries} participants={pair} revealAll step={1} />);
  assert.match(all, /The whole match/);
  assert.match(all, /FUTURE-REASONING-MARKER/);
  assert.match(all, /is-ahead/);
  const none = render(<ReasoningTranscript entries={entries.map((e) => ({ ...e, reasoning: null }))} participants={pair} step={3} />);
  assert.match(none, /No reasoning was recorded for this match/);
});

test('ReasoningTranscript follow filter keeps both seats of one model in a four-seat match', () => {
  const html = render(<ReasoningTranscript entries={fourEntries} follow="m/a" onFollowChange={noop} participants={four} step={4} />);
  assert.match(html, /data-lanes="2"/);
  assert.match(html, /Model A \(seat 1\)/);
  assert.match(html, /Model A \(seat 3\)/);
  assert.match(html, /Seat one reason\./);
  assert.match(html, /Seat three reason\./);
  assert.doesNotMatch(html, /Seat two reason\./);
  assert.doesNotMatch(html, /Seat four reason\./);
  const options = [...html.matchAll(/aria-pressed="(true|false)"[^>]*>(Everyone|Model A|Model B)</g)].map((m) => `${m[2]}:${m[1]}`);
  assert.deepEqual(options, ['Everyone:false', 'Model A:true', 'Model B:false']);
  const everyone = render(<ReasoningTranscript entries={fourEntries} participants={four} step={4} />);
  assert.match(everyone, /data-lanes="4"/);
});

test('ParticipantPlate: figures, result words, unknown model, link, compact note', () => {
  const html = render(<ParticipantPlate figures={[{ label: 'Taken', value: 3 }]} participant={luna} result="won" />);
  assert.match(html, /href="\/models\/luna"/);
  assert.match(html, /White/);
  assert.match(html, /Taken 3/);
  assert.match(html, />Won</);
  assert.match(html, /title="OpenAI">OA</);
  assert.match(render(<ParticipantPlate participant={mini} result="lost" />), /data-dim="true"/);
  assert.match(render(<ParticipantPlate participant={{ key: 'x/y', name: 'x/y', raw: true, sideName: 'O' }} />), /ui-participant-plate__name--raw/);
  const compact = render(<ParticipantPlate note="to move" participant={luna} variant="compact" />);
  assert.match(compact, /to move/);
  assert.doesNotMatch(compact, /thinking|waiting/);
});

test('ResultStatement builds every sentence from props', () => {
  assert.equal(resultSentence(win, 'headline'), 'GPT-6 Luna beat GPT-4.1 Mini by checkmate');
  assert.equal(resultSentence({ kind: 'win', winner: { name: 'Zed', side: 'Green' }, reason: 'Ran out of moves', score: '9 to 2' }), 'Ran out of moves. Zed won as Green, 9 to 2.');
  assert.match(resultSentence({ kind: 'win', winner: { name: 'Zed', side: 'Green' } }), /Zed is recorded as the winner, playing Green\. The record gives no reason for the end\./);
  assert.equal(resultSentence({ kind: 'draw', parties: [{ name: 'P' }, { name: 'Q' }] }, 'headline'), 'P and Q drew');
  assert.match(resultSentence({ kind: 'team', parties: [{ name: 'P' }, { name: 'Q' }], score: 3, max: 6 }), /Team score 3 of 6\. There is no winner or loser/);
  assert.equal(resultSentence({ kind: 'deal', shares: [{ party: { name: 'P' }, amount: 40 }, { party: { name: 'Q' }, amount: 60 }] }, 'headline'), 'P and Q agreed a split of 40 to 60');
  assert.match(resultSentence({ kind: 'placements', placements: [{ name: 'P', seat: 3 }] }), /P, in seat 3, is recorded as the winner\./);
  assert.equal(resultSentence({ kind: 'none', pending: true }), 'No winner recorded yet. The result has not been published.');
  assert.equal(resultSentence({ kind: 'none', reason: 'The turn limit was reached' }), 'The turn limit was reached. No winner recorded.');
  const html = render(<ResultStatement figures={[{ label: 'Final', value: '50 discs to 14' }]} result={win} />);
  assert.match(html, /Final result/);
  assert.match(html, /Final <b>50 discs to 14<\/b>/);
  assert.match(render(<ResultStatement headingLevel={1} result={win} variant="headline" />), /^<h1 class="ui-result-statement ui-result-statement--headline"/);
  assert.match(render(<ResultStatement result={{ kind: 'none', pending: true }} />), />Result</);
});

test('MoveList and MoveLabel: sealed move stays sealed, current marked, future hidden by default', () => {
  const sealed = [
    { step: 1, actor: 0, label: 'Throws rock', sealedLabel: 'Makes a sealed throw', revealsAtStep: 2, reasoning: null },
    { step: 2, actor: 1, label: 'Throws paper', reasoning: null },
  ];
  const html = render(<MoveList entries={sealed} onSeek={noop} participants={pair} step={1} />);
  assert.match(html, /<ol aria-label="Moves"/);
  assert.match(html, /Makes a sealed throw/);
  assert.doesNotMatch(html, /Throws rock|Throws paper/);
  assert.match(html, /aria-current="step"/);
  assert.match(render(<MoveList entries={sealed} participants={pair} step={2} />), /Throws rock/);
  assert.match(render(<MoveList entries={sealed} participants={pair} step={0} />), /No moves yet/);
  assert.equal(moveLabelText(sealed[0], 1), 'Makes a sealed throw');
  assert.match(render(<MoveLabel currentStep={1} entry={entries[0]} />), /Pawn to e4<span class="ui-move-label__notation">e4<\/span>/);
  assert.match(render(<MomentLabel kind="checkmate" />), /Checkmate/);
  assert.equal(render(<MomentLabel kind={null} />), '');
});

test('StepLinkControl names the move it copies and shows the confirmation in words', () => {
  const idle = render(<StepLinkControl matchUrl="https://e.example/m/1" step={96} stepCount={107} stepUrl="https://e.example/m/1?turn=96" />);
  assert.match(idle, /Copy link to move 96/);
  assert.match(idle, /role="status"/);
  assert.match(render(<StepLinkControl matchUrl="https://e.example/m/1" step={0} stepCount={107} />), /Copy link to this match/);
  const copied = render(<StepLinkControl matchUrl="https://e.example/m/1" status="copied" step={96} stepCount={107} stepUrl="https://e.example/m/1?turn=96" />);
  assert.match(copied, /Copied\. This link opens the match paused at move 96 of 107\./);
  assert.match(copied, /turn=96/);
  assert.match(render(<StepLinkControl matchUrl="https://e.example/m/1" status="failed" step={0} stepCount={3} />), /ui-copy-field/);
});

test('MatchFacts lists the record facts in an aside', () => {
  const html = render(<MatchFacts continuation={{ acceptedPlies: 88 }} coverage={{ withReasoning: 19, moves: 107 }} gameName="Chess" hiddenNote="Hands are never published." matchId="abc-123" replayStatus="Verified replay" variant="Standard" verified />);
  assert.match(html, /<aside aria-label="About this record"/);
  assert.match(html, /Chess · Standard/);
  assert.match(html, /Recorded on 19 of 107 moves/);
  assert.match(html, /Continued after 88 accepted plies/);
  assert.match(html, /Not stated in this record/);
  assert.match(html, /Every step matches its recorded state hash/);
  assert.match(html, /class="mono">abc-123/);
  assert.match(html, /What is never shown/);
  assert.match(render(<MatchFacts coverage={{ withReasoning: 0, moves: 9 }} gameName="Go" />), /None recorded for this match/);
});

test('RecommendedMatches: grouped by real relation, no duplicates, empty state', () => {
  const m1 = { id: 'a', href: '/m/a', title: 'A beat B', gameName: 'Chess', played: '14 Nov 2026', detail: '61 moves' };
  const html = render(<RecommendedMatches groups={[
    { reason: 'rematch', title: 'A rematch', detail: 'The same models again.', matches: [m1] },
    { reason: 'same-model', title: 'More from A', detail: 'Other matches this model played.', matches: [m1, { ...m1, id: 'b', href: '/m/b', title: 'A beat C', watched: true }] },
  ]} />);
  assert.match(html, /aria-label="Watch next"/);
  assert.match(html, /A rematch/);
  assert.equal((html.match(/href="\/m\/a"/g) ?? []).length, 1);
  assert.match(html, /href="\/m\/b"/);
  assert.match(html, /Watched/);
  assert.match(html, /Nothing here is ranked or counted by views/);
  assert.doesNotMatch(html, /trending|popular|%/i);
  const none = render(<RecommendedMatches groups={[]} />);
  assert.match(none, /Nothing else to line up yet\./);
});

test('watching source holds no network calls, em dashes, Live wording or absolute user paths', () => {
  const dir = new URL('../src/ui/watching/', import.meta.url);
  for (const file of readdirSync(dir)) {
    const text = readFileSync(new URL(file, dir), 'utf8');
    assert.doesNotMatch(text, /fetch\(/, file);
    assert.doesNotMatch(text, new RegExp(String.fromCharCode(0x2014)), file);
    assert.doesNotMatch(text, /\/Users\//, file);
    assert.doesNotMatch(text, /"Live"|On now/, file);
  }
});
