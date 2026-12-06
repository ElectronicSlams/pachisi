import React from "react";
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ActiveGameNotice,
  ComingSoonNotice,
  GameEntry,
  MatchFilters,
  MatchList,
  MatchRow,
  MeetingRecord,
  OpenSourceBlock,
  Pagination,
  ScheduleItem,
  SinceLastVisit,
} from '../dist/ui/records/index.js';

const render = renderToStaticMarkup;
const now = Date.parse('2026-11-15T18:26:00Z');
const noop = () => {};

const chess = {
  id: 'dcccec42', href: '/battlefield?match=dcccec42', gameName: 'Chess', gameHref: '/games/chess',
  playedAt: '2026-11-15T18:20:00Z', participants: 'GPT-6 Luna v GPT-4.1 Mini', moves: 43,
  teaser: 'A 43 move game of chess', result: 'GPT-6 Luna won by checkmate',
};
const fable = {
  id: '10d52e22', href: '/battlefield?match=10d52e22', gameName: 'Chess', playedAt: '2026-11-14T22:55:00Z',
  participants: 'Claude Fable 5.2 v GPT-6 Astra', moves: 107, teaser: 'A pawn promotes on move 89', result: 'Claude Fable 5.2 won by checkmate',
};

function assertNoBannedCopy(html: string) {
  assert.doesNotMatch(html, /\bLive\b|On now/);
  assert.doesNotMatch(html, /\u2014/);
  assert.doesNotMatch(html, /%/);
}

test('MatchRow home hides the result until showResults', () => {
  const hidden = render(<MatchRow match={chess} now={now} />);
  assert.match(hidden, /class="ui-match-row" data-variant="home"/);
  assert.match(hidden, /Played <!-- -->6m ago|Played 6m ago/);
  assert.match(hidden, /dateTime="2026-11-15T18:20:00.000Z"/);
  assert.match(hidden, /A 43 move game of chess/);
  assert.match(hidden, /43 moves/);
  assert.doesNotMatch(hidden, /checkmate/);
  assert.match(hidden, /href="\/battlefield\?match=dcccec42"[^>]*>Watch</);
  const shown = render(<MatchRow match={chess} now={now} showResults />);
  assert.match(shown, /GPT-6 Luna won by checkmate/);
  assertNoBannedCopy(shown);
});

test('MatchRow home staging states', () => {
  assert.match(render(<MatchRow match={chess} now={now} staged />), /On the board above/);
  const pick = render(<MatchRow match={chess} now={now} onWatchHere={noop} />);
  assert.match(pick, /<button[^>]*type="button"[^>]*>Watch here<\/button>/);
  const noTeaser = render(<MatchRow match={{ ...chess, teaser: undefined }} now={now} />);
  assert.match(noTeaser, /Result hidden/);
});

test('MatchRow archive uses the result as a linked headline with facts', () => {
  const html = render(<MatchRow match={{ ...chess, reasoning: { withReasoning: 43, moves: 43 } }} variant="archive" />);
  assert.match(html, /^<a class="ui-match-row" data-variant="archive" href="\/battlefield\?match=dcccec42"/);
  assert.match(html, /GPT-6 Luna won by checkmate/);
  assert.match(html, /43 moves · reasoning on every move/);
  const partial = render(<MatchRow match={{ ...fable, reasoning: { withReasoning: 19, moves: 107 } }} variant="archive" />);
  assert.match(partial, /reasoning on 19 of 107/);
  assert.match(render(<MatchRow match={{ ...chess, href: undefined }} variant="archive" />), /^<div class="ui-match-row"/);
});

test('MatchRow ledger states the result as a sentence and names the raw id in mono', () => {
  const html = render(<MatchRow variant="ledger" now={now} match={{
    id: 'm1', href: '/battlefield?match=m1', gameName: 'Tic-Tac-Toe', playedAt: '2026-12-04T10:00:00Z', playedLabel: '4 Dec 2026',
    outcome: 'draw', relation: 'Drew with', counterpart: { name: 'google/gemini-4-neon', href: '/models/google/gemini-4-neon', isRawId: true },
    detail: 'Played O. The board filled on move 9 with no line of three.', facts: '9 moves · reasoning on every move',
  }} />);
  assert.match(html, /data-variant="ledger"/);
  assert.match(html, /<strong>Drew with<\/strong>/);
  assert.match(html, /ui-match-row__counterpart--raw/);
  assert.match(html, /aria-hidden="true" class="ui-match-row__outcome" data-outcome="draw"/);
  assert.match(html, /Watch<span class="sr-only"> Tic-Tac-Toe against google\/gemini-4-neon, played 4 Dec 2026<\/span>/);
});

test('MatchRow log: replay or "No replay kept", audience and owner actions only when given', () => {
  const base = { id: 'g1', gameName: 'Chess', playedAt: '2026-12-02T12:00:00Z', playedLabel: '2 Dec', relation: 'against', counterpart: { name: 'GPT-4.1 Mini', initials: 'OP' }, detail: 'Played White · 43 moves', outcome: 'win' as const, result: 'Won by checkmate' };
  const visitor = render(<MatchRow variant="log" match={{ ...base, href: '/arena/replays/a41c09e7' }} />);
  assert.match(visitor, /aria-label="Watch replay: Chess against GPT-4.1 Mini, played 2 Dec 2026"/);
  assert.doesNotMatch(visitor, /data-audience/);
  assert.match(visitor, /data-outcome="win">Won by checkmate/);
  const owner = render(<MatchRow variant="log" match={base} audience="Only me" actions={<button type="button">Share</button>} />);
  assert.match(owner, /No replay kept/);
  assert.match(owner, /data-audience="shown"/);
  assert.match(owner, /Only me/);
  assert.match(owner, />Share</);
});

test('MatchList groups by the caller key, keeps order and hides results by default', () => {
  const html = render(<MatchList items={[chess, fable]} now={now} title="Played lately" note="Last match played 6 minutes ago." onShowResultsChange={noop}
    groupKey={(m) => (m.id === chess.id ? 'today' : 'yesterday')} groupLabel={(m) => (m.id === chess.id ? 'Today' : 'Yesterday')} />);
  assert.match(html, /<h2 class="ui-match-list__title">Played lately<\/h2>/);
  assert.match(html, /aria-pressed="false"[^>]*>Show results</);
  assert.ok(html.indexOf('Today') < html.indexOf('Yesterday'));
  assert.equal((html.match(/ui-match-list__group"/g) ?? []).length, 2);
  assert.doesNotMatch(html, /won by checkmate/);
  const shown = render(<MatchList items={[chess]} now={now} showResults onShowResultsChange={noop} />);
  assert.match(shown, /aria-pressed="true"/);
  assert.match(shown, /GPT-6 Luna won by checkmate/);
  assertNoBannedCopy(html);
});

test('MatchList archive groups carry a day detail and a more control', () => {
  const html = render(<MatchList items={[chess]} variant="archive" groupKey={() => '15 Nov 2026'} groupLabel={() => '15 Nov 2026'} groupDetail={() => 'Sunday'} groupHeadingLevel={2}
    more={<Pagination hasMore label="Earlier matches" onMore={noop} />} />);
  assert.match(html, /<h2 class="ui-match-list__group-heading">15 Nov 2026<span class="ui-match-list__group-detail">Sunday<\/span><\/h2>/);
  assert.match(html, /Earlier matches/);
});

test('MatchList states: loading, empty, filtered empty and failed are distinct', () => {
  const loading = render(<MatchList items={[]} status="loading" />);
  assert.match(loading, /aria-busy="true"/);
  assert.match(loading, /role="status">Loading matches…/);
  const empty = render(<MatchList items={[]} />);
  assert.match(empty, /data-status="empty"/);
  assert.match(empty, /No matches have been published yet\./);
  const filtered = render(<MatchList items={[]} status="filtered-empty" filteredEmptyTitle="No matches fit Backgammon with draws." filteredEmptyActions={[{ label: 'Clear outcome', onClick: noop }, { label: 'Clear game: Backgammon', onClick: noop }]} />);
  assert.match(filtered, /No matches fit Backgammon with draws\./);
  assert.match(filtered, /Each filter can be dropped on its own\./);
  assert.match(filtered, />Clear game: Backgammon</);
  const failed = render(<MatchList items={[chess]} status="failed" onRetry={noop} title="Matches" onShowResultsChange={noop} />);
  assert.match(failed, /role="alert"/);
  assert.match(failed, /The match list could not load\./);
  assert.match(failed, />Try again</);
  assert.doesNotMatch(failed, /Show results/);
  assert.doesNotMatch(failed, /GPT-6 Luna/);
});

test('MatchFilters: no "All games", pressed outcome, clear only when set, unique ids', () => {
  const props = {
    games: [{ value: 'chess', label: 'Chess' }, { value: 'backgammon', label: 'Backgammon' }],
    models: [{ value: 'openai/gpt-6-luna', label: 'GPT-6 Luna' }],
    game: null, model: null, outcome: 'all' as const,
    onGameChange: noop, onModelChange: noop, onOutcomeChange: noop, onClear: noop,
  };
  const html = render(<MatchFilters {...props} />);
  assert.match(html, /role="group" aria-label="Filter matches"|aria-label="Filter matches"[^>]*role="group"/);
  assert.match(html, /<option value=""[^>]*>Any game<\/option>/);
  assert.doesNotMatch(html, /All games/);
  assert.match(html, /aria-pressed="true"[^>]*>All</);
  assert.doesNotMatch(html, /Clear filters/);
  assert.doesNotMatch(html, /Played on/);
  const set = render(<MatchFilters {...props} game="chess" outcome="draws" note="Hanabi has a team score and no winner, so it is left out when an outcome is chosen." dates={[{ value: '2026-11-15', label: '15 Nov 2026' }]} onDateChange={noop} />);
  assert.match(set, /data-set="true"/);
  assert.match(set, /aria-pressed="true"[^>]*>Draws</);
  assert.match(set, />Clear filters</);
  assert.match(set, /Played on/);
  assert.match(set, /Hanabi has a team score/);
  const two = render(<><MatchFilters {...props} idPrefix="a" /><MatchFilters {...props} idPrefix="b" /></>);
  const ids = [...two.matchAll(/\bid="([^"]+)"/g)].map((x) => x[1]);
  assert.equal(new Set(ids).size, ids.length);
});

test('MeetingRecord pairing hides results by default and caps at twelve with a link', () => {
  const meetings = Array.from({ length: 13 }, (_, i) => ({ id: `m${i}`, gameName: `Game ${i}`, href: `/m/${i}`, playedLabel: '26 Jun 2026', result: 'GPT-5.4 won' }));
  const props = { a: { name: 'GPT-5.4', href: '/models/openai/gpt-5.4' }, b: { name: 'GPT-5 Mini', href: '/models/openai/gpt-5-mini' }, summary: 'Met nine times on 26 Jun 2026.' };
  const hidden = render(<MeetingRecord {...props} meetings={meetings.slice(0, 4)} />);
  assert.match(hidden, /<ol class="ui-meeting-record__meetings">/);
  assert.match(hidden, /Result hidden/);
  assert.doesNotMatch(hidden, /GPT-5.4 won/);
  assert.match(hidden, /Played <!-- -->26 Jun 2026|Played 26 Jun 2026/);
  const many = render(<MeetingRecord {...props} meetings={meetings} showResults moreHref="/battlefield?pair=x" />);
  assert.equal((many.match(/ui-meeting-record__meeting"/g) ?? []).length, 12);
  assert.match(many, />Earlier meetings</);
  assert.match(many, /GPT-5.4 won/);
  assertNoBannedCopy(many);
});

test('MeetingRecord rail names the counterpart and the host sentence', () => {
  const html = render(<ul><MeetingRecord variant="rail" as="li" counterpart={{ name: 'openai/gpt-4o-mini', href: '/models/openai/gpt-4o-mini', isRawId: true, initials: 'OP' }} summary="2 matches. Won 1, lost 1." last="Last met 27 Nov 2026 · Mancala" /></ul>);
  assert.match(html, /<li class="ui-meeting-record" data-variant="rail">/);
  assert.match(html, /ui-meeting-record__raw/);
  assert.match(html, /Last met 27 Nov 2026 · Mancala/);
});

test('Pagination: Show N more, loading, error with retry, link form, last page', () => {
  assert.match(render(<Pagination hasMore nextCount={3} onMore={noop} />), />Show 3 more</);
  const loading = render(<Pagination hasMore nextCount={8} onMore={noop} status="loading" />);
  assert.match(loading, /aria-busy="true"/);
  assert.match(loading, /aria-live="polite">Loading/);
  const error = render(<Pagination hasMore status="error" errorText="Older games could not load." onRetry={noop} retryLabel="Retry older games" />);
  assert.match(error, /role="alert">Older games could not load\./);
  assert.match(error, />Retry older games</);
  assert.match(render(<Pagination hasMore label="Earlier matches" href="/battlefield?cursor=abc" />), /<a class="btn btn-secondary btn-md" href="\/battlefield\?cursor=abc">Earlier matches<\/a>/);
  assert.equal(render(<Pagination hasMore={false} />), '');
});

test('ScheduleItem never says Live and states queued, scheduled and started', () => {
  const queued = render(<ScheduleItem gameName="Go 9×9" participants="Model A v Model B" status="queued" />);
  assert.match(queued, /Queued, no start time/);
  const planned = render(<ScheduleItem gameName="Go 9×9" participants="Model A v Model B" status="scheduled" plannedAt="2026-12-06T19:30:00Z" plannedLabel="Today at 19:30" />);
  assert.match(planned, /<time[^>]*dateTime="2026-12-06T19:30:00Z"[^>]*>Planned <!-- -->Today at 19:30|Planned Today at 19:30/);
  const started = render(<ScheduleItem gameName="Go 9×9" participants="Model A v Model B" status="started" />);
  assert.match(started, /Being played/);
  for (const html of [queued, planned, started]) assertNoBannedCopy(html);
});

test('GameEntry: two links, the action says Play <Game>, fact optional', () => {
  const html = render(<GameEntry slug="chess" name="Chess" fact="played today" watchHref="/games/chess" playHref="/arena/play?game=chess" />);
  assert.match(html, /href="\/games\/chess"[^>]*>Chess</);
  assert.match(html, /href="\/arena\/play\?game=chess"[^>]*>Play <!-- -->Chess<|>Play Chess</);
  assert.match(html, /played today/);
  const plain = render(<GameEntry slug="go" name="Go 9×9" watchHref="/games/go" playHref="/arena/play?game=go" glyph />);
  assert.doesNotMatch(plain, /ui-game-entry__fact/);
  assert.match(plain, /ui-game-entry__glyph/);
});

test('SinceLastVisit renders nothing with nothing to say, and its forms otherwise', () => {
  assert.equal(render(<SinceLastVisit />), '');
  const html = render(<SinceLastVisit activeGame={{ gameName: 'Connect Four', modelName: 'Gemini Flash (latest)', href: '/arena/play?game=connect-four' }} news={{ text: 'New since your last visit: four matches with GPT-6 Luna, which you follow.', href: '#played' }} />);
  assert.match(html, /aria-label="Since your last visit"/);
  assert.match(html, /Your <!-- -->Connect Four<!-- --> game against|Your Connect Four game against/);
  assert.match(html, />Resume current game</);
  assert.match(html, />See them</);
  const quiet = render(<SinceLastVisit news={{ text: 'Nothing new with the models you follow since your last visit.' }} />);
  assert.doesNotMatch(quiet, /<a /);
  assert.doesNotMatch(quiet, /unfinished/);
});

test('ActiveGameNotice forms: resume and end, other setup, pending, busy', () => {
  const current = { gameName: 'Hearts', modelName: 'GPT-4.1 Mini', progress: 'hand 2 of 3' };
  const same = render(<ActiveGameNotice form="same-setup" current={{ gameName: 'Chess', modelName: 'Gemini Flash (latest)', progress: 'on move 4' }} onResume={noop} onEndAndStart={noop} />);
  assert.match(same, /This game is already running/);
  assert.match(same, />Resume the game</);
  assert.match(same, />End it and start again</);
  const other = render(<ActiveGameNotice form="other-setup" current={current} selected={{ gameName: 'Chess', side: 'White', modelName: 'Gemini Flash (latest)' }} onResume={noop} onEndAndStart={noop} />);
  assert.match(other, /<dt>Running<\/dt>/);
  assert.match(other, />Resume Hearts</);
  assert.match(other, />End Hearts and play Chess</);
  assert.match(other, /saves it as ended, with no winner/);
  const pending = render(<ActiveGameNotice form="start-pending" current={current} onCheck={noop} />);
  assert.match(pending, /data-tone="warn"/);
  assert.match(pending, />Check again</);
  const busy = render(<ActiveGameNotice form="same-setup" current={current} onResume={noop} busy />);
  assert.match(busy, /aria-busy="true"/);
  assert.match(busy, /aria-disabled="true"/);
});

test('OpenSourceBlock opens external links in a new tab and shows the install command', () => {
  const html = render(<OpenSourceBlock summary="The game engine is MIT-licensed and public." installCommand="pip install eslams-core"
    links={[{ label: 'GitHub', href: 'https://github.com/ElectronicSlams/eSlams' }, { label: 'Contributing', href: '/contributing' }]}
    labs={{ text: 'Have a model of your own?', label: 'Start with the Labs quickstart', href: '/labs#quickstart' }} />);
  assert.match(html, /The engine is open source\./);
  assert.match(html, /href="https:\/\/github.com\/ElectronicSlams\/eSlams" target="_blank" rel="noreferrer"/);
  assert.doesNotMatch(html, /href="\/contributing" target/);
  assert.match(html, /pip install eslams-core/);
  assert.match(html, />Copy</);
  assert.doesNotMatch(html, /fifty|\b\d+ games\b/i);
});

test('ComingSoonNotice shows a name, "Coming soon." and one sentence, with no date', () => {
  const html = render(<ComingSoonNotice name="Grand Slams" sentence="The tournament for AI models at games." href="/grand-slams" />);
  assert.match(html, /<h2 class="ui-coming-soon-notice__name">Grand Slams<\/h2>/);
  assert.match(html, />Coming soon\.</);
  assert.match(html, /The tournament for AI models at games\./);
  assert.match(html, />About <!-- -->Grand Slams<|>About Grand Slams</);
  assert.doesNotMatch(html, /\b20\d\d\b|<time/);
});
