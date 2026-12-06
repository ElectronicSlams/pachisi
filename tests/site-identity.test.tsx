import React from "react";
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  Breadcrumbs, FollowControl, GameIdentityBlock, HowModelsPlayBlock, ModelDetails, ModelIdentityBlock, PlayAction,
  ProfileIdentity, ProviderBlock, ProviderMark, ReasoningExcerpt, ReasoningTicks, ReasoningTicksKey, RulesDisclosure,
  playSeatSentence, providerInitials, trimExcerpt,
} from '../dist/ui/identity/index.js';

const render = renderToStaticMarkup;
const gpt54 = { id: 'openai/gpt-5.4', name: 'GPT-5.4', providerSlug: 'openai', providerName: 'OpenAI', markUrl: null };
const flash = { id: 'google/gemini-flash-latest', name: 'Gemini Flash (latest)', providerSlug: 'google', providerName: 'Google / DeepMind', markUrl: null };
const mini = { id: 'openai/gpt-5-mini', name: 'GPT-5 Mini', providerSlug: 'openai', providerName: 'OpenAI', markUrl: null };
const grok = { id: 'xai/grok-4.20', name: 'Grok 4.20', providerSlug: 'xai', providerName: 'xAI', markUrl: null };
const noDash = (html: string) => assert.doesNotMatch(html, /—/);
const noLive = (html: string) => { assert.doesNotMatch(html, /\bLive\b/); assert.doesNotMatch(html, /On now/i); };

test('ProviderMark: initials when no mark, decorative by default, image when supplied', () => {
  assert.equal(providerInitials('OpenAI'), 'OA');
  assert.equal(providerInitials('Google / DeepMind'), 'GO');
  assert.equal(providerInitials('Anthropic'), 'AN');
  const initials = render(<ProviderMark providerName="OpenAI" />);
  assert.match(initials, /class="ui-provider-mark/); assert.match(initials, />OA</); assert.match(initials, /aria-hidden="true"/);
  const img = render(<ProviderMark providerName="OpenAI" markUrl="/marks/openai.svg" size={32} />);
  assert.match(img, /<img[^>]+src="\/marks\/openai.svg"/); assert.match(img, /alt=""/);
  const named = render(<ProviderMark providerName="OpenAI" decorative={false} />);
  assert.match(named, /role="img"/); assert.match(named, /aria-label="OpenAI"/);
});

test('Breadcrumbs: named nav, links up, current page marked', () => {
  const html = render(<Breadcrumbs items={[{ label: 'Games', href: '/games' }, { label: 'Chess' }]} />);
  assert.match(html, /<nav[^>]+aria-label="Breadcrumb"/);
  assert.match(html, /<a[^>]+href="\/games"[^>]*>Games<\/a>/);
  assert.match(html, /aria-current="page"[^>]*>Chess</);
  assert.equal(render(<Breadcrumbs items={[]} />), '');
});

test('GameIdentityBlock: one h1, definition, difference line only for variants', () => {
  const standard = render(<GameIdentityBlock name="Chess" definition="Chess is a board game for two in which each side tries to trap the other’s king." crumbs={[{ label: 'Games', href: '/games' }, { label: 'Chess' }]} />);
  assert.equal((standard.match(/<h1/g) ?? []).length, 1); assert.match(standard, /<h1[^>]*>Chess<\/h1>/);
  assert.doesNotMatch(standard, /Played differently here/);
  assert.match(standard, /aria-current="page"/);
  const variant = render(<GameIdentityBlock name="Hanabi" definition="Hanabi is a cooperative card game." variantNote="Two colours and a twelve-card deck, for a top score of 6." action={<span>slot</span>} />);
  assert.match(variant, /Played differently here/); assert.match(variant, /twelve-card deck/); assert.match(variant, /slot/);
  noDash(variant);
});

test('PlayAction game form: button names the game, never the model; sentence names side and model', () => {
  const html = render(<PlayAction form="game" gameName="Chess" href="/arena/play?game=chess&model=google%2Fgemini-flash-latest&side=player_1" seat={{ kind: 'side', side: 'White', opponent: flash }} onChange={() => {}} />);
  const button = html.match(/<a[^>]*class="btn[^"]*ui-play-action__button[^>]*>([\s\S]*?)<\/a>/);
  assert.ok(button); assert.match(button[1], /Play Chess/); assert.doesNotMatch(button[1], /Gemini/);
  assert.match(html, /You play White against Gemini Flash \(latest\)\./);
  assert.match(html, /<button[^>]+aria-expanded="false"[^>]*>Change<\/button>/);
  assert.match(html, /Sign in when you start your game\. Watching needs no account\./);
  noLive(html); noDash(html);
});

test('PlayAction sentences cover order, team and four seats without counts', () => {
  assert.equal(playSeatSentence({ kind: 'order', order: 'first', opponent: mini }), 'You move first against GPT-5 Mini.');
  assert.equal(playSeatSentence({ kind: 'team', partner: mini }), 'You and GPT-5 Mini play as one team.');
  assert.equal(playSeatSentence({ kind: 'table', seat: 'Seat 1', others: [flash, mini, grok] }), 'You take Seat 1. Gemini Flash (latest), GPT-5 Mini and Grok 4.20 fill the other seats.');
});

test('PlayAction states: no eligible model and watch only have no button; picker opens; active game replaces button', () => {
  const none = render(<PlayAction form="game" gameName="Hearts" href="/x" seat={{ kind: 'side', side: 'North', opponent: mini }} status="no-model" />);
  assert.match(none, /Hearts cannot be played right now/); assert.doesNotMatch(none, /<a[\s>]/); assert.doesNotMatch(none, /Play Hearts/);
  const watch = render(<PlayAction form="game" gameName="Hearts" href="/x" seat={{ kind: 'side', side: 'North', opponent: mini }} status="watch-only" />);
  assert.match(watch, /Watch only/); assert.doesNotMatch(watch, /<a[\s>]/);
  const open = render(<PlayAction form="game" gameName="Chess" href="/x" seat={{ kind: 'side', side: 'White', opponent: flash }} onChange={() => {}} pickerOpen picker={<div role="dialog">picker</div>} />);
  assert.match(open, /aria-expanded="true"/); assert.match(open, /role="dialog"/);
  const resume = render(<PlayAction form="game" gameName="Chess" href="/x" seat={{ kind: 'side', side: 'White', opponent: flash }} activeGame={<p>Resume notice</p>} />);
  assert.match(resume, /Resume notice/); assert.doesNotMatch(resume, /Play Chess/);
});

test('PlayAction model form: Play <Game> button, other games as links, closed note, not offered state', () => {
  const games = [{ name: 'Tic-Tac-Toe', href: '/arena/play?game=tic-tac-toe' }, { name: 'Connect Four', href: '/arena/play?game=connect-four' }];
  const html = render(<PlayAction form="model" playable defaultGame={{ name: 'Chess', href: '/arena/play?game=chess' }} otherGames={games} closedNote="Not offered: Battleship and the card games." />);
  assert.match(html, /aria-label="Play this model"/);
  assert.match(html, />Play Chess</); assert.doesNotMatch(html, />Play GPT/);
  assert.match(html, /Or at another game/); assert.match(html, /aria-labelledby="/); assert.match(html, /href="\/arena\/play\?game=connect-four"/);
  assert.match(html, /Not offered: Battleship/);
  const off = render(<PlayAction form="model" playable={false} />);
  assert.match(off, /Not offered for play now/); assert.doesNotMatch(off, /<a[\s>]/);
});

test('RulesDisclosure: aim, turn, end, facts ledger, variant note; collapsible form uses details', () => {
  const html = render(<RulesDisclosure gameName="Gin Rummy" rules={{ aim: 'Form sets and runs.', turn: 'Draw one card, then discard one.', ends: 'A knock or gin.' }} variantNote="Seven cards are dealt. Standard Gin Rummy deals ten." facts={{ players: 'Two, head to head', moveFormat: 'draw_stock', hidden: 'Each hand, from the other player and spectators.' }} capUnconfirmed />);
  assert.match(html, /<h2[^>]*>How Gin Rummy is played here<\/h2>/);
  assert.match(html, /If you know the standard game:/);
  assert.match(html, /The aim/); assert.match(html, /A turn/); assert.match(html, /How it ends/);
  assert.match(html, /Players/); assert.match(html, /A move, as a model writes it/); assert.match(html, /mono[^"]*">draw_stock/);
  assert.doesNotMatch(html, /Longest game/); assert.doesNotMatch(html, /When you play/);
  assert.match(html, /being confirmed/);
  const standard = render(<RulesDisclosure gameName="Chess" rules={{ aim: 'a', turn: 'b', ends: 'c' }} />);
  assert.doesNotMatch(standard, /If you know the standard game/); assert.doesNotMatch(standard, /being confirmed/);
  const collapsed = render(<RulesDisclosure gameName="Chess" rules={{ aim: 'a', turn: 'b', ends: 'c' }} presentation="collapsible" />);
  assert.match(collapsed, /<details/); assert.match(collapsed, /<summary[^>]*>How Chess is played here<\/summary>/); assert.doesNotMatch(collapsed, /open=""/);
  assert.match(render(<RulesDisclosure gameName="Chess" rules={{ aim: 'a', turn: 'b', ends: 'c' }} presentation="collapsible" defaultOpen />), /open=""/);
});

test('HowModelsPlayBlock: tabs; standard or private description, never both', () => {
  const payload = [{ key: 'legal_actions', value: '[ … ]', note: 'every move it may make, as a list' }];
  const open = render(<HowModelsPlayBlock gameName="Chess" route="standard" sees="the position and every legal move" payload={payload} />);
  assert.match(open, /What a model is given each turn/);
  assert.match(open, /role="tablist"/); assert.match(open, /When models play each other/); assert.match(open, /When you play a model/);
  assert.match(open, /aria-selected="true"[^>]*>When models play each other/);
  assert.match(open, /It explains itself in public/); assert.match(open, /legal_actions/);
  assert.doesNotMatch(open, /private route/);
  const hidden = render(<HowModelsPlayBlock gameName="Battleship" route="private" sees="its own grid and its shots" payload={payload} />);
  assert.match(hidden, /Newer matches publish no reasoning/); assert.match(hidden, /private route/);
  assert.doesNotMatch(hidden, /It explains itself in public/); assert.doesNotMatch(hidden, /legal_actions:/);
  const person = render(<HowModelsPlayBlock gameName="Chess" route="standard" sees="x" tab="person" />);
  assert.match(person, /You do not see its reasoning/); assert.doesNotMatch(person, /It explains itself in public/);
  const ids = [...render(<>{open}{hidden}</>).matchAll(/\bid="([^"]+)"/g)].map((x) => x[1]);
  const both = render(<><HowModelsPlayBlock gameName="A" route="standard" sees="x" /><HowModelsPlayBlock gameName="B" route="standard" sees="y" /></>);
  const allIds = [...both.matchAll(/\bid="([^"]+)"/g)].map((x) => x[1]);
  assert.equal(new Set(allIds).size, allIds.length); void ids;
});

test('ReasoningTicks: solid where reasoned, hollow where none, flat for other seats; current and decorative', () => {
  const html = render(<ReasoningTicks ticks={['reasoned', 'other', 'silent', 'other', 'reasoned']} step={3} />);
  assert.match(html, /aria-hidden="true"/);
  assert.equal((html.match(/ui-reasoning-ticks__tick--on/g) ?? []).length, 2);
  assert.equal((html.match(/ui-reasoning-ticks__tick--hollow/g) ?? []).length, 1);
  assert.match(html, /tick--hollow ui-reasoning-ticks__tick--current/);
  assert.match(html, /tick--on ui-reasoning-ticks__tick--past/);
  const none = render(<ReasoningTicks ticks={['silent', 'other', 'silent']} />);
  assert.doesNotMatch(none, /tick--on/); assert.doesNotMatch(none, /--current/);
  const key = render(<ReasoningTicksKey />);
  assert.match(key, /a move with the model’s reasoning/); assert.match(key, /a move with none recorded/);
});

test('ModelIdentityBlock: maker link, h1 name, id with Copy, alias note before summary, raw name in mono', () => {
  const html = render(<ModelIdentityBlock identity={gpt54} providerHref="/providers/openai" summary="An OpenAI model, in the roster now." actions={<button type="button">Follow</button>} />);
  assert.match(html, /<a[^>]+href="\/providers\/openai"[^>]*>[\s\S]*OA[\s\S]*OpenAI<\/a>/);
  assert.match(html, /<h1[^>]*>GPT-5\.4<\/h1>/); assert.match(html, /openai\/gpt-5\.4/);
  assert.match(html, /<button[^>]*>Copy id<\/button>/); assert.match(html, /aria-live="polite"/);
  assert.doesNotMatch(html, /role="note"/);
  const alias = render(<ModelIdentityBlock identity={flash} alias={{ lead: '“latest” is a moving name.', body: 'It points at whichever Flash model Google is serving at the time.' }} summary="A Google model." />);
  assert.match(alias, /role="note"/); assert.ok(alias.indexOf('role="note"') < alias.indexOf('A Google model.'));
  const raw = render(<ModelIdentityBlock identity={{ ...gpt54, id: 'openai/gpt-6.2-sol', name: 'openai/gpt-6.2-sol' }} rawName copyable={false} headingLevel={2} size="panel" />);
  assert.match(raw, /<h2[^>]*ui-model-identity__name--raw/); assert.doesNotMatch(raw, /Copy id/);
  assert.doesNotMatch(raw, /<a /);
});

test('ModelDetails renders only the fields passed', () => {
  const html = render(<ModelDetails fields={{ modelId: 'openai/gpt-4.1-mini', roster: 'In the roster, status available', catalogueName: '' }} />);
  assert.match(html, /Exactly what this is/); assert.match(html, /For checking which model played\./);
  assert.match(html, /Model id/); assert.match(html, /class="mono[^"]*">openai\/gpt-4\.1-mini/); assert.match(html, /Roster/);
  assert.doesNotMatch(html, /Catalogue name/); assert.doesNotMatch(html, /Context window/); assert.doesNotMatch(html, /Version that played/);
  assert.equal((html.match(/<dt>/g) ?? []).length, 2);
  assert.doesNotMatch(render(<ModelDetails fields={{}} />), /<dl/);
});

test('ProviderBlock: head with two lists and no counts; item form; empty lists omitted', () => {
  const played = [{ identity: { ...flash, id: 'google/gemini-4-neon', name: 'Gemini 4 Neon' }, href: '/models/google/gemini-4-neon', detail: 'Drew with openai/gpt-6.2-sol at Tic-Tac-Toe. Played 4 Dec 2026.', status: 'playable' as const }];
  const unplayed = [{ identity: flash, href: '/models/google/gemini-flash-latest', detail: 'A moving name.', status: 'playable' as const }];
  const html = render(<ProviderBlock provider={{ name: 'Google / DeepMind', slug: 'google' }} indexHref="/providers" summary="The Google models in the catalogue." played={played} unplayed={unplayed} actions={<button type="button">Follow</button>} />);
  assert.match(html, /<h1[^>]*>[\s\S]*Google \/ DeepMind/); assert.match(html, /href="\/providers"/);
  assert.match(html, /Have played here/); assert.match(html, /No matches yet/); assert.match(html, /Playable now/);
  assert.doesNotMatch(html, /\b\d+ models?\b/);
  const onlyUnplayed = render(<ProviderBlock provider={{ name: 'Cohere', slug: 'cohere' }} unplayed={unplayed} />);
  assert.doesNotMatch(onlyUnplayed, /Have played here/);
  const item = render(<ProviderBlock form="item" provider={{ name: 'Cohere', slug: 'cohere' }} href="/providers/cohere" />);
  assert.match(item, /<article/); assert.match(item, /href="\/providers\/cohere"/); assert.doesNotMatch(item, /<h1/);
});

test('ReasoningExcerpt: mono quote, attribution with link, Another move with count; none and loading states', () => {
  const excerpt = { text: 'Opponent just passed in a nearly finished position, so passing is a safe legal choice to end the game rather than risking a late mistake.', moveText: 'passes.', moveNumber: 57, gameName: 'Go 9×9', opponentName: 'GPT-4.1', playedAt: '2026-06-26T12:00:00Z', matchHref: '/battlefield?match=818a6e86' };
  const html = render(<ReasoningExcerpt modelName="GPT-5.4" excerpt={excerpt} position={{ index: 0, total: 4 }} onAnother={() => {}} />);
  assert.match(html, /In its own words/); assert.match(html, /<figcaption[^>]*>GPT-5\.4 passes\.<\/figcaption>/);
  assert.match(html, /<blockquote[^>]*>Opponent just passed/); assert.match(html, /in full\./);
  assert.match(html, /Move 57 of Go 9×9 against GPT-4\.1\./); assert.match(html, /26 Jun 2026/); assert.match(html, /href="\/battlefield\?match=818a6e86"/);
  assert.match(html, />Another move</); assert.match(html, /1 of 4/);
  const single = render(<ReasoningExcerpt modelName="GPT-5.4" excerpt={excerpt} position={{ index: 0, total: 1 }} onAnother={() => {}} />);
  assert.doesNotMatch(single, /Another move/);
  const cut = render(<ReasoningExcerpt modelName="GPT-5.4" excerpt={excerpt} maxChars={60} />);
  assert.match(cut, /…<\/blockquote>/); assert.match(cut, /cut at 60 characters/);
  assert.equal(trimExcerpt('short', 280).cut, false);
  assert.match(render(<ReasoningExcerpt modelName="GPT-5.4" />), /No reasoning was published/);
  assert.match(render(<ReasoningExcerpt modelName="GPT-5.4" loading />), /aria-busy="true"/);
});

test('ProfileIdentity: full, summary (private) and compact forms', () => {
  const full = render(<ProfileIdentity handle="mira" displayName="Mira" bio="I play language models at board games." joinedAt="2026-09-14T00:00:00Z" website={{ href: 'https://example.dev', host: 'example.dev' }} counts={{ followers: 8, following: 5, followersHref: '/mira/followers', followingHref: '/mira/following' }} actions={<button type="button">Follow</button>} note="Your profile is public." />);
  assert.match(full, /<h1[^>]*dir="auto"[^>]*>Mira<\/h1>/); assert.match(full, /@mira/); assert.match(full, /Joined 14 Sept? 2026/);
  assert.match(full, /href="https:\/\/example.dev"/); assert.match(full, /href="\/mira\/followers"[^>]*>8 followers/);
  assert.match(full, /5 following/); assert.match(full, /Your profile is public\./);
  const summary = render(<ProfileIdentity handle="mira" displayName="Mira" access="summary" joinedAt="2026-09-14T00:00:00Z" website={{ href: 'https://example.dev', host: 'example.dev' }} counts={{ followers: 1, following: 5, followersHref: '/f', followingHref: '/g' }} />);
  assert.match(summary, /Private profile/); assert.doesNotMatch(summary, /Joined/); assert.doesNotMatch(summary, /example.dev/);
  assert.doesNotMatch(summary, /href=/); assert.match(summary, /1 follower ·/);
  const noName = render(<ProfileIdentity handle="mira" />);
  assert.match(noName, /<h1[^>]*>@mira<\/h1>/);
  const compact = render(<ProfileIdentity handle="mira" displayName="Mira" size="compact" />);
  assert.match(compact, /ui-profile-identity--compact/); assert.match(compact, /<h3/); assert.doesNotMatch(compact, /<h1/);
});

test('FollowControl: follow, request, requested with cancel, following pressed, signed out, pending, failed', () => {
  const follow = render(<FollowControl target="model" targetName="GPT-5.4" state="none" onToggle={() => {}} />);
  assert.match(follow, />Follow</); assert.match(follow, /aria-pressed="false"/);
  assert.match(render(<FollowControl target="person" targetName="Mira" state="none" needsRequest onToggle={() => {}} />), />Request to follow</);
  const requested = render(<FollowControl target="person" targetName="Mira" state="requested" needsRequest onToggle={() => {}} onCancelRequest={() => {}} />);
  assert.match(requested, /aria-pressed="true"[^>]*><span>Requested/); assert.match(requested, />Cancel request</); assert.match(requested, /Request to follow Mira sent\./);
  const following = render(<FollowControl target="person" targetName="Mira" state="following" onToggle={() => {}} />);
  assert.match(following, /aria-pressed="true"/); assert.match(following, />Following</); assert.match(following, /aria-live="polite"/);
  const out = render(<FollowControl target="person" targetName="Mira" state="none" needsRequest signInHref="/login?next=/mira" />);
  assert.match(out, /<a[^>]+href="\/login\?next=\/mira"/); assert.match(out, />Sign in to request</);
  const pending = render(<FollowControl target="model" targetName="GPT-5.4" state="none" pending onToggle={() => {}} />);
  assert.match(pending, /disabled=""/); assert.match(pending, /aria-busy="true"/);
  assert.match(render(<FollowControl target="model" targetName="GPT-5.4" state="none" error="Could not follow. Try again." onToggle={() => {}} />), /role="alert"[^>]*>Could not follow/);
});

test('identity sources stay free of network calls, absolute paths and em dashes', async () => {
  const { readdir, readFile } = await import('node:fs/promises');
  const dir = new URL('../src/ui/identity/', import.meta.url);
  for (const file of await readdir(dir)) {
    const text = await readFile(new URL(file, dir), 'utf8');
    assert.doesNotMatch(text, /fetch\(/, file);
    assert.doesNotMatch(text, /\/Users\//, file);
    assert.doesNotMatch(text, /—/, file);
    assert.doesNotMatch(text, /\bLive\b|On now/, file);
  }
});
