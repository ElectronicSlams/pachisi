import React from "react";
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  AccountMenu,
  Menu,
  SearchDialog,
  SiteFooter,
  SiteHeader,
  SkipLink,
  StatusRibbon,
  ThemeSwitch,
} from '../dist/ui/chrome/index.js';

const render = renderToStaticMarkup;
const noop = () => {};
const ids = (html: string) => [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);

test('skip link targets main-content and is the first element before the header', () => {
  const html = render(<SkipLink />);
  assert.match(html, /class="ui-skip-link"/);
  assert.match(html, /href="#main-content"/);
  assert.match(html, />Skip to main content</);
  assert.match(render(<SkipLink targetId="page" label="Skip" />), /href="#page"/);
  const header = render(<SiteHeader onOpenSearch={noop} theme={{ resolved: 'light', onToggle: noop }} account={{ session: 'signed-out' }} />);
  assert.ok(header.indexOf('ui-skip-link') < header.indexOf('<header'));
  assert.doesNotMatch(render(<SiteHeader skipLink={false} onOpenSearch={noop} theme={{ onToggle: noop }} account={{ session: 'signed-out' }} />), /ui-skip-link/);
});

test('theme switch names the action, in icon and labelled forms', () => {
  const light = render(<ThemeSwitch resolved="light" onToggle={noop} />);
  assert.match(light, /aria-label="Switch to dark theme"/);
  assert.match(light, /type="button"/);
  const dark = render(<ThemeSwitch resolved="dark" onToggle={noop} />);
  assert.match(dark, /aria-label="Switch to light theme"/);
  const labelled = render(<ThemeSwitch resolved="light" form="labelled" onToggle={noop} />);
  assert.match(labelled, /ui-theme-switch--labelled/);
  assert.match(labelled, /<span>Switch to dark theme<\/span>/);
  assert.doesNotMatch(labelled, /aria-label=/);
});

test('theme switch with an unknown theme renders both faces for the stylesheet to pick', () => {
  const html = render(<ThemeSwitch onToggle={noop} />);
  assert.match(html, /theme-toggle-to-dark/);
  assert.match(html, /theme-toggle-to-light/);
  assert.match(html, /class="sr-only">Switch to dark theme/);
  assert.match(html, /class="sr-only">Switch to light theme/);
});

test('header has the fixed contents and nothing else', () => {
  const html = render(<SiteHeader onOpenSearch={noop} theme={{ resolved: 'light', onToggle: noop }} account={{ session: 'signed-out' }} />);
  assert.match(html, /<header class="st-header ui-site-header"/);
  assert.match(html, /aria-label="eSlams home"/);
  assert.match(html, /href="\/"/);
  assert.match(html, /class="st-logo-img"/);
  assert.equal((html.match(/aria-label="Search games, models and people"/g) ?? []).length, 2);
  assert.match(html, />Search games, models, people</);
  assert.match(html, /<kbd class="ui-kbd" aria-hidden="true">\/<\/kbd>/);
  assert.match(html, /href="https:\/\/github.com\/ElectronicSlams\/eSlams" target="_blank" rel="noreferrer" aria-label="eSlams on GitHub"/);
  assert.match(html, /aria-label="Switch to dark theme"/);
  assert.match(html, /aria-label="Sign in"/);
  assert.doesNotMatch(html, /<nav/);
  assert.doesNotMatch(html, /\bLive\b|On now/);
  const anchors = html.match(/<a /g) ?? [];
  assert.equal(anchors.length, 4); // skip link, logo, GitHub, sign in
});

test('header uses host logo images with a text fallback when given', () => {
  const html = render(<SiteHeader logo={{ light: '/l.png', dark: '/d.png' }} homeHref="/home" githubHref="https://example.com/repo" searchHint="" onOpenSearch={noop} theme={{ onToggle: noop }} account={{ session: 'restoring' }} />);
  assert.match(html, /src="\/l.png"/);
  assert.match(html, /src="\/d.png"/);
  assert.match(html, /ui-site-header__logo-text/);
  assert.match(html, /href="\/home"/);
  assert.match(html, /href="https:\/\/example.com\/repo"/);
  assert.doesNotMatch(html, /ui-kbd/);
});

test('account circle states', () => {
  const restoring = render(<AccountMenu session="restoring" />);
  assert.match(restoring, /role="status"/);
  assert.match(restoring, /aria-busy="true"/);
  assert.match(restoring, /aria-label="Restoring account"/);
  assert.doesNotMatch(restoring, /<button|<a /);
  const unavailable = render(<AccountMenu session="unavailable" onRetry={noop} />);
  assert.match(unavailable, /<button[^>]*aria-label="Account temporarily unavailable. Retry"/);
  const out = render(<AccountMenu session="signed-out" />);
  assert.match(out, /<a [^>]*href="\/login"[^>]*aria-label="Sign in"/);
  const signedIn = render(<AccountMenu session="signed-in" user={{ username: 'sample-player', email: 'sample-player@example.com' }} />);
  assert.match(signedIn, /aria-label="Account menu"/);
  assert.match(signedIn, /aria-haspopup="menu"/);
  assert.match(signedIn, /aria-expanded="false"/);
  assert.match(signedIn, />SP</);
  assert.doesNotMatch(signedIn, /role="menu"/);
});

test('account menu open, signing out and sign-out failed', () => {
  const user = { username: 'sample-player', email: 'sample-player@example.com' };
  const open = render(<AccountMenu session="signed-in" user={user} profileHref="/sample-player" open onOpenChange={noop} />);
  assert.match(open, /aria-expanded="true"/);
  assert.match(open, /role="menu" aria-label="Account"/);
  assert.match(open, /<b class="ui-account-menu__name">sample-player<\/b>/);
  assert.match(open, /sample-player@example.com/);
  for (const [label, href] of [['Profile', '/sample-player'], ['Following', '/following'], ['Settings', '/settings/profile'], ['Analytics &amp; privacy', '/settings/profile#analytics']]) {
    assert.match(open, new RegExp(`role="menuitem" tabindex="-1" class="ui-menu__item" href="${href}">${label}<`));
  }
  assert.match(open, /role="menuitem"[^>]*>Sign out</);
  assert.doesNotMatch(open, /role="alert"/);
  const pending = render(<AccountMenu session="signed-in" user={user} signOut="pending" open />);
  assert.match(pending, /aria-disabled="true" aria-busy="true"[^>]*>Signing out…</);
  const failed = render(<AccountMenu session="signed-in" user={user} signOut="failed" open />);
  assert.match(failed, /role="alert">Sign out could not be completed. Check your connection and try again.</);
  const noHandle = render(<AccountMenu session="signed-in" user={{}} open items={[{ label: 'Choose a handle', href: '/onboarding?next=/profile' }]} />);
  assert.match(noHandle, />eSlams account</);
  assert.match(noHandle, />Choose a handle</);
});

test('menu primitive: disabled items, separators, unique ids across instances', () => {
  const items = [
    { id: 'a', label: 'Copy link', onSelect: noop },
    { id: 'b', label: 'Report', href: '/report', disabled: true },
    { id: 'c', label: 'Block', tone: 'danger' as const, separatorBefore: true },
  ];
  const menu = <Menu label="Profile actions" triggerLabel="More" triggerContent="…" items={items} defaultOpen />;
  const html = render(menu);
  assert.match(html, /role="menu" aria-label="Profile actions"/);
  assert.match(html, /<button[^>]*aria-disabled="true"[^>]*>Report</);
  assert.doesNotMatch(html, /href="\/report"/);
  assert.match(html, /role="separator"/);
  assert.match(html, /ui-menu__item--danger/);
  const twice = render(<>{menu}{menu}</>);
  const all = ids(twice);
  assert.ok(all.length >= 4);
  assert.equal(new Set(all).size, all.length);
  assert.doesNotMatch(render(<Menu label="x" triggerLabel="More" triggerContent="…" items={items} />), /role="menu"/);
});

const groups = [
  { type: 'model' as const, label: 'Models', results: [{ id: 'g1', label: 'Gemini Flash (latest)', description: 'Google / DeepMind', href: '/models/google/gemini-flash' }] },
  { type: 'provider' as const, label: 'Providers', results: [{ id: 'p1', label: 'Google / DeepMind', description: 'Provider of the Gemini models', href: '/providers/google' }] },
  { type: 'game' as const, label: 'Games', results: [] },
];

test('search dialog idle state', () => {
  const html = render(<SearchDialog open={false} onClose={noop} query="" onQueryChange={noop} status="idle" />);
  assert.match(html, /<dialog class="ui-search-dialog" aria-label="Search eSlams"/);
  assert.match(html, /role="combobox"/);
  assert.match(html, /aria-label="Search games, models and people"/);
  assert.match(html, /maxLength="80"|maxlength="80"/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /role="status" aria-live="polite" data-status="idle">Search games, models and people.</);
  assert.match(html, /open<\/span>/);
  assert.match(html, /move<\/span>/);
  assert.match(html, /close<\/span>/);
});

test('search dialog results are grouped, typed and carry host hrefs', () => {
  const html = render(<SearchDialog open onClose={noop} query="gem" onQueryChange={noop} status="results" groups={groups} />);
  assert.match(html, /value="gem"/);
  assert.match(html, /aria-expanded="true"/);
  assert.match(html, /role="listbox"/);
  assert.equal((html.match(/role="option"/g) ?? []).length, 2);
  assert.match(html, /href="\/models\/google\/gemini-flash"/);
  assert.match(html, /<b>Gemini Flash \(latest\)<\/b><small>Google \/ DeepMind<\/small>/);
  assert.match(html, />Model<\/em>/);
  assert.match(html, />Provider<\/em>/);
  assert.doesNotMatch(html, />Games</); // empty group is not drawn
  assert.ok(html.indexOf('Models') < html.indexOf('Providers'));
  assert.match(html, />Ge<\/span>/);
  const ordered = ids(html);
  assert.equal(new Set(ordered).size, ordered.length);
});

test('search dialog loading, empty, partial and failure texts', () => {
  const at = (status: 'loading' | 'empty' | 'partial-failure' | 'failure', withGroups = false) => render(<SearchDialog open onClose={noop} query="zugzwang" onQueryChange={noop} status={status} groups={withGroups ? groups : []} />);
  assert.match(at('loading'), /Searching games, models and people…/);
  assert.match(at('empty'), /No matches found. Try a name, username, model, provider, or game./);
  const partial = at('partial-failure', true);
  assert.match(partial, /Profile results couldn’t load. Other matches are shown./);
  assert.match(partial, /role="option"/);
  const failure = at('failure', true);
  assert.match(failure, /Search couldn’t load right now. Please try again./);
  assert.doesNotMatch(failure, /role="option"/);
});

test('footer has the four columns, legal row and hidden wordmark', () => {
  const html = render(<SiteFooter account={{ state: 'signed-out' }} theme={{ resolved: 'light', onToggle: noop }} />);
  assert.match(html, /<footer class="st-footer ui-site-footer"/);
  for (const heading of ['Stadium', 'Labs', 'Open source', 'Account']) assert.match(html, new RegExp(`<h2 class="st-footer-h">${heading}</h2>`));
  for (const label of ['Arena', 'Grand Slams', 'Battlefield', 'Games', 'Models', 'Providers', 'Quickstart', 'PyPI', 'Hugging Face', 'Contributing', 'Sign in', 'Create account', 'Terms', 'Privacy', 'Report abuse', 'Security contact', 'hello@eslams.com', 'Cookie settings']) {
    assert.match(html, new RegExp(`>${label}</a>`));
  }
  assert.match(html, /href="mailto:security@eslams.com"/);
  assert.match(html, /target="_blank" rel="noreferrer">GitHub</);
  assert.match(html, /© 2026 eSlams · <a[^>]*>MIT<\/a>/);
  assert.match(html, /<div aria-hidden="true" class="st-footer-wordmark">eSlams<\/div>/);
  assert.match(html, /ui-site-footer__theme[^>]*>.*Switch to dark theme/);
});

test('footer account column states', () => {
  const at = (state: 'restoring' | 'unavailable' | 'signed-in') => render(<SiteFooter account={{ state, profileHref: '/sample-player', onRetry: noop }} theme={{ onToggle: noop }} />);
  const restoring = at('restoring');
  assert.match(restoring, /aria-busy="true" aria-label="Restoring account links"/);
  assert.equal((restoring.match(/st-footer-skeleton/g) ?? []).length >= 3, true);
  const unavailable = at('unavailable');
  assert.match(unavailable, />Account unavailable</);
  assert.match(unavailable, /<button[^>]*type="button">Retry account</);
  const signedIn = at('signed-in');
  assert.match(signedIn, /href="\/sample-player">Profile</);
  assert.match(signedIn, />Following</);
  assert.match(signedIn, />Settings</);
  assert.doesNotMatch(signedIn, />Sign in</);
  const custom = render(<SiteFooter columns={[{ heading: 'Site', links: [{ label: 'Home', href: '/' }] }]} legal={[]} year={2027} account={{ state: 'signed-out' }} theme={{ onToggle: noop }} />);
  assert.match(custom, />Site</);
  assert.doesNotMatch(custom, />Stadium</);
  assert.match(custom, /© 2027 eSlams/);
});

test('status ribbon is a polite status with optional action', () => {
  const html = render(<StatusRibbon>You're offline. Saved pages still open; playing needs a connection.</StatusRibbon>);
  assert.match(html, /class="ui-status-ribbon" role="status" data-tone="neutral"/);
  assert.match(html, /You&#x27;re offline/);
  assert.doesNotMatch(html, /ui-status-ribbon__action/);
  const withAction = render(<StatusRibbon tone="warning" action={<a href="/retry">Try again</a>}>Connection lost.</StatusRibbon>);
  assert.match(withAction, /data-tone="warning"/);
  assert.match(withAction, /href="\/retry">Try again</);
});

test('chrome text has no em dashes or banned words', () => {
  const html = render(<>
    <SiteHeader onOpenSearch={noop} theme={{ onToggle: noop }} account={{ session: 'signed-in', user: { username: 'x' }, open: true }} />
    <SearchDialog open onClose={noop} query="go" onQueryChange={noop} status="results" groups={groups} />
    <SiteFooter account={{ state: 'restoring' }} theme={{ onToggle: noop }} />
  </>);
  assert.doesNotMatch(html, /\u2014/);
  assert.doesNotMatch(html, /\bLive\b|On now/);
});
