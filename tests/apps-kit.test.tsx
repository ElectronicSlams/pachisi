import React from "react";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, existsSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import {
  APP_HAPTICS, APP_THEMES, AppShell, AppTheme, CodeEntry, ConfirmDialog, GameSummaryRow, ModelHeader, ModelIdentity, NameBar,
  NotationCell, NotationList, OpponentRow, PlayArea, PositionStrip, ReasoningPanel, ReplayControls, ResultBlock, RulesList,
  RuledRow, ShareImageFrame, StatusLine, SwitchRow, ThemePicker, TopBar, VisibilityChoice, WaitChoice, WaitIndicator, WakingState,
  copiedLine, findMarkupViolations, modelDisplayName, noReasoningLine, recordText, secondsText, motionDuration,
  AppButton, CapturedTray, DisplayNameStep, SearchField, ViewSwitch,
  FitSurface, ReplayFooter, ActionRow, WelcomeScreen, SignInMethodsScreen, SignInCodeScreen, AccountSetupScreen, NotificationsScreen,
  NotificationAskSheet, WakingScreen, ConnectionRibbon, ConnectionStatus, ConnectionAction, ShareCard, ShareScreen, connectionLine,
  replaceGameConfirm, stepText, shareSentence, CONNECTION_LINES, LEGAL_LINE_TEXT, RESIGN_CONFIRM, WAKING_COPY, REASONING_MORE_LABEL,
  AppSheet, TextField, ruleTerm, RULE_TERMS, joinedLine,
} from "../dist/apps/index.js";

const render = renderToStaticMarkup;
const noop = () => {};
const atlas = { id: "example/atlas-2", name: "Atlas 2", makerName: "Example Lab" };
const date = { iso: "2026-11-15T09:12:00Z", label: "15 Nov 2026" };
const root = new URL("../", import.meta.url);

/* Token contrast: computed from styles/apps/tokens.css for all six themes. */
type Rgba = [number, number, number, number];
function parseColour(value: string): Rgba | null {
  const v = value.trim();
  if (v === "transparent") return null;
  const hex = v.match(/^#([0-9a-f]{6})$/iu);
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1]!.slice(i, i + 2), 16)).concat(1) as Rgba;
  const rgba = v.match(/^rgba?\(([^)]+)\)$/u);
  if (rgba) { const parts = rgba[1]!.split(",").map((part) => Number(part.trim())); return [parts[0]!, parts[1]!, parts[2]!, parts[3] ?? 1]; }
  throw Error(`Unparsed colour ${value}`);
}
const over = (top: Rgba, base: Rgba): Rgba => [0, 1, 2].map((i) => top[i]! * top[3] + base[i]! * (1 - top[3])).concat(1) as Rgba;
const channel = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const luminance = (c: Rgba) => 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]);
const contrast = (a: Rgba, b: Rgba) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
function hue(c: Rgba): number | null {
  const [r, g, b] = [c[0] / 255, c[1] / 255, c[2] / 255]; const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (d < 0.15) return null;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}
function themeTokens(): Record<string, Record<string, string>> {
  const css = readFileSync(new URL("styles/apps/tokens.css", root), "utf8").replace(/\/\*[\s\S]*?\*\//gu, "");
  const out: Record<string, Record<string, string>> = {};
  for (const block of css.matchAll(/([^{}]+)\{([^{}]*)\}/gu)) {
    const selectors = block[1]!.split(",").map((s) => s.trim());
    const vars = Object.fromEntries([...block[2]!.matchAll(/--app-([a-z0-9-]+):\s*([^;]+);/gu)].map((m) => [m[1]!, m[2]!.trim()]));
    for (const theme of APP_THEMES) if (selectors.includes(`.app-theme-${theme}`) && !out[theme]) out[theme] = vars;
  }
  return out;
}

test("tokens: all six themes define every token", () => {
  const tokens = themeTokens();
  assert.deepEqual(Object.keys(tokens).sort(), [...APP_THEMES].sort());
  const names = Object.keys(tokens["classic-light"]!).sort();
  for (const theme of APP_THEMES) assert.deepEqual(Object.keys(tokens[theme]!).sort(), names, theme);
});

test("tokens: text reaches 4.5:1 and graphics 3:1 on every theme", () => {
  const failures: string[] = [];
  for (const [theme, t] of Object.entries(themeTokens())) {
    const c = (name: string) => parseColour(t[name]!);
    const paper = c("paper")!;
    const need = (label: string, ratio: number, min: number) => { if (ratio < min) failures.push(`${theme}: ${label} ${ratio.toFixed(2)} < ${min}`); };
    for (const [fg, bg] of [["ink", "paper"], ["ink-2", "paper"], ["ink", "paper-2"], ["ink-2", "paper-2"], ["mark", "paper"], ["on-accent", "accent"], ["paper", "ink"], ["on-check", "check"]] as const) {
      need(`${fg} on ${bg}`, contrast(c(fg)!, c(bg)!), 4.5);
    }
    for (const square of ["square-light", "square-dark"] as const) {
      const sq = c(square)!;
      for (const side of ["light", "dark"] as const) {
        need(`${side} piece on ${square}`, Math.max(contrast(c(`piece-${side}`)!, sq), contrast(c(`piece-${side}-line`)!, sq)), 3);
      }
      need(`last-move line on ${square}`, contrast(c("last-move-line")!, over(c("last-move")!, sq)), 3);
      need(`check ring edge on ${square}`, Math.max(contrast(c("check")!, sq), contrast(c("last-move-line")!, sq)), 3);
    }
    // Captured items are small: the fill itself must reach 3:1 on its ground (the paper when transparent).
    for (const side of ["light", "dark"] as const) {
      const ground = c(`captured-${side}-ground`) ?? paper;
      need(`captured ${side} fill on its ground`, contrast(c(`piece-${side}`)!, ground), 3);
    }
    const lastHue = hue(c("last-move")!), checkHue = hue(c("check")!);
    if (lastHue !== null && checkHue !== null) {
      const distance = Math.min(Math.abs(lastHue - checkHue), 360 - Math.abs(lastHue - checkHue));
      if (distance < 40) failures.push(`${theme}: last-move tint and check share a hue (${distance.toFixed(0)} degrees apart)`);
    }
  }
  assert.deepEqual(failures, []);
});

test("styles: every kit text size scales and no row holds text at a fixed height", () => {
  const css = readFileSync(new URL("styles/apps/kit.css", root), "utf8").replace(/\/\*[\s\S]*?\*\//gu, "");
  const exempt = /^\.app-share|^\.app-code__input|^\.app-sr$/u;
  for (const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/gu)) {
    const selector = rule[1]!.trim();
    if (exempt.test(selector)) continue;
    for (const size of rule[2]!.matchAll(/(?:^|;)\s*font-size:\s*([^;]+)/gu)) assert.match(size[1]!, /var\(--app-text-|em\b|inherit/u, `${selector} font-size ${size[1]}`);
    for (const font of rule[2]!.matchAll(/(?:^|;)\s*font:\s*([^;]+)/gu)) if (font[1] !== "inherit") assert.match(font[1]!, /var\(--app-text-/u, `${selector} font ${font[1]}`);
    // A visually hidden box (1 px, clipped) holds no visible text.
    if (!/clip: rect\(0 0 0 0\)/u.test(rule[2]!)) assert.doesNotMatch(rule[2]!, /(?:^|;)\s*height:\s*\d+px/u, `${selector} fixed px height`);
  }
  const tokens = readFileSync(new URL("styles/apps/tokens.css", root), "utf8");
  assert.equal((tokens.match(/--app-text-[a-z]+: calc\([\d.]+rem \* var\(--app-text-scale, 1\)\)/gu) ?? []).length, 11);
});

test("package: ./apps and ./apps.css are exported and built", () => {
  const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
  assert.deepEqual(pkg.exports["./apps"], { types: "./dist/apps/index.d.ts", import: "./dist/apps/index.js" });
  assert.equal(pkg.exports["./apps.css"], "./styles/apps.css");
  assert.ok(existsSync(new URL("dist/apps/index.d.ts", root)));
  assert.match(readFileSync(new URL("dist/apps/index.js", root), "utf8"), /^"use client";/u);
  const sheet = readFileSync(new URL("styles/apps.css", root), "utf8");
  for (const file of ["tokens", "kit", "chess", "rps", "holdem", "go"]) assert.match(sheet, new RegExp(`@import "./apps/${file}.css";`));
});

test("shell: theme class only when pinned, text scale variable, AppTheme scope, top bar heading", () => {
  assert.match(render(<AppShell>body</AppShell>), /^<div class="app-shell"><main class="app-shell__body">body<\/main><\/div>$/u);
  const pinned = render(<AppShell theme="neon" textScale={2} bodyElement="div">x</AppShell>);
  assert.match(pinned, /class="app-shell app-theme-neon"/u); assert.match(pinned, /--app-text-scale:2/u);
  assert.match(render(<AppTheme theme="club"><span /></AppTheme>), /class="app-theme-scope app-theme-club"/u);
  const bar = render(<TopBar title="Games" back={{ label: "Back to settings", onBack: noop }} />);
  assert.match(bar, /<h1 class="app-top-bar__heading">Games<\/h1>/u); assert.match(bar, /aria-label="Back to settings"/u);
});

test("play area: name bars move with the board when flipped", () => {
  const far = { name: "Atlas 2", toMove: true }, near = { name: "You" };
  const normal = render(<PlayArea board={<i id="board" />} far={far} near={near} />);
  const flipped = render(<PlayArea flipped board={<i id="board" />} far={far} near={near} />);
  assert.ok(normal.indexOf("Atlas 2") < normal.indexOf("board") && normal.indexOf("board") < normal.indexOf(">You<"));
  assert.ok(flipped.indexOf(">You<") < flipped.indexOf("board") && flipped.indexOf("board") < flipped.indexOf("Atlas 2"));
  assert.match(flipped, /data-flipped="true"/u);
  assert.match(render(<NameBar name="Atlas 2" toMove />), /app-name-bar__mark"> to move/u);
});

test("status and waiting: wraps, announces, seconds as a plain number, claim only where allowed", () => {
  assert.match(render(<StatusLine primary="Check." tone="alert" />), /aria-live="polite"/u);
  assert.equal(secondsText(1), "1 second"); assert.equal(secondsText(47.9), "47 seconds");
  assert.match(render(<WaitIndicator seconds={14} />), /role="timer" aria-live="off".*14 seconds/u);
  const claim = render(<WaitChoice stage="keep-or-claim" onKeepWaiting={noop} onLeave={noop} onClaim={noop} />);
  assert.match(claim, /Keep waiting.*Claim the win/u);
  const none = render(<WaitChoice stage="keep-or-claim" claimAvailable={false} onKeepWaiting={noop} onLeave={noop} onClaim={noop} />);
  assert.doesNotMatch(none, /Claim/u); assert.match(none, /Leave for now.*Keep waiting/u);
  const failed = render(<WakingState phase="failed" title="The game did not start." serverLine="engine: no answer" />);
  assert.match(failed, /role="alert"/u); assert.match(failed, /app-server-line">engine: no answer/u);
});

test("confirm dialog: a question and two buttons, nothing when closed", () => {
  const html = render(<ConfirmDialog inline open question="Resign this game?" confirmLabel="Resign" cancelLabel="Keep playing" onConfirm={noop} onCancel={noop} />);
  assert.match(html, /role="dialog" aria-modal="true"/u);
  assert.equal((html.match(/<button/gu) ?? []).length, 2);
  assert.match(html, />Resign this game\?</u);
  assert.equal(render(<ConfirmDialog inline open={false} question="Resign this game?" confirmLabel="Resign" cancelLabel="Keep playing" onConfirm={noop} onCancel={noop} />), "");
});

test("result: one confirmation wording for every copy", () => {
  assert.equal(copiedLine("PGN"), "PGN copied."); assert.equal(copiedLine("SGF"), "SGF copied.");
  const html = render(<ResultBlock outcome="won" sentence="You won." primary={{ label: "Play Go", onPress: noop }} copies={[{ format: "SGF", label: "Copy the game as SGF", onCopy: noop }]} copiedFormat="SGF" />);
  assert.match(html, /role="status">SGF copied\./u); assert.match(html, /Play Go/u);
});

test("identity: display names, fallbacks for no name and no maker, counts only", () => {
  assert.equal(modelDisplayName({ id: "x/y", name: "" }), "Unknown model");
  assert.equal(modelDisplayName({ id: "x/y", name: "x/y" }), "Unknown model");
  const noMaker = render(<ModelIdentity model={{ id: "u/orion", name: "Orion" }} />);
  assert.match(noMaker, />OR</u); assert.doesNotMatch(noMaker, /app-identity__maker/u); assert.doesNotMatch(noMaker, /u\/orion/u);
  assert.equal(recordText({ won: 3, lost: 1, drawn: 0 }), "3 won, 1 lost, 0 drawn"); assert.equal(recordText(null), "Not played yet");
  const retired = render(<OpponentRow model={{ ...atlas, status: "retired" }} record={{ won: 1, lost: 0, drawn: 0 }} onPress={noop} />);
  assert.match(retired, /app-row--unavailable/u); assert.match(retired, />Retired</u);
  const header = render(<ModelHeader model={{ ...atlas, status: "retired" }} record={{ won: 2, lost: 5, drawn: 1 }} action={<button>Play Chess</button>} />);
  assert.match(header, /<dt>Won<\/dt><dd>2<\/dd>/u); assert.doesNotMatch(header, /Play Chess/u);
  assert.match(render(<ModelHeader model={atlas} record={null} />), /Not played yet/u);
});

test("game summary row: outcome word, date element, offline rows cannot open", () => {
  const html = render(<GameSummaryRow opponent={atlas} outcome="your-move" detail="Move 12" date={date} onPress={noop} />);
  assert.match(html, /Your move/u); assert.match(html, /<time dateTime="2026-11-15T09:12:00Z">15 Nov 2026<\/time>/u);
  const offline = render(<GameSummaryRow opponent={atlas} outcome="won" date={date} offline onPress={noop} />);
  assert.match(offline, /disabled=""/u); assert.match(offline, />Offline</u);
});

test("replay: fixed no-words line, reasoning marked, strip marks and spoken position", () => {
  assert.equal(noReasoningLine(), "No reasoning recorded for this move.");
  assert.match(render(<ReasoningPanel kind="none" unit="round" />), /No reasoning recorded for this round\./u);
  assert.match(render(<ReasoningPanel kind="words" speaker="Atlas 2" words="The seventh rank." />), /data-reasoning="true">The seventh rank\./u);
  const strip = render(<PositionStrip count={4} index={2} words={[false, true, false, true]} onSeek={noop} valueText={(at) => `Move ${at}`} />);
  assert.equal((strip.match(/app-strip__mark--words/gu) ?? []).length, 2);
  assert.match(strip, /aria-valuetext="Move 2"/u); assert.match(strip, /max="4"/u);
  const controls = render(<ReplayControls onFirst={noop} onPrevious={noop} onNext={noop} onLast={noop} atStart unit="round" />);
  assert.match(controls, /aria-label="Back one round" disabled=""/u);
});

test("notation: empty line, long games scroll, any columns", () => {
  assert.match(render(<NotationList label="Moves" emptyLine="No moves yet." columns="1fr" items={[]} getKey={String} renderRow={() => null} />), /role="status">No moves yet\./u);
  const long = render(<NotationList label="Moves" emptyLine="No moves yet." columns="3.5em 1fr 1fr" maxRows={8} items={Array.from({ length: 120 }, (_, i) => i)} getKey={String} renderRow={(i) => <NotationCell current={i === 3} hasWords>{String(i)}</NotationCell>} />);
  assert.equal((long.match(/app-notation__row/gu) ?? []).length, 120);
  assert.match(long, /app-notation--scroll/u); assert.match(long, /--app-notation-rows:8/u);
  assert.match(render(<NotationCell onSelect={noop} label="Move 3, You" current>Nf3</NotationCell>), /aria-current="step"/u);
});

test("sign-in and settings: code entry, one visibility name, theme picker, switch", () => {
  const code = render(<CodeEntry label="Code from your email" value="12a3" onChange={noop} />);
  assert.equal((code.match(/class="app-code__box[ "]/gu) ?? []).length, 6);
  assert.match(code, /autoComplete="one-time-code"/u); assert.match(code, /inputMode="numeric"/u); assert.match(code, /value="123"/u);
  const visibility = render(<VisibilityChoice value={null} onChange={noop} error="Choose who can see your games." />);
  assert.match(visibility, /<legend class="app-label">Who can see your games<\/legend>/u);
  assert.doesNotMatch(visibility, /checked=""/u); assert.match(visibility, /role="alert"/u);
  assert.match(visibility, />Everyone<.*>Followers<.*>Only you</u);
  const themes = render(<ThemePicker value="club" onChange={noop} />);
  assert.equal((themes.match(/role="radio"/gu) ?? []).length, 7); assert.match(themes, /aria-checked="true"[^>]*><span class="app-row__lead"><span class="app-swatch app-theme-club"/u);
  assert.match(render(<SwitchRow label="Sound" checked={false} onChange={noop} />), /role="switch" aria-checked="false"/u);
});

test("motion: three haptics, durations collapse under reduced motion", () => {
  assert.deepEqual([...APP_HAPTICS], ["move-landed", "turn-after-wait", "result"]);
  assert.equal(motionDuration("move", false), 220); assert.equal(motionDuration("result", true), 0);
});

test("kit defaults and sample rows pass the copy rules", () => {
  const html = render(
    <AppShell>
      <ReplayControls onFirst={noop} onPrevious={noop} onNext={noop} onLast={noop} onTogglePlay={noop} />
      <ReasoningPanel kind="person" /><ReasoningPanel kind="start" /><ReasoningPanel kind="none" />
      <WaitChoice stage="keep-or-leave" onKeepWaiting={noop} onLeave={noop} />
      <ThemePicker value="system" onChange={noop} /><VisibilityChoice value="everyone" onChange={noop} />
      <RulesList rules={[{ term: "Rules.", line: "Standard chess." }]} />
      <RuledRow>Row</RuledRow>
      <ShareImageFrame gameName="Go" outcome="drawn" sentence="A draw." players="You against Atlas 2" date={date} quote={{ words: "Ranked by eye, the live group is safe.", speaker: "Atlas 2" }} />
    </AppShell>,
  );
  assert.deepEqual(findMarkupViolations(html), []);
});

test("additions: uncounted records, compact button, notation cell span and class, name bar end slot", () => {
  const row = render(<OpponentRow model={atlas} record={{ won: 3, lost: 1, drawn: 0 }} showRecord={false} />);
  assert.doesNotMatch(row, /won|Not played yet/u); assert.match(row, /Example Lab/u);
  assert.doesNotMatch(render(<OpponentRow model={{ id: "x/orion", name: "Orion" }} showRecord={false} />), /app-row__meta/u);
  assert.match(render(<OpponentRow model={atlas} />), /Not played yet/u);
  const header = render(<ModelHeader model={atlas} record={{ won: 3, lost: 1, drawn: 0 }} showRecord={false} />);
  assert.doesNotMatch(header, /app-record|app-model-header__never/u);
  const compact = render(<AppButton size="compact" onPress={noop}>Call 4</AppButton>);
  assert.match(compact, /class="app-button app-button--primary app-button--compact"/u);
  assert.match(render(<AppButton size="sm">Keep waiting</AppButton>), /app-button--sm/u);
  assert.doesNotMatch(render(<AppButton>Play Chess</AppButton>), /app-button--md/u);
  const css = readFileSync(new URL("styles/apps/kit.css", root), "utf8");
  assert.match(css, /\.app-button--compact \{[^}]*min-height: var\(--app-tap\)/u);
  const span = render(<NotationCell span={2} className="street" label="Pre-flop, Atlas 2 raises to 4">Raise to 4</NotationCell>);
  assert.match(span, /class="app-notation__cell street" style="grid-column:span 2"/u); assert.match(span, /<span class="app-sr">Pre-flop/u);
  assert.match(render(<NotationCell kind="number" className="n">1</NotationCell>), /class="app-notation__number n"/u);
  assert.doesNotMatch(render(<NotationCell>e4</NotationCell>), /style=/u);
  const bar = render(<NameBar name="Atlas 2" end="4 to 3" />);
  assert.match(bar, /app-name-bar--has-end/u); assert.match(bar, /<div class="app-name-bar__end">4 to 3<\/div>/u);
  assert.doesNotMatch(render(<NameBar name="You" />), /app-name-bar__end/u);
});

test("additions: captured tray size and wrap, share detail slot, display name without submit, result language", () => {
  assert.match(render(<CapturedTray size="sm" colour="dark" items={[]} label="Captured: nothing" />), /class="app-captured app-captured--sm"/u);
  const css = readFileSync(new URL("styles/apps/kit.css", root), "utf8");
  assert.match(css, /\.app-captured__items \{[^}]*flex-wrap: wrap/u);
  const share = render(<ShareImageFrame gameName="Hold'em" outcome="won" sentence="You won the hand." players="Hand 6" date={date} detail={<span>You 1,240</span>} />);
  assert.match(share, /<span class="app-share__detail"><span>You 1,240<\/span><\/span>/u);
  assert.doesNotMatch(render(<ShareImageFrame gameName="Go" outcome="drawn" sentence="A draw." players="You against Atlas 2" date={date} />), /app-share__detail/u);
  const name = render(<DisplayNameStep label="Your name" value="brisk-bishop-204" onChange={noop} onSubmit={noop} showSubmit={false} />);
  assert.doesNotMatch(name, /type="submit"/u); assert.match(name, /<form/u);
  assert.match(render(<DisplayNameStep label="Your name" value="" onChange={noop} onSubmit={noop} submitLabel="Continue" />), /type="submit"[^>]*>Continue</u);
  assert.match(render(<ResultBlock outcome="won" sentence="You won." primary={{ label: "Play Chess" }} />), /<h1 class="app-result__sentence" lang="en-GB">/u);
  assert.match(css, /\.app-result__sentence \{[^}]*overflow-wrap: break-word[^}]*hyphens: manual/u);
  assert.match(css, /\.app-result__sentence \{ font-size: min\(var\(--app-text-display\), 14cqi\)/u);
  assert.match(css, /@container app-result \(max-width: 16em\) \{ \.app-result__sentence \{ hyphens: auto; \} \}/u);
});

test("additions: search field and view switch", () => {
  const search = render(<SearchField label="Find a model" value="atl" onChange={noop} emptyLine="No models match." />);
  assert.match(search, /role="search"/u); assert.match(search, /<label class="app-label" for="[^"]+">Find a model<\/label>/u);
  assert.match(search, /type="search"/u); assert.match(search, /aria-label="Clear the search"/u);
  assert.match(search, /<p class="app-search__empty" id="[^"]+" role="status">No models match.<\/p>/u);
  const empty = render(<SearchField label="Find a model" hideLabel value="" onChange={noop} />);
  assert.match(empty, /<label class="app-sr"/u); assert.doesNotMatch(empty, /Clear the search|app-search__empty/u);
  const views = render(<ViewSwitch label="View" value="moves" onChange={noop} options={[{ value: "board", label: "Board" }, { value: "moves", label: "Moves" }, { value: "list", label: "List" }]} />);
  assert.match(views, /<fieldset class="app-view-switch app-view-switch--grow"><legend class="app-sr">View<\/legend>/u);
  assert.equal((views.match(/type="radio"/gu) ?? []).length, 3);
  assert.equal((views.match(/checked=""/gu) ?? []).length, 1);
  assert.match(views, /app-view-switch__option--on"><input type="radio" name="[^"]+" checked="" value="moves"/u);
  assert.deepEqual(findMarkupViolations(search + empty + views), []);
});

test("catalogue: page rules do not reach inside app frames", () => {
  const css = readFileSync(new URL("catalogue/style.css", root), "utf8");
  assert.match(css, /\.catalogue-section h1:not\(:where\(\.app-theme-scope, \.app-shell, \.app-share\) \*\) \{/u);
  assert.doesNotMatch(css, /\.catalogue-apps-frame figcaption|\.catalogue-apps-(panel|screen) h4/u);
});

test("round two: records without draws", () => {
  assert.equal(recordText({ won: 3, lost: 1 }), "3 won, 1 lost");
  assert.equal(recordText({ won: 3, lost: 1, drawn: 2 }), "3 won, 1 lost, 2 drawn");
  assert.equal(recordText({ won: 3, lost: 1, drawn: 2 }, undefined, { draws: false }), "3 won, 1 lost");
  assert.equal(recordText({ won: 0, lost: 0, drawn: 4 }, undefined, { draws: false }), "Not played yet");
  const header = render(<ModelHeader model={atlas} record={{ won: 3, lost: 1 }} />);
  assert.doesNotMatch(header, /Drawn/u); assert.match(header, /Won/u); assert.match(header, /Lost/u);
  assert.doesNotMatch(render(<ModelHeader model={atlas} record={{ won: 3, lost: 1, drawn: 1 }} draws={false} />), /Drawn/u);
  assert.match(render(<ModelHeader model={atlas} record={{ won: 3, lost: 1, drawn: 1 }} />), /Drawn/u);
  assert.match(render(<OpponentRow model={atlas} record={{ won: 2, lost: 2, drawn: 1 }} draws={false} />), />2 won, 2 lost</u);
});

test("round two: confirm body slot and share sizing", () => {
  const confirm = render(<ConfirmDialog inline open question="Pass?" body={<span className="x">board</span>} confirmLabel="Pass" cancelLabel="Keep playing" onConfirm={noop} onCancel={noop} />);
  assert.match(confirm, /Pass\?<\/h2><div class="app-confirm"><div class="app-confirm__body"><span class="x">board<\/span><\/div><div class="app-confirm__buttons">/u);
  const share = render(<ShareImageFrame gameName="eSlams Go" outcome="won" sentence="a beat b." players="Move 40." date={date} board={<i />} boardShape="square" handle="brisk-bishop-204" foot="Replay on eslams.com" />);
  assert.match(share, /class="app-share__board app-share__board--square"/u); assert.match(share, /app-share__handle">brisk-bishop-204/u); assert.match(share, /app-share__foot">Replay/u);
  assert.match(render(<ShareImageFrame gameName="eSlams Go" outcome="won" sentence="a beat b." players="x" date={date} board={<i />} boardShape="fill" />), /app-share__board--fill/u);
  const css = readFileSync(new URL("styles/apps/kit.css", root), "utf8");
  assert.match(render(<ShareImageFrame gameName="eSlams Go" outcome="won" sentence="a beat b." players="x" date={date} board={<i />} />), /class="app-share__board"><i>/u);
  assert.match(css, /\.app-share__board--square, \.app-share__board--fill \{[^}]*container-type: size/u);
  assert.match(css, /\.app-share \.app-share__board--square > \* \{ width: min\(100cqw, 100cqh\)/u);
});

test("round two: small-screen layout parts", () => {
  const shell = render(<AppShell fit footerStatus={<StatusLine primary="Your move." />} footer={<p>f</p>}><FitSurface ratio={1.5}><i /></FitSurface></AppShell>);
  assert.match(shell, /class="app-shell app-shell--fit"/u);
  assert.match(shell, /<div class="app-shell__footer"><div class="app-shell__status"><div class="app-status"/u);
  assert.match(shell, /class="app-fit" style="--app-surface-ratio:1.5"><div class="app-fit__box"><i><\/i>/u);
  assert.match(render(<AppShell footerStatus={<StatusLine primary="Your move." />}>x</AppShell>), /app-shell__footer/u);
  assert.match(render(<PlayArea fit board={<i />} near={{ name: "You" }} far={{ name: "Atlas 2" }} />), /app-play-area app-play-area--fit[\s\S]*app-fit__box/u);
  const words = render(<ReasoningPanel fit kind="words" speaker="Atlas 2" words="Long words." onMore={noop} />);
  assert.match(words, /app-reasoning--fit/u); assert.doesNotMatch(words, /app-reasoning__speaker/u); assert.match(words, /aria-label="Atlas 2"/u);
  assert.match(words, new RegExp(`class="app-reasoning__more"><span>${REASONING_MORE_LABEL}</span>`, "u"));
  assert.doesNotMatch(render(<ReasoningPanel fit kind="words" words="Short." />), /app-reasoning__more/u);
  const footer = render(<ReplayFooter strip={<b>s</b>} controls={<ReplayControls compact onFirst={noop} onPrevious={noop} onNext={noop} onLast={noop} />} view={<em>v</em>} share={<u>s</u>} />);
  assert.match(footer, /<div class="app-replay-footer"><b>s<\/b><div class="app-replay-footer__row"><div class="app-replay-footer__controls"><div class="app-replay-controls app-replay-controls--compact"/u);
  assert.match(footer, /<div class="app-replay-footer__extra"><em>v<\/em><u>s<\/u><\/div>/u);
  assert.match(render(<ActionRow compact><b /></ActionRow>), /app-action-row--compact/u);
  const css = readFileSync(new URL("styles/apps/kit.css", root), "utf8");
  assert.match(css, /\.app-shell--fit \.app-shell__body \{ container: app-body \/ size; --app-fit-floor: 40cqh; \}/u);
  assert.match(css, /\.app-fit \{ flex: 0 1 calc\(100cqi \/ var\(--app-surface-ratio, 1\)\); min-height: max\(var\(--app-surface-min, 5.5rem\), var\(--app-fit-floor, 0px\)\); container-type: size;/u);
  assert.match(css, /\.app-reasoning--fit\.app-reasoning--words \{ min-height: calc\([^)]*2 \* 1\.32 \* var\(--app-text-name\)/u);
});

test("round two: shared copy and compositions", () => {
  assert.deepEqual(replaceGameConfirm("Atlas 2", stepText("move", 7)), { question: "Close your game against Atlas 2 at move 7?", confirmLabel: "Close it and start a new one", cancelLabel: "Go back to that game" });
  assert.equal(RESIGN_CONFIRM.question, "Resign this game?");
  assert.equal(shareSentence("drawn", "brisk-bishop-204", "Atlas 2"), "brisk-bishop-204 and Atlas 2 drew.");
  assert.equal(connectionLine("unconfirmed", "round"), "Your last round was not confirmed.");
  const welcome = render(<WelcomeScreen gameName="Go" surface={<i />} facts={{ primary: "Move 6", secondary: "Atlas 2", date }} offline />);
  assert.match(welcome, /<h1 class="app-top-bar__heading">eSlams Go<\/h1>/u); assert.match(welcome, /Play Go/u); assert.match(welcome, /I already have an account/u);
  assert.match(welcome, /Going on means you accept the <a href="#terms">Terms<\/a> and the <a href="#privacy">Privacy notice<\/a>\./u);
  assert.match(welcome, /No connection\./u); assert.doesNotMatch(welcome, /data-reasoning/u);
  assert.equal(LEGAL_LINE_TEXT, "Going on means you accept the Terms and the Privacy notice.");
  const methods = render(<SignInMethodsScreen providers={["apple", "google"]} email="" error="provider" failedProvider="Apple" />);
  assert.match(methods, /Continue with Apple/u); assert.doesNotMatch(methods, /GitHub/u); assert.match(methods, /Apple sign-in did not finish\./u);
  assert.match(render(<SignInCodeScreen mode="email" code="1" resendIn={42} />), /Send another in 42 seconds/u);
  assert.match(render(<SignInCodeScreen mode="authenticator" code="1" error />), /That code did not match\./u);
  assert.match(render(<AccountSetupScreen handle="h" visibility={null} visibilityError />), /Choose who can see your games\./u);
  const notes = render(<NotificationsScreen state="on" items={[{ line: "Atlas 2 moved.", date }]} />);
  assert.match(notes, /It is your move/u); assert.match(notes, /Atlas 2 moved\./u);
  assert.match(render(<NotificationsScreen state="on" />), /Nothing to show\./u);
  assert.doesNotMatch(render(<NotificationsScreen state="off" />), /It is your move/u);
  assert.match(render(<AppShell overlay={<NotificationAskSheet inline />}>x</AppShell>), /Want to know when it is your move\?/u);
  const waking = render(<WakingScreen phase="failed" opponentName="Atlas 2" hasLastGame />);
  assert.match(waking, new RegExp(WAKING_COPY.failed.replace(".", "\\."), "u")); assert.match(waking, /Read your last game instead/u);
  assert.match(render(<WakingScreen phase="joined" opponentName="Atlas 2" />), /Atlas 2 has joined\./u);
  for (const state of ["offline", "reconnecting", "signed-out", "changed", "unconfirmed"] as const) {
    const html = render(<AppShell ribbon={<ConnectionRibbon state={state} />} footerStatus={<ConnectionStatus state={state} />} footer={<ConnectionAction state={state} />}>x</AppShell>);
    assert.match(html, new RegExp(CONNECTION_LINES[state].replace(".", "\\."), "u"), state);
    assert.doesNotMatch(html, /\bmatch\b/iu, state);
  }
  assert.equal(render(<ConnectionAction state="changed" />), "");
  const card = render(<ShareCard gameName="Go" outcome="lost" sentence={shareSentence("lost", "h", "Atlas 2")} detail="Move 40." date={date} handle="h" isPublic={false} />);
  assert.match(card, /eSlams Go/u); assert.doesNotMatch(card, /Replay on eslams\.com/u); assert.match(card, /app-share--lost/u);
  assert.match(render(<ShareScreen gameName="Go" outcome="won" sentence="h beat Atlas 2." detail="Move 40." date={date} isPublic />), /Replay on eslams\.com/u);
  assert.deepEqual(findMarkupViolations(welcome + methods + notes + waking + card), []);
});

test("round three: sheets, welcome, share, text field, rule terms", () => {
  const noop = () => {};
  const date = { iso: "2026-11-15", label: "15 Nov 2026" };
  const sheet = render(<AppSheet open onClose={noop} title="Promote to" closeControl={false}><p>x</p></AppSheet>);
  assert.match(sheet, /class="ui-dialog app-dialog app-sheet-dialog app-sheet-dialog--no-close"/u);
  assert.doesNotMatch(render(<AppSheet open onClose={noop} title="t"><p>x</p></AppSheet>), /app-sheet-dialog--no-close/u);
  assert.match(render(<ConfirmDialog open question="Resign this game?" confirmLabel="Resign" cancelLabel="Keep playing" onConfirm={noop} onCancel={noop} />), /app-sheet-dialog--no-close/u);
  const welcome = render(<WelcomeScreen gameName="Go" surface={<i />} />);
  assert.match(welcome, /class="app-shell app-shell--fit app-welcome"/u);
  assert.match(welcome, /<div class="app-shell__footer"><div class="app-footer-stack"><button class="app-button app-button--primary"[^>]*>Play Go<\/button><\/div><\/div>/u);
  assert.match(welcome, /<div class="app-welcome__surface"><i><\/i><\/div>/u);
  assert.match(welcome, /app-welcome__more"><button class="app-button app-button--link"[^>]*>I already have an account/u);
  assert.match(render(<WelcomeScreen gameName="Go" surface={<i />} surfaceRatio={1} />), /class="app-fit app-welcome__surface" style="--app-surface-ratio:1"/u);
  const share = render(<ShareScreen gameName="Go" outcome="won" sentence="h beat Atlas 2." detail="Move 40." date={date} isPublic />);
  assert.match(share, /<div class="app-share-preview"><figure class="app-share app-share--won[^"]*"[^>]*><div class="app-share__inner"><div class="app-share__head">/u);
  const field = render(<TextField label="Bio" value="" onChange={noop} optional error="Too long." multiline />);
  assert.match(field, /<label class="app-label" for="[^"]+">Bio<span class="app-text-field__optional">optional<\/span><\/label><textarea/u);
  assert.match(field, /aria-invalid="true"/u); assert.match(field, /role="alert">Too long\.<\/p>/u);
  assert.doesNotMatch(render(<TextField label="Location" value="Leeds" onChange={noop} />), /app-field-error|optional|textarea/u);
  assert.equal(ruleTerm("captures"), "Captures."); assert.equal(ruleTerm(" Komi. "), "Komi."); assert.equal(ruleTerm(""), "");
  for (const term of Object.values(RULE_TERMS)) assert.equal(ruleTerm(term), term);
  const css = readFileSync(new URL("styles/apps/kit.css", root), "utf8");
  assert.match(css, /\.app-share__inner \{[^}]*font-size: calc\(100cqw \/ 22\.375\)/u);
  assert.match(css, /\.app-share \{[^}]*container: app-share \/ inline-size;/u);
  assert.match(css, /\.app-share-preview > \.app-share \{ flex: none; width: min\(100cqw, 100cqh \* 0\.8\)/u);
  assert.match(css, /\.app-status \{[^}]*-webkit-line-clamp: 2;/u);
  assert.match(css, /\.app-name-bar__name > span:first-child \{[^}]*-webkit-line-clamp: 2;/u);
  assert.match(css, /\.app-model-header__name \{ font-size: min\(var\(--app-text-display\), 11cqi\)/u);
  assert.match(css, /@container app-replay-footer \(max-width: 24em\)/u);
  assert.match(css, /@container app-overlay \(max-height: 24em\)/u);
});

test("kit round four: plural joined line, split-pot share sentence, a status name that gives way, the share quote clamp", () => {
  assert.equal(joinedLine("Atlas 2"), "Atlas 2 has joined.");
  assert.equal(joinedLine(["Atlas 2", "Orion", "Lyra"]), "Atlas 2, Orion and Lyra have joined.");
  assert.equal(joinedLine(["Atlas 2"]), "Atlas 2 has joined.");
  assert.equal(shareSentence("split", "brisk-bishop-204", "Atlas 2"), "brisk-bishop-204 and Atlas 2 split the pot.");
  const joined = render(<WakingScreen phase="joined" opponentName="eSlams Hold'em" opponentNames={["Atlas 2", "Orion", "Lyra"]} />);
  assert.match(joined, /Atlas 2, Orion and Lyra have joined\./u);
  const status = render(<StatusLine who="Lyra Long Context Preview Edition" primary="is thinking." secondary={<WaitIndicator seconds={22} />} />);
  assert.match(status, /<p class="app-status__primary"><span class="app-status__who">Lyra Long Context Preview Edition<\/span> is thinking\.<\/p>/u);
  const css = readFileSync(new URL("styles/apps/kit.css", root), "utf8");
  assert.match(css, /\.app-status__who \{[^}]*white-space: nowrap;[^}]*text-overflow: ellipsis;/u);
  assert.match(css, /\.app-share__quote p \{[^}]*-webkit-line-clamp: 2;/u);
  assert.match(css, /\.app-share__board--square, \.app-share__board--fill \{ min-height: 33%; \}/u);
  assert.match(css, /\.app-sheet-dialog \.ui-dialog-surface \{[^}]*overflow-y: auto;/u);
});
