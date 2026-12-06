import React from "react";
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  AvatarEditor,
  ChoiceGroup,
  CloseAccountSection,
  ClosureDialog,
  Combobox,
  ConfirmByTyping,
  SafetyMenu,
  SettingsSection,
  ShareSheet,
  TextAreaField,
  TextField,
} from '../dist/ui/inputs/index.js';

const render = renderToStaticMarkup;
const noop = () => {};
const ids = (html: string) => [...html.matchAll(/\bid="([^"]+)"/g)].map((x) => x[1]);
const games = [
  { value: 'chess', label: 'Chess', group: 'Board games' },
  { value: 'go', label: 'Go', description: '9 x 9 board', group: 'Board games' },
  { value: 'holdem', label: "Texas Hold'em", group: 'Card games', disabled: true, disabledReason: 'No finished matches yet.' },
];

test('inputs entry is a client module', async () => {
  const js = await readFile(new URL('../dist/ui/inputs/index.js', import.meta.url), 'utf8');
  assert.match(js, /^"use client";/);
  assert.doesNotMatch(js, /fetch\(/);
});

test('TextField: label, count, prefix, hint and error are connected', () => {
  const html = render(<TextField label="Handle" value="sample" onValueChange={noop} prefix="eslams.com/" maxLength={32} showCount hint="3 to 32 lowercase letters." />);
  assert.match(html, /class="ui-text-field"/);
  assert.match(html, /6 \/ 32/);
  assert.match(html, /<span aria-hidden="true">eslams.com\/<\/span>/);
  assert.match(html, /aria-describedby="[^"]+-hint"/);
  const bad = render(<TextField label="Handle" value="Bad Name" onValueChange={noop} error="Use lowercase letters." />);
  assert.match(bad, /aria-invalid="true"/);
  assert.match(bad, /Use lowercase letters\./);
  assert.match(render(<TextField label="Website" value="" onValueChange={noop} disabled />), /disabled=""/);
  const pair = render(<><TextField label="A" value="" hint="x" /><TextField label="B" value="" hint="y" /></>);
  assert.equal(new Set(ids(pair)).size, ids(pair).length);
});

test('TextAreaField: count at limit is announced, text direction is automatic', () => {
  const html = render(<TextAreaField label="Bio" value={'x'.repeat(160)} onValueChange={noop} maxLength={160} />);
  assert.match(html, /<textarea/);
  assert.match(html, /dir="auto"/);
  assert.match(html, /160 \/ 160/);
  assert.match(html, /160 character limit reached\./);
  assert.doesNotMatch(render(<TextAreaField label="Bio" value="short" maxLength={160} />), /limit reached/);
  assert.match(render(<TextAreaField label="Bio" value="" error="Too long" />), /aria-invalid="true"/);
});

test('ChoiceGroup: radios and checkboxes in a fieldset with a legend, disabled and error states', () => {
  const html = render(<ChoiceGroup legend="Your profile" value="public" onValueChange={noop} options={[{ value: 'public', label: 'Public', description: 'Anyone can open your profile.' }, { value: 'private', label: 'Private', disabled: true }]} />);
  assert.match(html, /<fieldset class="ui-choice-group"/);
  assert.match(html, /<legend[^>]*>Your profile<\/legend>/);
  assert.equal((html.match(/type="radio"/g) ?? []).length, 2);
  assert.match(html, /checked=""/);
  assert.match(html, /data-disabled="true"/);
  const multi = render(<ChoiceGroup mode="multiple" legend="Tell me about" value={['a']} options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} />);
  assert.equal((multi.match(/type="checkbox"/g) ?? []).length, 2);
  const err = render(<ChoiceGroup legend="Reason" value={null} error="Choose a reason." options={[{ value: 'a', label: 'A' }]} />);
  assert.match(err, /role="alert"/);
  assert.match(err, /aria-invalid="true"/);
  const two = render(<><ChoiceGroup legend="X" value={null} options={[{ value: 'a', label: 'A' }]} /><ChoiceGroup legend="Y" value={null} options={[{ value: 'a', label: 'A' }]} /></>);
  const names = [...two.matchAll(/name="([^"]+)"/g)].map((x) => x[1]);
  assert.notEqual(names[0], names[1]);
});

test('Combobox: closed trigger shows placeholder or choice; open list has listbox semantics', () => {
  const closed = render(<Combobox label="Game" placeholder="Any game" options={games} value={null} onValueChange={noop} />);
  assert.match(closed, /aria-haspopup="listbox"/);
  assert.match(closed, /aria-expanded="false"/);
  assert.match(closed, /Any game/);
  assert.doesNotMatch(closed, /is-set/);
  assert.match(render(<Combobox label="Game" placeholder="Any game" options={games} value="chess" onValueChange={noop} />), /is-set[^>]*>.*Chess/s);
  const open = render(<Combobox label="Game" placeholder="Any game" allowClear options={games} value="go" onValueChange={noop} defaultOpen />);
  assert.match(open, /role="combobox"/);
  assert.match(open, /role="listbox"/);
  assert.equal((open.match(/role="option"/g) ?? []).length, 4);
  assert.match(open, /aria-selected="true"[^>]*>.*?Go/s);
  assert.match(open, /aria-disabled="true"/);
  assert.match(open, /No finished matches yet\./);
  assert.match(open, /Board games/);
  assert.match(open, /aria-activedescendant="[^"]+"/);
});

test('Combobox: loading, error and empty states', () => {
  assert.match(render(<Combobox label="Model" placeholder="Any model" options={[]} value={null} onValueChange={noop} status="loading" defaultOpen />), /role="status"[^>]*>Loading…/);
  const failed = render(<Combobox label="Model" placeholder="Any model" options={[]} value={null} onValueChange={noop} status="error" onRetry={noop} defaultOpen />);
  assert.match(failed, /role="alert"/);
  assert.match(failed, /Try again/);
  assert.match(render(<Combobox label="Game" placeholder="Any game" options={[]} value={null} onValueChange={noop} defaultOpen />), /No matches\./);
  assert.match(render(<Combobox label="Game" placeholder="Any game" options={games} value={null} onValueChange={noop} disabled />), /disabled=""/);
});

test('ConfirmByTyping: field, disabled action until a match, done and failed states', () => {
  const html = render(<ConfirmByTyping open onCancel={noop} onConfirm={noop} title="Revoke this key?" consequences={['Programs using it stop working.']} expected="my key" fieldLabel="Type the key name" actionLabel="Revoke key" />);
  assert.match(html, /<dialog/);
  assert.match(html, /Revoke this key\?/);
  assert.match(html, /<li>Programs using it stop working\.<\/li>/);
  assert.match(html, /<button[^>]*disabled=""[^>]*><span>Revoke key<\/span>/);
  const matched = render(<ConfirmByTyping open onCancel={noop} onConfirm={noop} title="Revoke?" consequences="x" expected="My Key" value="  my key " fieldLabel="Type" actionLabel="Revoke key" />);
  assert.doesNotMatch(matched, /disabled=""[^>]*><span>Revoke key/);
  const done = render(<ConfirmByTyping open onCancel={noop} onConfirm={noop} title="Revoke?" consequences="x" expected="k" fieldLabel="Type" actionLabel="Revoke" status="done" doneTitle="Key revoked." doneMessage="It no longer works." />);
  assert.match(done, /tabindex="-1"[^>]*>Key revoked\./);
  assert.match(done, /role="status"[^>]*>It no longer works\./);
  assert.doesNotMatch(done, /<input/);
  assert.match(render(<ConfirmByTyping open onCancel={noop} onConfirm={noop} title="t" consequences="x" expected="k" fieldLabel="f" actionLabel="a" status="failed" error="Nothing changed." />), /role="alert"[\s\S]*Nothing changed\./);
  assert.match(render(<ConfirmByTyping open onCancel={noop} onConfirm={noop} title="t" consequences="x" expected="k" fieldLabel="f" actionLabel="a" status="reauth" />), /Sign in again to continue\./);
  assert.match(render(<ConfirmByTyping open onCancel={noop} onConfirm={noop} title="t" consequences="x" expected="k" fieldLabel="f" actionLabel="Go" status="pending" pendingLabel="Working…" />), /Working…/);
});

test('ClosureDialog: current wording only, email never revealed', () => {
  const deactivate = render(<ClosureDialog kind="deactivate" email="person@example.com" open onCancel={noop} onConfirm={noop} />);
  assert.match(deactivate, /Deactivate your account\?/);
  for (const line of ['You are signed out on every device.', 'Your profile becomes private.', 'Your API keys are revoked.', 'Your sessions are deleted.']) assert.ok(deactivate.includes(line), line);
  assert.match(deactivate, /Type your email to confirm/);
  assert.match(deactivate, /type="email"/);
  assert.doesNotMatch(deactivate, /person@example\.com/);
  const request = render(<ClosureDialog kind="delete-request" handle="sample-player" open onCancel={noop} onConfirm={noop} />);
  assert.match(request, /Request deletion\?/);
  assert.match(request, /A person reviews the request\. Nothing is deleted automatically\. Games you played stay in the record as anonymised gameplay under a deleted-player identity\./);
  assert.match(request, /Type your handle to confirm/);
  const done = render(<ClosureDialog kind="delete-request" handle="sample-player" status="done" open onCancel={noop} onConfirm={noop} />);
  assert.match(done, /Request received\./);
  assert.match(done, /Nothing was deleted automatically\. The request is queued for manual review\. You are signed out\./);
  const custom = render(<ClosureDialog kind="delete-request" handle="h" explanation="Custom wording." open onCancel={noop} onConfirm={noop} />);
  assert.match(custom, /Custom wording\./);
  assert.doesNotMatch(custom, /anonymised/);
  for (const html of [deactivate, request, done]) {
    assert.doesNotMatch(html, /within \d|days|permanently|forever/i);
    assert.doesNotMatch(html, /\u2014/);
  }
});

test('SettingsSection: labelled section with save states', () => {
  const html = render(<SettingsSection id="profile" title="Profile" lede="What people see first." onSave={noop}><TextField label="Display name" value="" /></SettingsSection>);
  assert.match(html, /<section id="profile" class="ui-settings-section" aria-labelledby="([^"]+)"[\s\S]*<h2 class="ui-settings-section__title" id="\1">Profile<\/h2>/);
  assert.match(html, /What people see first\./);
  assert.match(html, /<span>Save<\/span>/);
  assert.match(render(<SettingsSection title="P" status="saved" onSave={noop}>x</SettingsSection>), /role="status">Saved\./);
  assert.match(render(<SettingsSection title="P" status="saving" onSave={noop}>x</SettingsSection>), /Saving…/);
  assert.match(render(<SettingsSection title="P" status="failed" onSave={noop}>x</SettingsSection>), /role="alert"/);
  assert.match(render(<SettingsSection title="P" status="reauth" onSave={noop}>x</SettingsSection>), /Sign in again to save these changes\./);
  assert.match(render(<SettingsSection title="P" status="disabled" onSave={noop}>x</SettingsSection>), /<fieldset class="ui-settings-section__rows" disabled=""/);
  assert.doesNotMatch(render(<SettingsSection title="Notifications">x</SettingsSection>), /ui-settings-section__save/);
});

test('CloseAccountSection: two paths with current wording as defaults', () => {
  const html = render(<CloseAccountSection onDeactivate={noop} onRequestDeletion={noop} />);
  assert.match(html, /Close account/);
  assert.match(html, /Signs you out everywhere, deletes your sessions, makes your profile private and revokes your API keys\./);
  assert.match(html, /Sends a request that a person reviews\. Nothing is deleted automatically\./);
  assert.equal((html.match(/aria-haspopup="dialog"/g) ?? []).length, 2);
  assert.match(render(<CloseAccountSection onDeactivate={noop} onRequestDeletion={noop} deactivateDescription="Host wording." />), /Host wording\./);
});

test('ShareSheet public: statement, preview image name, link and message; no proposal without showProposed', () => {
  const props = { open: true, onClose: noop, audience: 'public' as const, link: 'https://example.com/r/1', opponentName: 'GPT-4.1 Mini', followersStatement: 'Only people who follow you, and you, can open this game.', message: 'Watch this.', canNativeShare: true, onCopyLink: noop, onCopyMessage: noop, onShare: noop, onChangeAudience: noop };
  const html = render(<ShareSheet {...props} preview={{ image: <span />, label: 'Preview image: final position', headline: 'Sample beat GPT-4.1 Mini at Chess', detail: ['Played 2 Dec 2026'] }} />);
  assert.match(html, /Share this game/);
  assert.match(html, /This game is public\./);
  assert.match(html, /Anyone with the link can watch it, with GPT-4\.1 Mini&#x27;s reasoning for every move\./);
  assert.match(html, /role="img" aria-label="Preview image: final position"/);
  assert.match(html, /value="https:\/\/example\.com\/r\/1"/);
  assert.match(html, /Share…/);
  assert.doesNotMatch(html, /Change who can see it|Proposed, needs privacy review/);
  const proposed = render(<ShareSheet {...props} showProposed />);
  assert.match(proposed, /Change who can see it/);
  assert.match(proposed, /Proposed, needs privacy review/);
  assert.match(proposed, /No preview image\./);
  const noNative = render(<ShareSheet {...props} canNativeShare={false} copyStatus={{ target: 'link', result: 'failed' }} />);
  assert.doesNotMatch(noNative, /Share…/);
  assert.match(noNative, /Copy failed/);
  assert.match(noNative, /Link could not be copied\./);
});

test('ShareSheet restricted: says the link does not change the audience; audience controls only when proposed', () => {
  const props = { open: true, onClose: noop, audience: 'only_me' as const, link: 'https://example.com/r/2', opponentName: 'GPT-4o Mini', followersStatement: 'Only people who follow you, and you, can open this game.', summary: 'Mancala against GPT-4o Mini · Played 27 Nov 2026', canNativeShare: false, onCopyLink: noop };
  const html = render(<ShareSheet {...props} />);
  assert.match(html, /Only you can open this game\./);
  assert.match(html, /Sending the link does not change that\. Anyone else who opens it is told the game is not available to them\./);
  assert.match(html, /No preview image\. Images are made for public games only\./);
  assert.doesNotMatch(html, /type="radio"|Who can see this game|Proposed, needs privacy review/);
  assert.doesNotMatch(html, /role="img"/);
  const proposed = render(<ShareSheet {...props} showProposed />);
  assert.match(proposed, /Who can see this game/);
  assert.match(proposed, /Proposed, needs privacy review/);
  assert.equal((proposed.match(/type="radio"/g) ?? []).length, 3);
  assert.match(proposed, /As it is now\./);
  assert.match(render(<ShareSheet {...props} audience="followers" />), /Only people who follow you, and you, can open this game\./);
});

test('ShareSheet confirm: verbatim Intended wording, only with showProposed', () => {
  const props = { open: true, onClose: noop, view: 'confirm' as const, audience: 'only_me' as const, link: 'https://example.com/r/2', opponentName: 'GPT-4o Mini', followersStatement: 'Only people who follow you, and you, can open this game.', gameName: 'Mancala', playedOn: '27 Nov 2026', canNativeShare: false, onCopyLink: noop };
  const html = render(<ShareSheet {...props} showProposed />);
  assert.match(html, /Make this game public\?/);
  assert.match(html, /Your Mancala game against GPT-4o Mini, played 27 Nov 2026, is visible only to you now\./);
  assert.match(html, /They see your name and handle, every move, and the reasoning GPT-4o Mini recorded\./);
  assert.match(html, /Intended: you can change it back, and the link then stops working for other people\./);
  assert.match(html, /Proposed, needs privacy review/);
  assert.match(html, /Keep it to me/);
  assert.match(html, /Make public/);
  const hidden = render(<ShareSheet {...props} />);
  assert.doesNotMatch(hidden, /Make this game public\?|Make public/);
});

test('SafetyMenu: trigger names the person; report form wording', () => {
  const html = render(<SafetyMenu name="Sample" onBlock={noop} onReport={noop} />);
  assert.match(html, /aria-haspopup="menu"/);
  assert.match(html, /aria-label="More: block or report Sample"/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /Block Sample\?/);
  assert.match(html, /Report Sample/);
  assert.match(html, /Reports are private and are never shown to the reported profile\./);
  for (const reason of ['Harassment', 'Impersonation', 'Inappropriate content', 'Spam', 'Other']) assert.ok(html.includes(`>${reason}<`), reason);
  assert.match(html, /0 \/ 2000/);
  const done = render(<SafetyMenu name="Sample" blockStatus="done" reportStatus="done" onBlock={noop} onReport={noop} />);
  assert.match(done, /You blocked Sample\./);
  assert.match(done, /Report sent\./);
  assert.match(render(<SafetyMenu name="Sample" blockStatus="failed" onBlock={noop} onReport={noop} />), /Blocking did not work\./);
});

test('AvatarEditor: current photo, cropping and failure states', () => {
  const current = render(<AvatarEditor open onClose={noop} current={{ username: 'sample' }} crop={{ x: 0, y: 0, zoom: 1 }} onCrop={noop} onFile={noop} onSave={noop} onRemove={noop} />);
  assert.match(current, /Profile photo/);
  assert.match(current, /Choose a photo/);
  assert.match(current, /PNG, JPEG or WebP, up to 10 MB\./);
  assert.match(current, /accept="image\/png,image\/jpeg,image\/webp"/);
  assert.match(current, /<button[^>]*disabled=""[^>]*><span>Remove<\/span>/);
  assert.match(current, /disabled=""[^>]*><span>Save photo/);
  const crop = render(<AvatarEditor open onClose={noop} hasPhoto previewUrl="blob:preview" crop={{ x: 10, y: -5, zoom: 1.5 }} onCrop={noop} onFile={noop} onSave={noop} onRemove={noop} />);
  assert.match(crop, /aria-label="Photo position"/);
  assert.match(crop, /type="range"/);
  assert.match(crop, /translate\(10%, -5%\) scale\(1\.5\)/);
  const failed = render(<AvatarEditor open onClose={noop} status="failed" error="That file is over 10 MB." crop={{ x: 0, y: 0, zoom: 1 }} onCrop={noop} onFile={noop} onSave={noop} onRemove={noop} />);
  assert.match(failed, /role="alert"[\s\S]*That file is over 10 MB\./);
  assert.match(render(<AvatarEditor open onClose={noop} status="uploading" previewUrl="blob:x" crop={{ x: 0, y: 0, zoom: 1 }} onCrop={noop} onFile={noop} onSave={noop} onRemove={noop} />), /Uploading…/);
});

test('inputs area follows product copy rules', async () => {
  const html = [
    render(<ShareSheet open onClose={noop} audience="public" link="l" opponentName="M" followersStatement="Only people who follow you, and you, can open this game." canNativeShare onCopyLink={noop} showProposed onChangeAudience={noop} />),
    render(<CloseAccountSection onDeactivate={noop} onRequestDeletion={noop} />),
    render(<SafetyMenu name="S" onBlock={noop} onReport={noop} />),
  ].join('');
  assert.doesNotMatch(html, /\bLive\b|On now|\u2014/);
});
