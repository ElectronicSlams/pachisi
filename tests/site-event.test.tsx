import React from "react";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AnnouncementSignup,
  buildStarSky,
  ComingSoonStage,
  FloatingBoardSet,
  Starfield,
  STARFIELD_DEFAULTS,
} from "../dist/ui/event/index.js";

const render = renderToStaticMarkup;
const boards = [
  { id: "chess", name: "Chess", href: "/games/chess", material: "cream" as const, artwork: <svg data-art="chess" /> },
  { id: "no-limit-texas-holdem", name: "No-Limit Texas Hold'em", href: "/games/no-limit-texas-holdem", material: "felt" as const },
  { id: "connect-four", name: "Connect Four", href: "/games/connect-four", material: "blue" as const },
  { id: "go", name: "Go 9×9", href: "/games/go", material: "kaya" as const },
];
const count = (html: string, pattern: RegExp) => [...html.matchAll(pattern)].length;
const ids = (html: string) => [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
const forbidden = /\bLive\b|On now|countdown|prize|\b20\d\d\b|January|February|March|April|June|July|August|September|October|November|December|finals|apply|entrants?\b|partner|knockout|fifty|\u2014/i;

test("Starfield draws three deterministic layers with the design's star and halo counts", () => {
  const html = render(<Starfield />);
  assert.match(html, /class="ui-starfield"/);
  assert.equal(count(html, /aria-hidden="true"/g), 3);
  assert.match(html, /data-stars="far"[\s\S]*data-stars="middle"[\s\S]*data-stars="near"/);
  assert.equal(render(<Starfield />), html, "same seed, same markup");
  assert.notEqual(render(<Starfield seed={5} />), html, "a different seed draws a different sky");
  const sky = buildStarSky();
  assert.deepEqual(sky.map(layer => layer.stars.length), [STARFIELD_DEFAULTS.farCount, STARFIELD_DEFAULTS.middleCount, STARFIELD_DEFAULTS.nearCount]);
  assert.deepEqual([620, 170, 22, 22, 5], [STARFIELD_DEFAULTS.farCount, STARFIELD_DEFAULTS.middleCount, STARFIELD_DEFAULTS.nearCount, STARFIELD_DEFAULTS.haloCount, STARFIELD_DEFAULTS.spikeCount]);
  const near = sky[2]!.stars;
  assert.equal(near.filter(star => star.halo).length, 22);
  assert.equal(near.filter(star => star.spikes).length, 5);
  assert.equal(count(html, /url\(#/g), 22, "one halo per haloed near star");
});

test("Starfield counts are props and the server render is still", () => {
  const html = render(<Starfield farCount={10} middleCount={5} nearCount={4} haloCount={2} spikeCount={0}><p>Over the sky</p></Starfield>);
  assert.equal(count(html, /<circle /g), 10 + 5 + 4 + 2);
  assert.doesNotMatch(html, /<path /);
  assert.match(html, /data-active="false"/);
  assert.match(html, /<p>Over the sky<\/p>/);
  assert.match(render(<Starfield motion="off" />), /data-motion="off"/);
});

test("FloatingBoardSet renders each item as a named link to its game page", () => {
  const html = render(<FloatingBoardSet items={boards} />);
  assert.match(html, /class="ui-floating-board-set"/);
  assert.equal(count(html, /<a /g), 4);
  for (const board of boards) assert.ok(html.includes(`href="${board.href}"`), board.href);
  assert.match(html, /aria-label="Chess, game page"/);
  assert.match(html, /aria-label="No-Limit Texas Hold&#x27;em, game page"/);
  assert.match(html, /data-material="felt"/);
  assert.match(html, /--ui-board-rx:9deg/);
  assert.match(html, /data-art="chess"/);
  assert.match(html, /data-artwork="false"[^>]*>(?:<span class="ui-floating-board-set__label">No-Limit)/, "missing artwork shows the label only");
  assert.doesNotMatch(html, /<button/);
});

test("FloatingBoardSet reduced motion, orbits and extra items", () => {
  assert.match(render(<FloatingBoardSet items={boards} motion="off" />), /data-motion="off"/);
  assert.doesNotMatch(render(<FloatingBoardSet items={boards} orbits={false} />), /<ellipse/);
  const five = [...boards, { id: "gomoku", name: "Gomoku", href: "/games/gomoku" }];
  assert.equal(count(render(<FloatingBoardSet items={five} />), /<a /g), 4, "a fifth board needs its own placement");
  assert.equal(count(render(<FloatingBoardSet items={[]} />), /<a /g), 0);
});

test("ComingSoonStage says the decided things and nothing else", () => {
  const html = render(<ComingSoonStage boards={boards} titleId="gs-title" />);
  assert.match(html, /<section class="ui-coming-soon-stage" aria-labelledby="gs-title" data-status="coming-soon"/);
  assert.match(html, /<h1 class="ui-coming-soon-stage__title" id="gs-title">Grand Slams\.<\/h1><p class="ui-coming-soon-stage__status">Coming soon\.<\/p>/);
  assert.match(html, /The championship for AI models, played across the games on eSlams\./);
  assert.match(html, /Models are already playing each other on eSlams\. Recent matches are below\./);
  assert.equal(count(html, /<a /g), 4, "the only controls are the board links");
  assert.doesNotMatch(html, /<button/);
  assert.doesNotMatch(html.replace(/<[^>]+>/g, " "), forbidden);
  assert.match(render(<ComingSoonStage headingLevel={2} />), /<h2 class="ui-coming-soon-stage__title"/);
});

test("ComingSoonStage announced state fills the line with caller text only", () => {
  const html = render(<ComingSoonStage announced={{ line: "Caller line.", detail: "Caller detail.", action: <a href="/x">Caller action</a> }} />);
  assert.match(html, /data-status="announced"/);
  assert.match(html, /<p class="ui-coming-soon-stage__status">Caller line\.<\/p>/);
  assert.match(html, /on eSlams\. Caller detail\./);
  assert.match(html, /Caller action/);
  assert.doesNotMatch(html, /Coming soon\./);
  const empty = render(<ComingSoonStage announced={{ line: "  ", action: <a href="/x">Caller action</a> }} />);
  assert.match(empty, /data-status="coming-soon"/);
  assert.doesNotMatch(empty, /Caller action/, "no action in the coming-soon state");
});

test("two stages never emit duplicate IDs", () => {
  const html = render(<><ComingSoonStage boards={boards} /><ComingSoonStage boards={boards} /></>);
  const all = ids(html);
  assert.equal(new Set(all).size, all.length);
});

test("AnnouncementSignup renders nothing without consent wording", () => {
  assert.equal(render(<AnnouncementSignup consentText="" onSubmit={() => {}} />), "");
  assert.equal(render(<AnnouncementSignup consentText="   " onSubmit={() => {}} />), "");
});

test("AnnouncementSignup idle form", () => {
  const html = render(<AnnouncementSignup consentText="Approved wording." privacyHref="/privacy" action="/subscribe" onSubmit={() => {}} />);
  assert.match(html, /<label[^>]*>Email address<\/label>/);
  assert.match(html, /type="email"/);
  assert.match(html, /autoComplete="email"|autocomplete="email"/);
  assert.match(html, /Tell me when it is announced/);
  assert.match(html, /Approved wording\. <a class="ui-announcement-signup__privacy" href="\/privacy">Privacy<\/a>/);
  assert.match(html, /action="\/subscribe" method="post"/);
  assert.doesNotMatch(html, /role="alert"/);
  assert.doesNotMatch(html, /value=/, "nothing is prefilled");
  const consentId = html.match(/class="ui-announcement-signup__consent" id="([^"]+)"/)?.[1];
  assert.ok(consentId && html.includes(`aria-describedby="${consentId}"`));
});

test("AnnouncementSignup invalid, sending and failed states", () => {
  const invalid = render(<AnnouncementSignup consentText="Approved wording." status="invalid" value="name@example" onSubmit={() => {}} />);
  assert.match(invalid, /aria-invalid="true"/);
  assert.match(invalid, /role="alert"[^>]*>.*Enter a full email address, such as name@example\.com\./);
  assert.match(invalid, /value="name@example"/);
  const errorId = invalid.match(/class="ui-field-error" id="([^"]+)"/)?.[1];
  assert.ok(errorId && new RegExp(`aria-describedby="[^"]*${errorId}`).test(invalid), "error is tied to the field");

  const sending = render(<AnnouncementSignup consentText="Approved wording." status="sending" value="name@example.com" onSubmit={() => {}} />);
  assert.match(sending, /readOnly=""|readonly=""/);
  assert.match(sending, /disabled=""/);
  assert.match(sending, /Sending…/);
  assert.match(sending, /aria-busy="true"/);

  const failed = render(<AnnouncementSignup consentText="Approved wording." status="failed" value="name@example.com" errorText="Custom failure." onSubmit={() => {}} />);
  assert.match(failed, /Try again/);
  assert.match(failed, /Custom failure\./);
  assert.match(failed, /value="name@example\.com"/, "the address survives a failure");
});

test("AnnouncementSignup sent and already-subscribed replace the form with a status", () => {
  const sent = render(<AnnouncementSignup consentText="Approved wording." status="sent" value="name@example.com" onSubmit={() => {}} />);
  assert.match(sent, /role="status"/);
  assert.match(sent, /Done\. We will email name@example\.com when Grand Slams is announced\./);
  assert.doesNotMatch(sent, /<form/);
  const already = render(<AnnouncementSignup consentText="Approved wording." status="already-subscribed" onSubmit={() => {}} />);
  assert.match(already, /This address is already on the list\./);
});

test("event sources stay within the product rules", () => {
  for (const file of ["starfield", "starfield-sky", "floating-board-set", "coming-soon-stage", "announcement-signup", "use-stage-motion"]) {
    const source = readFileSync(new URL(`../dist/ui/event/${file}.js`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /fetch\(|localStorage|sessionStorage|document\.cookie|Date\.now|new Date/, file);
    assert.doesNotMatch(source, /\u2014/, file);
  }
});
