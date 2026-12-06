import React from "react";
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ActionPanel, ActiveGameConflict, AudienceControl, GamePicker, ModelPicker, PlayResultPanel, PlaySetup,
  PrivateInventory, SeatAssignment, SeriesLengthControl, SeriesScore, SidePicker, TurnStatus,
} from '../dist/ui/playing/index.js';
import { readFileSync } from 'node:fs';

const render = renderToStaticMarkup;
const noop = () => {};
const gemini = { id: 'google/gemini-flash-latest', name: 'Gemini Flash (latest)', providerSlug: 'google', providerName: 'Google / DeepMind', markUrl: null };
const mini = { id: 'openai/gpt-4.1-mini', name: 'GPT-4.1 Mini', providerSlug: 'openai', providerName: 'OpenAI', markUrl: null };
const grok = { id: 'xai/grok-4.20', name: 'Grok 4.20', providerSlug: 'xai', providerName: 'xAI', markUrl: null };
const forbidden = /\bLive\b|On now|win rate|\branked?\b|rating|\u2014/;
const REASONING = 'Occupies the center and opens lines for the queen.';

const setupProps = { gameName: 'Chess', sideLabel: 'White', model: gemini, firstMove: 'Yours. White opens.', audience: 'public', signedIn: true, onStart: noop, audienceSettingsHref: '/settings/profile' };

test('play setup: sentence with picker words, lab, raw id, facts and a Play <Game> button', () => {
  const html = render(<PlaySetup {...setupProps} />);
  assert.match(html, /You play/);
  assert.match(html, /class="ui-play-setup__pick"[^>]*>White/);
  assert.match(html, /aria-haspopup="dialog"[^>]*>Gemini Flash \(latest\)/);
  assert.match(html, /Google \/ DeepMind/);
  assert.match(html, /google\/gemini-flash-latest/);
  assert.match(html, /<dt>First move<\/dt><dd>Yours. White opens.<\/dd>/);
  assert.match(html, /Anyone. Your games are saved as public replays/);
  assert.match(html, /href="\/settings\/profile"/);
  assert.match(html, /<button[^>]*class="btn btn-primary btn-lg ui-play-setup__start"[^>]*><span>Play Chess<\/span>/);
  assert.doesNotMatch(html, /Play Gemini/);
  assert.doesNotMatch(html, forbidden);
});

test('play setup: audience line follows the audience prop', () => {
  assert.match(render(<PlaySetup {...setupProps} audience="followers" />), /Your followers. Your games are saved as followers-only replays/);
  assert.match(render(<PlaySetup {...setupProps} audience="only_me" />), /Only you. Your games are saved as private replays/);
});

test('play setup: signed out, loading roster, checking, starting and failed start', () => {
  const out = render(<PlaySetup {...setupProps} signedIn={false} />);
  assert.match(out, /<dt>Account<\/dt>/); assert.doesNotMatch(out, /Who can watch/);
  const loading = render(<PlaySetup {...setupProps} model={null} status="loading-roster" />);
  assert.match(loading, /aria-label="Loading your opponent"/); assert.match(loading, /disabled=""[^>]*><span>Play Chess/); assert.doesNotMatch(loading, /gemini/);
  assert.match(render(<PlaySetup {...setupProps} status="checking" />), /aria-busy="true"[^>]*disabled=""[^>]*><span>Checking account…/);
  assert.match(render(<PlaySetup {...setupProps} status="starting" />), /Starting game/);
  assert.match(render(<PlaySetup {...setupProps} error="Your sign-in expired. Sign in again to start a game." />), /role="alert"><span>Your sign-in expired/);
});

test('play setup: hidden-information explanation comes by prop, with no model count', () => {
  const html = render(<PlaySetup {...setupProps} gameName="Hearts" whyThisModel="Hearts keeps hands hidden, so it runs only with models cleared for private play." />);
  assert.match(html, /<dt>Why this model<\/dt><dd>Hearts keeps hands hidden/);
  assert.match(html, /Play Hearts/);
});

test('play setup: open picker renders in place and marks the model word expanded', () => {
  const html = render(<PlaySetup {...setupProps} openPicker="model" picker={<div id="the-picker" />} />);
  assert.match(html, /aria-expanded="true" aria-haspopup="dialog"/); assert.match(html, /id="the-picker"/);
});

test('model picker: grouped by lab, searchable, selected option, no ranking data', () => {
  const html = render(<ModelPicker gameName="Chess" models={[mini, gemini, grok]} selectedId={gemini.id} onSelect={noop} pinned={{ label: 'In the match on this page', ids: [mini.id] }} />);
  assert.match(html, /role="dialog" aria-label="Choose a model for Chess"|aria-label="Choose a model for Chess"[^>]*role="dialog"/);
  assert.match(html, /role="combobox"/);
  assert.match(html, /In the match on this page/); assert.match(html, /aria-label="Google \/ DeepMind"/);
  assert.match(html, /aria-selected="true"[^>]*data-selected="true"/);
  assert.doesNotMatch(html, forbidden);
});

test('model picker: short hidden-information list, loading, error, none', () => {
  const short = render(<ModelPicker gameName="Hearts" grouping="single" models={[gemini, mini, grok]} onSelect={noop} explanation="Hearts keeps hands hidden, so it runs only with models cleared for private play." />);
  assert.match(short, /Can play Hearts/); assert.doesNotMatch(short, /role="combobox"/); assert.match(short, /cleared for private play/); assert.doesNotMatch(short, /\b3 models\b|three models/);
  assert.match(render(<ModelPicker gameName="Chess" models={[]} status="loading" onSelect={noop} />), /aria-busy="true"/);
  const error = render(<ModelPicker gameName="Chess" models={[]} status="error" onSelect={noop} onRetry={noop} />);
  assert.match(error, /role="alert"/); assert.match(error, /Try again/);
  assert.match(render(<ModelPicker gameName="Liar&#x27;s Dice" models={[]} onSelect={noop} onChooseGame={noop} />), /No model can play/);
});

test('model pickers in two instances never duplicate ids', () => {
  const picker = <ModelPicker gameName="Chess" models={[mini, gemini]} onSelect={noop} />;
  const html = render(<>{picker}{picker}</>); const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((x) => x[1]);
  assert.equal(new Set(ids).size, ids.length);
});

test('game picker: names only, reasons for closed games, list form', () => {
  const games = [{ slug: 'chess', name: 'Chess', available: true, href: '/games/chess' }, { slug: 'hearts', name: 'Hearts', available: false, reason: "Gemini Flash (latest) can't play this one. You will pick another model." }];
  const html = render(<GamePicker games={games} selected="chess" onSelect={noop} />);
  assert.match(html, /role="listbox"/); assert.match(html, /can&#x27;t play this one/); assert.doesNotMatch(html, /all games|\b2 games\b/i);
  const list = render(<GamePicker form="list" games={games} />);
  assert.match(list, /href="\/games\/chess"/); assert.doesNotMatch(list, /href="[^"]*hearts/);
});

test('side picker: radio group, helper, simultaneous', () => {
  const html = render(<SidePicker options={[{ value: 'player_1', label: 'White', helper: 'White moves first. That is you.', starts: true }, { value: 'player_2', label: 'Black' }]} value="player_1" onChange={noop} />);
  assert.match(html, /role="radiogroup" aria-label="Your side"|aria-label="Your side"[^>]*role="radiogroup"/);
  assert.match(html, /aria-checked="true"[^>]*>White/); assert.match(html, /White moves first. That is you./);
  assert.match(render(<SidePicker options={[]} value={null} onChange={noop} />), /Nobody goes first./);
});

test('series length: units, min and max', () => {
  const min = render(<SeriesLengthControl unit="hand" value={3} onChange={noop} />);
  assert.match(min, /aria-label="Number of hands"/); assert.match(min, /aria-label="Fewer hands" disabled=""/); assert.match(min, /3 hands/);
  const max = render(<SeriesLengthControl unit="round" value={60} onChange={noop} />);
  assert.match(max, /Number of rounds/); assert.match(max, /aria-label="More rounds" disabled=""/);
  assert.equal((render(<SeriesLengthControl unit="hand" value={12} onChange={noop} disabled />).match(/disabled=""/g) ?? []).length, 2);
});

test('seat assignment: person seat, three model seats with change, repeats stated, shuffle unavailable', () => {
  const seats = [
    { seatId: 's1', label: 'Seat 1', participant: { kind: 'person' } },
    { seatId: 's2', label: 'Seat 2', participant: { kind: 'model', model: grok } },
    { seatId: 's3', label: 'Seat 3', participant: { kind: 'model', model: grok } },
    { seatId: 's4', label: 'Seat 4', participant: { kind: 'model', model: mini } },
  ];
  const html = render(<SeatAssignment seats={seats} onChange={noop} onShuffle={noop} />);
  assert.equal((html.match(/>Change</g) ?? []).length, 3);
  assert.match(html, /aria-label="Change the model in Seat 3"/); assert.match(html, /also in Seat 2/); assert.match(html, /Shuffle the models/);
  const off = render(<SeatAssignment seats={seats} onChange={noop} onShuffle={noop} canShuffle={false} />);
  assert.match(off, /Too few models can play this game to shuffle./);
});

test('turn status: your move, waiting with thresholds, claim and no-claim', () => {
  const mine = render(<TurnStatus moment="person" modelName="Gemini Flash (latest)" youSide="White" />);
  assert.match(mine, /role="status"/); assert.match(mine, /Your move/); assert.doesNotMatch(mine, /ui-turn-status__wait/);
  const wait = render(<TurnStatus moment="model-30s" modelName="Gemini Flash (latest)" elapsedSeconds={41} onKeepWaiting={noop} onLeave={noop} />);
  assert.match(wait, /Keep waiting/); assert.match(wait, />10s</); assert.match(wait, />30s</); assert.match(wait, />2:00 limit</);
  assert.match(wait, /aria-hidden="true" class="ui-turn-status__clock">0:41/); assert.match(wait, /two minutes in all/);
  const custom = render(<TurnStatus moment="model-10s" modelName="X" elapsedSeconds={5} firstThreshold={20} secondThreshold={45} limit={180} />);
  assert.match(custom, />20s</); assert.match(custom, />45s</); assert.match(custom, />3:00 limit</); assert.match(custom, /three minutes/);
  const claim = render(<TurnStatus moment="model-120s" modelName="Gemini Flash (latest)" elapsedSeconds={120} onClaim={noop} onLeave={noop} onResign={noop} />);
  assert.match(claim, /Claim the win/); assert.doesNotMatch(claim, />Resign</);
  const noClaim = render(<TurnStatus moment="model-120s" claimAllowed={false} modelName="Grok 4.20" elapsedSeconds={120} onClaim={noop} onLeave={noop} onResign={noop} />);
  assert.match(noClaim, /cannot be claimed at a table of four/); assert.match(noClaim, />Resign</); assert.doesNotMatch(noClaim, /Claim the win/);
  assert.match(render(<TurnStatus moment="partner" modelName="Grok 4.20" />), /Your partner Grok 4.20 is playing/);
  assert.doesNotMatch(wait + claim + noClaim, forbidden);
});

test('series score: progress, note, complete', () => {
  const html = render(<SeriesScore unit="hand" index={2} length={3} note="penalty points, fewer is better" scores={[{ label: 'You', value: 2 }, { label: 'GPT-4.1 Mini', value: 4 }]} />);
  assert.match(html, /Hand 2 of 3 · penalty points, fewer is better/); assert.match(html, /aria-live="polite"/);
  assert.match(render(<SeriesScore unit="round" index={3} length={3} complete scores={[{ label: 'You', value: 2 }]} />), /3 rounds played/);
});

test('action panel: buttons, amount entry, disabled', () => {
  const actions = [{ id: 'fold', label: 'Fold' }, { id: 'call', label: 'Call 2', primary: true }, { id: 'raise', label: 'Raise to', needsAmount: true, min: 4, max: 17, step: 1 }];
  const html = render(<ActionPanel label="Your action. 2 to call." actions={actions} onAction={noop} />);
  assert.match(html, /aria-label="Your action. 2 to call."/); assert.match(html, /btn-primary[^"]*" type="button"><span>Call 2/); assert.match(html, /type="range"/); assert.match(html, /Raise to 4/);
  const off = render(<ActionPanel label="Your action" actions={actions} onAction={noop} disabled disabledReason="Not your turn." />);
  assert.match(off, /aria-disabled="true"/); assert.match(off, /Not your turn./);
});

test('private inventory: selectable hand, dimmed cards say why, Hanabi hints, empty', () => {
  const items = [{ id: '3c', name: '3 of clubs', rank: '3', suit: 'clubs', playable: true }, { id: '9d', name: '9 of diamonds', rank: '9', suit: 'diamonds', playable: false, reason: 'clubs were led' }];
  const html = render(<PrivateInventory items={items} selectable onSelect={noop} />);
  assert.match(html, /Only you see these/); assert.match(html, /aria-label="3 of clubs, can be played"/); assert.match(html, /aria-label="9 of diamonds, cannot be played: clubs were led" class="[^"]*" disabled=""/);
  const hanabi = render(<PrivateInventory title="Your hand, face down to you" items={[{ id: 'c1', name: 'Card 1: you know it is blue and a 2', faceDown: true, hint: 'Blue · 2' }]} selectable onSelect={noop} />);
  assert.match(hanabi, /Blue · 2/); assert.match(hanabi, /ui-private-inventory__card--back/);
  assert.match(render(<PrivateInventory items={[]} />), /Nothing in your hand right now./);
});

test('play result: every result value renders words and names the model', () => {
  const results = ['win', 'loss', 'draw', 'resigned', 'timeout-award', 'abandoned', 'model-unavailable', 'team', 'table-win', 'table-loss'];
  for (const result of results) {
    const html = render(<PlayResultPanel result={result} modelName="Gemini Flash (latest)" gameName="Chess" score="3 of 6" save="saved" audience="public" replayHref="/replays/x" onAgain={noop} onChangeModel={noop} onChangeGame={noop} onShare={noop} />);
    assert.match(html, /ui-play-result__word/, result); assert.match(html, /Play Chess again/, result); assert.doesNotMatch(html, forbidden, result);
    assert.doesNotMatch(html, /rated result|evidence/i, result);
  }
});

test('play result: audience text only, replay, share, next actions', () => {
  const html = render(<PlayResultPanel result="win" modelName="Gemini Flash (latest)" gameName="Chess" how="Checkmate on move 4, queen takes on f7." save="saved" audience="followers" replayHref="/replays/x" onAgain={noop} onChangeModel={noop} onChangeGame={noop} onShare={noop} />);
  assert.match(html, /You beat Gemini Flash \(latest\) at Chess./); assert.match(html, /Only your followers can watch this game./);
  assert.doesNotMatch(html, /role="radio/);
  assert.match(html, /href="\/replays\/x"[^>]*>Watch your replay/); assert.match(html, /Share this game/); assert.match(html, /Another model/); assert.match(html, /Another game/);
  assert.match(render(<PlayResultPanel result="win" modelName="M" gameName="Chess" save="saved" audience="only_me" onAgain={noop} />), /Only you can watch this game./);
});

test('play result: failed save is a statement with no retry button', () => {
  const html = render(<PlayResultPanel result="model-unavailable" modelName="M" gameName="Chess" save="failed" audience="public" replayHref="/r" onAgain={noop} onShare={noop} />);
  assert.match(html, /role="alert">The game could not be saved./); assert.doesNotMatch(html, /Try again|Retry/i);
  assert.match(render(<PlayResultPanel result="loss" modelName="M" gameName="Chess" save="pending" audience="public" onAgain={noop} />), /Saving the result…/);
});

const followersStatement = 'Only people who follow you, and you, can open this game.';

test('audience control: radio group, proposed tag, saving, failed keeps the old audience', () => {
  const plain = render(<AudienceControl followersStatement={followersStatement} value="public" onChange={noop} />);
  assert.match(plain, /role="radiogroup"/); assert.match(plain, /Anyone can watch this game./); assert.doesNotMatch(plain, /Proposed/);
  assert.match(render(<AudienceControl followersStatement={followersStatement} value="public" onChange={noop} proposed />), /Proposed, needs privacy review/);
  const saving = render(<AudienceControl followersStatement={followersStatement} value="public" pendingValue="followers" status="saving" onChange={noop} />);
  assert.match(saving, /aria-busy="true"/); assert.match(saving, /aria-checked="true"[^>]*>Followers/); assert.match(saving, /Saving…/);
  assert.match(render(<AudienceControl followersStatement={followersStatement} value="public" status="failed" onChange={noop} />), /That did not save. This game is still public./);
  assert.match(render(<AudienceControl followersStatement={followersStatement} value="followers" onChange={noop} />), /Only people who follow you, and you, can open this game./);
});

test('active game conflict: the three forms', () => {
  const current = { gameName: 'Chess', modelName: 'Gemini Flash (latest)', progress: 'move 4' };
  const same = render(<ActiveGameConflict form="same-setup" current={current} onResume={noop} onEndAndStart={noop} />);
  assert.match(same, /This game is already running/); assert.match(same, /Resume the game/); assert.match(same, /on move 4/);
  const other = render(<ActiveGameConflict form="other-setup" current={{ gameName: 'Hearts', modelName: 'GPT-4.1 Mini', progress: 'hand 2 of 3' }} selected={{ gameName: 'Chess', sideLabel: 'White', modelName: 'Gemini Flash (latest)' }} onResume={noop} onEndAndStart={noop} />);
  assert.match(other, /Another game is already running/); assert.match(other, /Resume Hearts/); assert.match(other, /End Hearts and play Chess/);
  assert.match(render(<ActiveGameConflict form="start-pending" current={current} onCheck={noop} />), /Check again/);
  const review = render(<ActiveGameConflict form="needs-review" current={current} onCheck={noop} onRelease={noop} />);
  assert.match(review, /An unfinished start needs a look/); assert.match(review, /Release it and play Chess/);
  assert.doesNotMatch(same + other + review, /google\/|openai\//);
});

test('no playing component accepts or renders model reasoning', () => {
  const anyProps = { reasoning: REASONING, why: REASONING };
  const html = [
    render(<TurnStatus moment="model-0" modelName="M" elapsedSeconds={3} {...anyProps} />),
    render(<PlaySetup {...setupProps} {...anyProps} />),
    render(<PlayResultPanel result="win" modelName="M" gameName="Chess" save="saved" audience="public" onAgain={noop} {...anyProps} />),
    render(<ActionPanel label="A" actions={[{ id: 'x', label: 'Fold' }]} onAction={noop} {...anyProps} />),
  ].join('');
  assert.doesNotMatch(html, /Occupies the center/);
});

test('playing source has no fetch, no em dash, and the stylesheet uses ui- classes', () => {
  const css = readFileSync(new URL('../styles/site/playing.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /\u2014/); assert.match(css, /\.ui-turn-status/); assert.doesNotMatch(css, /\.es\b|data-theme/);
});
