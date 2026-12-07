# Single-game apps: the kit and the contract

Four phone apps, one game each: Chess, Rock Paper Scissors, Hold'em and Go. They share one kit in `src/apps/kit/` and one set of tokens in `styles/apps/tokens.css`. Each game lives in its own folder and owns nothing else. This page is the contract for the agents and people building those games.

Ported from the December 2026 eSlams Chess app design (the Claude Design export: `theme.css`, the screens and the component sheets), with the founder's round-two notes of 6 December 2026 applied. Where the export and this page disagree, this page and `src/apps/` win.

## Folder ownership

| Path | Owner | What goes there |
| --- | --- | --- |
| `src/apps/kit/` | kit (shared) | Presentational components, types, copy rules. No fetching, no router, no auth. Change only by agreement. |
| `src/apps/chess/`, `src/apps/rps/`, `src/apps/holdem/`, `src/apps/go/` | that game | Screens, game-specific components (boards, pieces, hands, chips), the `screens` registry in `index.ts`. |
| `styles/apps/tokens.css`, `styles/apps/kit.css` | kit (shared) | Tokens for the six themes; kit styles. |
| `styles/apps/<game>.css` | that game | Game styles. Classes start with `app-<game>-`. Use `--app-*` tokens only. |
| `catalogue/apps-fixtures/<game>.tsx` | that game | Fixtures for every registered screen. |
| `catalogue/apps-<game>.tsx` | that game | The wall. Already wired; normally no edits. |
| `catalogue/apps-frame.tsx`, `catalogue/apps-kit.tsx`, `catalogue/apps-fixtures/{types,index,kit}.ts(x)` | kit (shared) | Frames, walls, shared fixture data, kit samples. The kit samples use a generic board and neutral labels ("Move 6") so they state no game's facts. |
| `tests/apps-kit.test.tsx`, `tests/apps-copy.test.tsx` | kit (shared) | Kit behaviour, token contrast, copy rules. Game tests go in `tests/apps-<game>.test.tsx`. |

A game agent edits only its own rows. If the kit lacks something, build it inside the game folder first; promote it to the kit later, by agreement.

The package entry is `@electronicslams/pachisi/apps` (client, `"use client"`), and the styles are `@electronicslams/pachisi/apps.css` (tokens, kit and the four game sheets, in that order). Import `apps.css` after `styles.css`, or with `tokens.css` alone for the font stacks.

## The screen registry

Each game's `src/apps/<game>/index.ts` exports `screens`, a `ScreenRegistry`. It starts empty. Add a screen with `defineScreen` and register it:

```ts
// src/apps/kit/screens.ts
export type ScreenGroup =
  | "entry" | "sign-in" | "home" | "opponents" | "model" | "waking" | "play"
  | "result" | "replay" | "games" | "settings" | "rules" | "share";

export type ScreenDefinition<P = unknown> = {
  readonly id: string;          // kebab-case, unique within the game
  readonly name: string;        // wall caption, not shown in the app
  readonly group: ScreenGroup;
  render(props: P): ReactElement;
};
export type ScreenRegistry = readonly ScreenDefinition<unknown>[];

export type ScreenState<P = unknown> = {
  readonly id: string;          // kebab-case, unique within the screen
  readonly label: string;       // wall caption
  readonly props: P;
  readonly theme?: AppThemeName; // pin one theme; default: the wall's light and dark themes
};
export type ScreenFixtures<P = unknown> = { readonly screenId: string; readonly states: readonly ScreenState<P>[] };
export type FixtureSet = readonly ScreenFixtures<unknown>[];

export function defineScreen<P>(screen: ScreenDefinition<P>): ScreenDefinition<P>;
export function screenFixtures<P>(screen: ScreenDefinition<P>, states: readonly ScreenState<P>[]): ScreenFixtures<P>;
```

```tsx
// src/apps/go/screens/play.tsx
export const playScreen = defineScreen<GoPlayProps>({ id: "play", name: "Game in progress", group: "play", render: (props) => <GoPlay {...props} /> });
// src/apps/go/index.ts
export const screens: ScreenRegistry = [playScreen];
// catalogue/apps-fixtures/go.tsx
export const goFixtures: FixtureSet = [screenFixtures(playScreen, [{ id: "your-move", label: "Your move", props: { /* ... */ } }])];
```

Rules for screens:

- `render` is pure. Props in, one whole screen out, usually an `<AppShell>`. No fetching, timers, router or auth inside; the host passes data and callbacks.
- Do not pass `theme` or `textScale` to `AppShell` in a registered screen. The wall (and in the app, `<AppTheme>` at the root) sets them.
- Overlays that must show on the wall use `inline` (`<AppSheet inline>`, `<ConfirmDialog inline>`) inside `AppShell overlay`.
- Every registered screen needs at least one fixture state, or `tests/apps-copy.test.tsx` fails. Cover every state the brief lists: default, waiting, error, offline, empty, long names, long reasoning, the game's own states.

## Kit components

All exported from `@electronicslams/pachisi/apps` (source `src/apps/kit/index.ts`). Every one is presentational, takes typed props and labels its controls for screen readers.

### Shell and navigation

| Component | Props (main) | Use it for |
| --- | --- | --- |
| `AppShell` | `top`, `ribbon`, `children`, `footer`, `footerStatus?`, `tabs`, `overlay`, `theme?`, `textScale?`, `reducedMotion?`, `bodyElement`, `fixedBody`, `fit?` | Every screen. Fills its parent, respects safe areas, body scrolls, `footer` holds controls within thumb reach. `fit` and `footerStatus` are the small-screen layout (below). |
| `AppTheme` | `theme`, `children` | The app root (and the wall). Sets the theme without adding a box. "system" follows the phone between Classic Light and Classic Dark. |
| `TopBar` | `title`, `subtitle?`, `back?`, `actions?`, `headingLevel` | Screen title. The title stays beside the back control and wraps at large text; actions drop to a row of their own when there is no room. Inside `AppShell fit` it is one row: the title one line (truncated with an ellipsis, the full text still in the heading, so it is spoken whole) and the subtitle beside it when there is room, else one line under it. |
| `BackButton`, `IconButton` | `label`, `icon`, `onPress`/`href`, `disabled`, `pressed`, `expanded` | Icon controls. The label is spoken, never printed. |
| `TabBar` | `label`, `items`, `current` | Bottom tabs, labels only. Labels keep at least 0.375rem from each edge, and stop growing where a nine-letter word still fits its tab (about 19 px on a 320 px phone with three tabs), so a word never breaks or touches the frame. |
| `AppButton` | `variant` (`primary`, `secondary`, `link`), `size` (`md`, `sm`, `compact`), `grow`, `busy`, `disabled` | One primary per screen ("Play <Game>"). `compact` is for dense menus and button grids: body text size, tight padding, still at least 44 px and it scales with text. |
| `ActionRow` | `children`, `align`, `compact?` | Buttons that wrap rather than clip. `compact`: tight padding, for a confirm bar (Place, Cancel) in the footer so it never covers the board. |
| `AppSheet` | `open`, `onClose`, `title`, `inline?`, `closeControl?` | Bottom sheet. Modal (pachisi `Dialog`) in the app; `inline` on walls. Where the screen is short for the text size (under 24 lines of body text, so a 568 px phone at 200%) it covers the whole screen, its content at the bottom, instead of leaving a slice of the screen above it. The title stops growing at 1.75rem, and the modal scrolls inside itself when its content is taller than the screen, so a question naming a long model still reaches both buttons. `closeControl={false}` drops the modal's own close control when the sheet has its own way out (the promotion sheet's "Put the pawn back"); Escape still closes it. |
| `ConfirmDialog` | `question`, `consequence?`, `body?`, `confirmLabel`, `cancelLabel`, `destructive`, `inline?`, `closeControl?` | A question and two buttons; Escape is the cancel button. The modal has no close control of its own by default (`closeControl` false): the cancel button is the way out. `consequence` is one line, only when something is lost and the question does not name it. `body` sits between the question and the buttons (a small board); never explanatory text. Use the copy constants (`RESIGN_CONFIRM`, `replaceGameConfirm`, `NOTIFICATION_ASK`) for the shared confirms. |
| `Toast`, `copiedLine(format)` | | Short confirmations. Copy confirmations are always `copiedLine("PGN")`: "PGN copied." |
| `SearchField` | `label`, `value`, `onChange`, `hideLabel?`, `onClear?`, `clearLabel?`, `emptyLine?`, `onSubmit?` | Search: label, field, a clear control ("Clear the search") while there is text, and one line when nothing matches. The host decides when to pass `emptyLine`. Compact: body text, 44 px tall at 100%, so rows show under it at 200%. |
| `ViewSwitch` | `label` (spoken), `options` (two or three `{ value, label }`), `value`, `onChange`, `grow?` | A segmented switch between views of the same thing. Native radios: Tab reaches the chosen view, arrow keys move. Compact: small text, 44 px segments that stay on one row; at large text a label breaks inside its segment. |
| `TextField` | `label`, `value`, `onChange`, `optional?`, `error?`, `multiline?`, `autoComplete?`, `maxLength?` | A plain field for account extras (bio, location): the label (with "optional" after it when `optional`), the field and a one-line error. No hint line: a hint explains. |

### Rows and lists (one ruled-row style)

| Component | Props | Use it for |
| --- | --- | --- |
| `RuledList` | `label?`, `labelledBy?` | Every list of rows. Top rule, then rows. |
| `RuledRow` | `children`, `lead?`, `trailing?`, `onPress`/`href`, `current`, `unavailable`, `disabled`, `tone` | The scoresheet row. The only row style. Grows with text; trailing drops under the main text when space runs out. |
| `SectionHeader` | `children`, `id?`, `level` | A title over a list. |
| `EmptyLine` | `children` (string), `action?` | One-line empty state. |
| `ErrorLine` | `children` (string), `action?` | One-line error, `role="alert"`. |
| `GameSummaryRow` | `opponent`, `outcome`, `outcomeLabel?`, `detail?`, `side?`, `date`, `offline?` | One of the person's games: avatar, name, side, detail, date, outcome word. Offline rows cannot open and say "Offline". |

### Identity

| Component | Props | Use it for |
| --- | --- | --- |
| `ModelAvatar` | `model`, `size` | Initials avatar (pachisi `Avatar` with `providerInitials`). No logos. |
| `ModelIdentity` | `model`, `layout` | Avatar, display name, maker. |
| `OpponentRow` | `model`, `record?`, `selected?`, `showRecord?`, `draws?` | Opponent list. Shows the person's record as counts, "Not played yet", or the status word ("Unavailable", "Retired") with a struck name. `showRecord={false}` drops the record line (Hold'em: results are not counted). `draws={false}` drops the draw count (Go). |
| `ModelHeader` | `model`, `record?`, `recordLabels?`, `neverPlayedLine?`, `action?`, `showRecord?`, `draws?` | Top of a model page: name, maker, status, Won/Lost/Drawn counts. The name stops growing at 11% of the header's width (about 32 px on a 320 px phone at 200% text). Hides the action for retired or unavailable models. `showRecord={false}` shows no counts and no never-played line. `draws={false}` shows Won and Lost only. |
| `modelDisplayName`, `modelInitials`, `recordText(record, neverPlayed?, { draws? })`, `recordShowsDraws` | | Fallbacks: no name gives "Unknown model" (never the raw id); no maker drops the maker line and takes initials from the name. `recordText` gives "3 won, 1 lost" without draws. |

Records without draws. `AppRecord.drawn` is optional. A record with no `drawn` shows no draw count anywhere (`recordText`, `OpponentRow`, `ModelHeader`); `draws={false}` (or `{ draws: false }`) drops it even when the record carries one. Go cannot draw (komi 6.5): Go records leave `drawn` out, Go passes `draws={false}`, and no Go row, table or fixture shows "drawn". The fixtures offer `SAMPLE_RECORDS_NO_DRAWS`. `GameSummaryRow` shows one outcome word, so it needs no option: a game that cannot draw never passes `outcome="drawn"`.

### Playing

| Component | Props | Use it for |
| --- | --- | --- |
| `PlayArea` | `board`, `near`, `far`, `flipped`, `fit?`, `ratio?` | Board with two name bars. When flipped the bars swap with the board, so a flip needs no caption. `fit` (inside `AppShell fit`): the board shrinks to the height left, the bars stay. `ratio` is width over height for a surface that is not square. |
| `FitSurface` | `children`, `ratio?`, `min?` | A board or surface in an `AppShell fit` body: full width when there is room, smaller and centred when the bars, header or words need the space, never below `min` (default 5.5rem) and never below 40% of the body's height. The child fills the box's width. |
| `NameBar` | `name`, `avatar?`, `toMove?`, `toMoveLabel`, `fact?`, `detail?`, `out?`, `end?` | One side. The name takes two lines at most, then an ellipsis (the full name stays in the text, so it is spoken whole); one line inside a fit body under 12 characters of body text wide (320 px at 200%). "to move" mark in the mark colour. `detail` is the game's slot (captured pieces, prisoners, chips). `end` sits at the end of the bar (a score, a chip count) and drops under the name when space runs out. Hold'em composes four directly. |
| `CapturedTray` | `items`, `colour`, `label`, `figure?`, `size?` (`md`, `sm`) | Captured pieces or stones on the theme's captured ground. Wraps onto more lines when long; `sm` for a crowded bar. |
| `StatusLine` | `primary`, `who?`, `secondary?`, `tone` | The changing fact. Two lines at most: the secondary fact follows the primary on the same line when it fits, and longer text ends in an ellipsis (announced whole, politely). A model's name leading the fact goes in `who` (`who="Atlas 2" primary="is thinking."`): it keeps to one line and gives way to an ellipsis first, so the fact after it and the seconds stay visible; it is spoken whole. Name a model once at most. |
| `WaitIndicator`, `secondsText` | `seconds`, `format?` | Seconds waited as a plain number ("47 seconds"). Not announced each second. |
| `WaitChoice` | `stage`, `claimAvailable`, `onKeepWaiting`, `onLeave`, `onClaim?`, `labels?`, `compact?` | The two controls a long wait ends in. Hold'em passes `claimAvailable={false}`. `compact` in the footer of a fit screen. |
| `WakingState` | `phase`, `title`, `seconds?`, `serverLine?`, `actions?` | Between "Play <Game>" and the first position: waking, joined, failed. |
| `OfflineRibbon` | `children`, `action?` | Offline, reconnecting or signed out, across the top. |

### Result and share

| Component | Props | Use it for |
| --- | --- | --- |
| `ResultBlock` | `outcome`, `sentence`, `ending?`, `children?`, `primary`, `secondary?`, `copies?`, `copiedFormat?`, `lang?` | The end of a game: the sentence, how it ended, the actions, then `children`, the game's slot (final board, count, series score), so "Play <Game>" is on screen at 320/200%. The sentence breaks a word only when it is wider than the line. Its size stops growing at 14% of the block's width (at 200% text on a 320 px phone, about 45 px instead of 60), so a ten-letter word fits; where the line still holds only a few characters, longer words break at a hyphen, using `lang` (default `en-GB`). |
| `CopyActions` | `copies` | Copy rows (PGN, FEN, SGF). |
| `ShareImageFrame` | `gameName`, `outcome`, `sentence`, `players`, `date`, `board?`, `boardShape?`, `quote?`, `wordmark?`, `theme`, `detail?`, `handle?`, `foot?` | A fixed 4:5 frame the host rasterises. It scales as a whole: give it a width and its type follows its own width (container units: 16 px at 358 px wide), never the phone's text size, so it looks the same at any size. Games need no share-scaling CSS of their own. Win, loss and draw variants. Quote is marked as reasoning: two lines at most and the speaker one line, each ending in an ellipsis, so a long quote never squeezes the surface; with `boardShape` the surface keeps at least a third of the image. `detail` sits under the players line (several players' counts, a series score). `boardShape="square"` sizes the board child to fit the frame's free height as well as its width; `"fill"` gives a table or duel the whole free box; unset lets the child size itself (every game passes a shape). `handle` is a line under the caption; `foot` a line at the bottom. Prefer `ShareCard`. |

### Replay

| Component | Props | Use it for |
| --- | --- | --- |
| `ReplayControls` | `onFirst`, `onPrevious`, `onNext`, `onLast`, `onTogglePlay?`, `atStart`, `atEnd`, `unit`, `compact?` | Step controls. Put them in `AppShell footer` (thumb reach); `compact` inside `ReplayFooter`. |
| `ReplayFooter` | `strip?`, `controls`, `view?`, `share?` | The compact replay footer: the strip, then transport, view switch and share control in one row where the line holds 24 characters of body text (390 px at 100%), else two rows: transport, then the view switch and share. Never three. |
| `PositionStrip` | `count`, `index`, `words`, `onSeek`, `valueText`, `label` | Scrubber over a strip: tall marks where a model spoke. No legend. |
| `ReasoningPanel` | `kind` (`words`, `none`, `person`, `start`), `speaker?`, `words?`, `unit`, `action?`, `fit?`, `onMore?`, `moreLabel?` | The model's own words, scrolling inside a faded edge. `none` always prints `noReasoningLine(unit)`. `fit`: takes the height under the board and never less than two lines of words plus the "more" cue; the speaker line is dropped (the step header names who spoke). Without words (`none`, `person`, `start`) its line and one `action` link are a step smaller and take only their own height, so both stay above the fold. `onMore` draws the cue, "Read the rest", on the fade; pass it when the words run past two lines. |
| `NamedToken` | `children` | A square, point or card the model named, underlined. |
| `ReplayStepHeader` | `label`, `who`, `position?` | Notation, mover, place in the game. Inside `AppShell fit` it is one line: the mover's name gives way to an ellipsis first; the notation only when it alone is wider than the line. |
| `NotationList` | `items`, `getKey`, `renderRow`, `columns`, `label`, `emptyLine`, `maxRows?` | The record: chess pairs (`3.5em 1fr 1fr`), Go points (`3.5em 1fr`), RPS rounds, Hold'em streets. The game supplies the row renderer. Scrolls past `maxRows` (240 half-moves is fine). |
| `NotationCell` | `current`, `next`, `pending`, `hasWords`, `label`, `onSelect`, `kind`, `className?`, `span?` | One cell; `pending` is the open cell while the model is to move. `span` covers that many grid columns (a street name across a row); `className` adds the game's own class. |

One spoken form per step per game: use the same string for `PositionStrip valueText`, `NotationCell label` and the replay header.

### Sign-in

| Component | Props | Use it for |
| --- | --- | --- |
| `ProviderButton` | `provider`, `label`, `onPress`, `busy` | Google, GitHub, Apple, email. Text only. |
| `EmailStep` | `label`, `value`, `onChange`, `error?`, `submitLabel`, `onSubmit` | Email field and button. |
| `CodeEntry` | `label`, `value`, `onChange`, `onComplete?`, `length`, `error?`, `action?` | Six-digit code (email or authenticator), one real input with `one-time-code` autofill. |
| `DisplayNameStep` | `label`, `value`, `onChange`, `onShuffle?`, `error?`, `submitLabel?`, `onSubmit`, `showSubmit?` | The name other people see. `showSubmit={false}` drops its own button when the host puts the continue control elsewhere; Enter still calls `onSubmit`. |
| `VisibilityChoice` | `value` (or `null`), `onChange`, `options?`, `error?` | "Who can see your games": Everyone, Followers, Only you. Never preset; the error appears only after the person tries to continue. |
| `LegalLine` | `children` | The legal line at sign-in. |

### Settings and rules

| Component | Props | Use it for |
| --- | --- | --- |
| `SettingsRow` | `label`, `value?`, `onPress`/`href`, `external`, `tone` | A settings entry on the ruled row. |
| `SwitchRow`, `SoundSwitch` | `label`, `checked`, `onChange` | Sound, haptics, coordinates. `role="switch"`. |
| `ThemePicker` | `value`, `onChange` | "Match my phone" and the six themes with swatches. |
| `NotificationsRow` | `state` (`not-asked`, `on`, `off`), `onOpenPhoneSettings?` | Notifications as a state and the one control that changes it. |
| `AccountDetails` | `title?`, `details` | Name, email, sign-in methods. |
| `SignOutRow`, `DeleteRequestLink` | `onSignOut`; `href` | Sign out; the delete-request form in the browser. The app deletes nothing. |
| `RulesList` | `rules: { term, line }[]` | The rules page: rules only, one line each. |
| `RULE_TERMS`, `ruleTerm(term)`, `RuleTermKey` | | Shared terms come from `RULE_TERMS`. A term only one game has goes through `ruleTerm`, which writes it the same way ("captures" gives "Captures."), so a game's own terms sit next to the shared ones consistently: `{ term: ruleTerm("Captures"), line: "..." }`. |

### Shared copy (`src/apps/kit/copy.ts`)

Every line more than one game says, said one way. Chess wording is the reference where chess had a line. Import these; do not retype them. `tests/apps-copy.test.tsx` checks that every constant passes the copy rules and that every one-line constant (`ONE_LINE_COPY`) is one sentence.

| Concept | Constant | Wording |
| --- | --- | --- |
| Game names, app name, primary action | `APP_GAME_NAMES`, `appName(game)`, `playLabel(game)` | "Chess", "eSlams Chess", "Play Chess" |
| Step in spoken text | `stepText(unit, n)` | "move 12" (digits, never "move twelve") |
| Legal line at sign-in | `LEGAL_LINE_PARTS`, `LEGAL_LINE_TEXT`, `SignInLegalLine` | "Going on means you accept the Terms and the Privacy notice." **Needs Legal confirmation before release.** |
| Sign-in labels | `SIGN_IN_COPY` | "I already have an account", "Sign in", "Email", "Send me a code", "Continue with Google/GitHub/Apple", "Enter the code", "Two-factor code", "Code from your email", "Code from your authenticator app", "Send a new code", "Use a different email", "Use a recovery code", "Your account", "Your handle", "Another handle", "Bio", "Location", "optional", "Save and go on" |
| Sign-in errors | `SIGN_IN_ERRORS`, `providerFailedLine(p)`, `resendInLabel(s)` | "That does not look like an email address.", "Too many tries for now.", "That code is wrong or has run out.", "That code did not match.", "That handle is taken.", "Choose who can see your games.", "Google sign-in did not finish.", "Send another in 42 seconds" |
| Replace the open game | `replaceGameConfirm(opponent, progress)` | "Close your game against Atlas 2 at move 7?" / "Close it and start a new one" / "Go back to that game". The question names what closes, so no `consequence`. |
| Resign (every game, a series included) | `RESIGN_CONFIRM` | "Resign this game?" / "Resign" / "Keep playing" |
| Notification ask | `NOTIFICATION_ASK` | "Want to know when it is your move?" / "Allow notifications" / "Not now" |
| Waking | `WAKING_COPY`, `joinedLine(name or names)` | "Setting up the game.", "Atlas 2 has joined.", "Atlas 2, Orion and Lyra have joined." (several opponents), "The game would not start.", "Try again", "Read your last game instead", "Cancel" |
| Connection and session | `CONNECTION_LINES`, `CONNECTION_ACTIONS`, `unconfirmedLine(unit)`, `sendingLine(unit)` | "No connection.", "Reconnecting.", "You have been signed out.", "This game changed on another device.", "Your last move was not confirmed.", "Sending your move.", "Try again", "Sign in", "Send it again". Never "match". |
| Results and replays | `ENDED_BY_YOU`, `REPLAY_NOT_READY_LINE`, `READ_REPLAY_LABEL`, `REPLAY_SHEET_TITLE`, `REPLAY_SHARE_LABEL`, `REASONING_MORE_LABEL`, `noReasoningLine(unit)`, `copiedLine(format)` | "You ended it.", "The replay is not ready yet.", "Read the replay", "This game", "Share or copy", "Read the rest", "No reasoning recorded for this move.", "PGN copied." |
| Share | `SHARE_TITLE`, `SHARE_LABEL`, `SHARE_REPLAY_LINE`, `shareSentence(outcome, handle, opponent)` | "Share", "Replay on eslams.com", "brisk-bishop-204 beat Atlas 2.", "brisk-bishop-204 and Atlas 2 drew.", and for a shared pot (`"split"`) "brisk-bishop-204 and Atlas 2 split the pot." (the image leaves the app: never "You") |
| Notifications | `NOTIFICATIONS_COPY`, `NOTIFICATION_STATE_LABELS` | "Notifications", "It is your move", "A replay is ready", "A game is about to close", "Recent", "Nothing to show.", "Open phone settings"; "Not asked yet", "On", "Off" |
| Rules page terms | `RULE_TERMS`, `SHARED_RULE_LINES` | "The game.", "Endings.", "Move limit." (the platform cap; never "Move cap" or "Length." for it), "Length." (series length), "Score.", "Resigning.", "Long waits.", "Closing.", "One game.", "Not here.", "Reasoning."; lines "Resigning loses the game.", "Starting another game closes the one you have.", "Shown in the replay, after the game." Games write their own other lines, one sentence each. |

### Shared screens (`src/apps/kit/compositions.tsx`)

Composed once from kit parts; each takes the game's name and slots and returns a whole `AppShell` (pass `className` for the game's class). All on the kit wall with their states.

| Screen | Props (main) | Notes |
| --- | --- | --- |
| `WelcomeScreen` | `gameName`, `surface?`, `surfaceRatio?`, `facts?` (`primary`, `secondary?`, `date?`, strings only), `offline?`, `onPlay`, `onHaveAccount`, `termsHref`, `privacyHref` | "eSlams <Game>", the surface, Play, "I already have an account", the legal line. No reasoning slot: a welcome never shows a model's words. Small-screen layout (`AppShell fit`): Play alone in the footer; the surface, facts, the account link and the legal line in the body, which scrolls. The name (never truncated), the surface and Play are on screen together at 320/200%. With `surfaceRatio` the surface also shrinks to fit (never below 40% of the body); without it, it keeps its own size at the top. |
| `SignInMethodsScreen` | `providers?` (Apple on iPhone only), `email`, `error?` (`email`, `too-many`, `provider`), `failedProvider?`, handlers | Email first, then providers. |
| `SignInCodeScreen` | `mode` (`email`, `authenticator`), `code`, `email?`, `error?` (`true`, `"too-many"`), `resendIn?`, handlers | |
| `AccountSetupScreen` | `handle`, `handleError?`, `visibility` (never preset), `visibilityError?`, `extra?` (bio, location), `onSave` | Handle with "Another handle", then "Who can see your games", then "Save and go on" in the footer. |
| `NotificationsScreen` | `state`, `preferences?`, `items?`, `tabs?`, handlers | State row, three switches while on, recent lines or "Nothing to show." |
| `NotificationAskSheet` | `open?`, `inline?`, `onAllow`, `onNotNow` | The ask as a confirm. |
| `WakingScreen` | `phase`, `opponentName`, `opponentNames?`, `subtitle?`, `seconds?`, `serverLine?`, `hasLastGame?`, `surface?`, `players?`, handlers | `opponentName` is the title; `opponentNames` (several opponents) makes the joined line plural. |
| `ConnectionRibbon`, `ConnectionStatus`, `ConnectionAction`, `connectionLine(state, unit?)` | `state` (`offline`, `reconnecting`, `signed-out`, `changed`, `unconfirmed`), `unit?`, `secondary?`, handlers | The state set. Ribbon across the top, or the status line in `footerStatus` with its one control in the footer. A server line goes in `secondary`, verbatim; fixture server text is labelled as sample. |
| `ShareCard`, `ShareScreen` | `gameName`, `outcome`, `sentence`, `detail`, `date`, `surface?`, `surfaceShape?`, `quote?`, `handle?`, `isPublic`, `extra?`, `theme?` | Win, loss, draw (a split pot is a draw image with the `"split"` sentence); public (with "Replay on eslams.com") or not; handle line; head "eSlams <Game>"; the quote clamped as in `ShareImageFrame`. `ShareScreen` shows the image as large as the body allows in width and height (`.app-share-preview`), so it never scrolls under the Share button. `ShareCard` inside a `FitSurface ratio={0.8}` does the same. |

### Small-screen play and replay (required in every game)

At 320 x 568 with 200% text a scrolling body pushes the status under the footer and the model's words below the fold. Every play and replay screen uses this pattern instead:

1. `AppShell fit`. The body becomes the size reference (a size container, `app-body`; it needs the definite height `AppShell` gets by filling its parent) and stops relying on scroll (it still scrolls if even the smallest board cannot fit).
2. The board or surface in `PlayArea fit` (play) or `FitSurface` (replay), with `ratio` for a surface that is not square. It starts at the full width and shrinks, centred, to the height left after the bars, header and words; never below `--app-surface-min` (5.5rem) and never below 40% of the body's height (`--app-fit-floor`, set on the fit body). Your board must fill its box's width (`width: 100%`) and keep its own aspect ratio; do not give it a fixed height.
3. The changing fact goes in `footerStatus` (a `StatusLine` or `ConnectionStatus`), never in the body. Footer controls are compact: `WaitChoice compact`, and a confirm bar (Place, Cancel) as `ActionRow compact` in the footer, never an overlay on the board.
4. Replay: `FitSurface`, then `ReplayStepHeader`, then `ReasoningPanel fit` (with `onMore` when the words run past two lines), and `ReplayFooter` with `ReplayControls compact`, the `ViewSwitch` and the share `IconButton` (label `REPLAY_SHARE_LABEL`). Keep the replay top bar to the opponent's name and the date; the result goes on the record view, not in the subtitle.
5. The fit chrome is compact: the top bar is one row with a one-line title (truncated, spoken whole), the step header one line (the mover's name gives way; under 12 characters of body text per line the place in the game is spoken only, the strip shows it), name bars two lines of name at most (one under 12 characters), the status two lines at most with a leading model name in `StatusLine who` so the fact and the seconds are never the part cut, and `ReplayFooter` two rows at most.
6. The guarantee at 320 x 568 with 200% text: the surface gets at least 40% of the body's height. With the kit's chrome that is 136 px of a 339 px body in play and 130 px of a 326 px body in replay (a 9 x 9 Go board at about 14 px a line), never less than 5.5rem (88 px). A game that adds rows of its own under the surface (a names row, a totals row) takes them from the words, not from the surface: if the body then scrolls, the extra row is the game's to shrink. Rock Paper Scissors puts its names row inside the surface; Go's moves view puts the result line in the moves' own scroller. A wide, short surface whose width already limits it (Hold'em's board row, ratio 4) may set `--app-fit-floor: 0px` on its `FitSurface`, so the floor adds no empty space under it.
7. Check the kit wall's `play`, `connection` and `replay` samples at 320/200%: board, status (play) and the first two lines of words plus "Read the rest" (replay) are on screen without scrolling.

### Cards

The kit has no card component. Hold'em's `SUIT_PATHS` and `SuitMark` in `src/apps/holdem/cards.tsx` are the vector suit set for any app that draws suits: import from there rather than drawing new ones. It stays in the Hold'em folder until promoted by agreement.

### Motion, haptics, sound, copy rules

- `APP_MOTION` (ms): move 220, reveal 300, sheet 240, result 520, pending 1200. CSS: `--app-motion-*`, all zero under `prefers-reduced-motion` or `AppShell reducedMotion`. `motionDuration(token, reduced)`.
- Shared transitions (`APP_TRANSITIONS`): `app-fade-in`, `app-sheet-rise`, `app-reveal` (simultaneous reveal), `app-settle` (result), `app-pending` (open cell).
- `AppHaptic`: exactly `"move-landed" | "turn-after-wait" | "result"`. No other haptics, no confetti.
- `AppSoundCue<Extra>`: `"move" | "start" | "win" | "loss" | "draw"` plus a game's own (`AppSoundCue<"capture" | "check">`). Types only; no audio ships. `AppFeedback` is the host callback pair.
- `BANNED_WORDS`, `DENIED_LINES`, `findCopyViolations(text)`, `findMarkupViolations(html)`, `collectCopy(html)`: the copy rules as code. Use them in game tests.

## Tokens

Set on `.app-theme-<name>` (and `:root`, which defaults to Classic Light). `.app-theme-system` follows the phone. Values per theme:

| Token | Classic Light | Classic Dark | Neon | Club | Arcade | Midnight |
| --- | --- | --- | --- | --- | --- | --- |
| `--app-paper` | `#F3F4EF` | `#12171D` | `#0B0B0E` | `#152B1D` | `#FFD93B` | `#0C1226` |
| `--app-paper-2` | `#E6E9E0` | `#1C232B` | `#17171D` | `#1E3A28` | `#FFC61A` | `#141C38` |
| `--app-wall` | `#D6DAD1` | `#07090C` | `#000000` | `#0B1A11` | `#EFBB00` | `#060914` |
| `--app-ink` | `#16202B` | `#E9ECE6` | `#F4F4F6` | `#F2EAD7` | `#1B1035` | `#E7EBF8` |
| `--app-ink-2` | `#4A5562` | `#A3ADB5` | `#A8A8B6` | `#B7C2A6` | `#45366E` | `#A0AACB` |
| `--app-rule` | `#C3C9BE` | `#303A44` | `#30303C` | `#3B5C45` | `#1B1035` | `#2B3660` |
| `--app-accent` | `#C2301C` | `#FF6A4D` | `#C8FF3A` | `#D8A23F` | `#1B1035` | `#9DBBFF` |
| `--app-on-accent` | `#FFFFFF` | `#1B0A05` | `#0B0B0E` | `#1C1404` | `#FFD93B` | `#0A1024` |
| `--app-mark` | `#A92A18` | `#FF8266` | `#C8FF3A` | `#E4B65E` | `#A3122C` | `#AFC8FF` |
| `--app-square-light` | `#E9EBDD` | `#AEB8AA` | `#474757` | `#E7D4AA` | `#FFF7CF` | `#B3BEDD` |
| `--app-square-dark` | `#8FA38D` | `#62786B` | `#24242E` | `#A0703F` | `#FF7B5C` | `#586CA6` |
| `--app-last-move` | `rgba(30,110,200,0.30)` | `rgba(110,170,255,0.42)` | `rgba(200,255,58,0.26)` | `rgba(64,160,140,0.45)` | `rgba(27,16,53,0.26)` | `rgba(255,180,84,0.42)` |
| `--app-last-move-line` | `#16202B` | `#0E1216` | `#C8FF3A` | `#2B1A0B` | `#1B1035` | `#0A1024` |
| `--app-coord` | `#16202B` | `#0E1216` | `#D9D9E2` | `#2B1A0B` | `#1B1035` | `#0A1024` |
| `--app-piece-light` | `#FCFCF8` | `#F4F5EE` | `#EFFFC9` | `#FBF5E4` | `#FFFFFF` | `#F3F5FC` |
| `--app-piece-light-line` | `#16202B` | `#0E1216` | `#0B0B0E` | `#2B1A0B` | `#1B1035` | `#0A1024` |
| `--app-piece-dark` | `#1A232D` | `#151B21` | `#FF4FB8` | `#26170B` | `#1B1035` | `#0D1328` |
| `--app-piece-dark-line` | `#16202B` | `#0E1216` | `#0B0B0E` | `#150C04` | `#1B1035` | `#0A1024` |
| `--app-piece-dark-detail` | `#C9D2C4` | `#AEB8AA` | `#0B0B0E` | `#D2AC72` | `#FFD93B` | `#B3BEDD` |
| `--app-check` | `#C2301C` | `#FF6A4D` | `#FFFFFF` | `#8E1B10` | `#A3122C` | `#FF5C7A` |
| `--app-on-check` | `#FFFFFF` | `#1B0A05` | `#0B0B0E` | `#FBF5E4` | `#FFD93B` | `#0A1024` |
| `--app-hint` | `rgba(22,32,43,0.42)` | `rgba(14,18,22,0.5)` | `rgba(244,244,246,0.55)` | `rgba(21,43,29,0.5)` | `rgba(27,16,53,0.5)` | `rgba(12,18,38,0.5)` |
| `--app-captured-light-ground` | `#4A5562` | `transparent` | `transparent` | `transparent` | `#1B1035` | `transparent` |
| `--app-captured-dark-ground` | `transparent` | `#AEB8AA` | `transparent` | `#E7D4AA` | `transparent` | `#B3BEDD` |
| `--app-radius` | `3px` | `3px` | `0px` | `2px` | `0px` | `3px` |
| `--app-button-shadow` | `none` | `none` | `none` | `none` | `4px4px0#A3122C` | `none` |
| `--app-scrim` | `rgba(0,0,0,0.5)` | `rgba(0,0,0,0.6)` | `rgba(0,0,0,0.7)` | `rgba(0,0,0,0.6)` | `rgba(27,16,53,0.55)` | `rgba(0,0,0,0.6)` |

Contrast fixes from the round-two notes, done at token level and checked by `tests/apps-kit.test.tsx` on every theme:

- Captured dark pieces on dark paper (Classic Dark, Club, Midnight) were about 1.1:1. They now sit on `--app-captured-dark-ground` (the light square colour); light pieces on light paper (Classic Light, Arcade) sit on `--app-captured-light-ground`. The test requires the piece fill itself to reach 3:1 on its ground. Use `CapturedTray`.
- The last-move tint shared the check hue in Classic Light and Classic Dark (and nearly in Club). The tint is now blue in both Classic themes and teal in Club; check stays red. Arcade check moved from ink to its own red. The test requires 40 degrees of hue between tint and check.
- Pieces on squares: fill or outline reaches 3:1 on both square colours; the last-move outline and the check ring edge reach 3:1; ink, secondary ink, mark and on-accent text reach 4.5:1.

Type tokens (all `rem` times `--app-text-scale`): `--app-text-display` 1.875, `-title` 1.375, `-status` 1.5, `-name` 1, `-body` 0.9375, `-button` 1.0625, `-small` 0.8125, `-tab` 0.875, `-notation` 0.9375, `-voice` 1.125, `-code` 1.625. Fonts: `--app-font-sans`, `--app-font-mono`, `--app-font-voice` (the voice face is for a model's own words only). `--app-tap` is the 44 px minimum target.

## Text scaling and 320 px

- Every text style uses an `--app-text-*` token or `em`. No `px` font sizes (the share image and the hidden code input are the only exceptions). The test enforces this for `kit.css`; do the same in your game sheet.
- `--app-text-scale` is the one official text-size variable: a unitless multiplier, default 1, inherited. The host sets it once at the root from the phone's setting (or `AppShell textScale`; the walls set it per frame); every `--app-text-*` token is `rem` times it. 200% text is `--app-text-scale: 2`. Everything scales: names, bars, buttons, tabs, menus, notation, reasoning. Never set it inside a screen; the share image pins it to 1.
- Responding to text size, two recipes. Prefer the first; it also covers narrow phones at normal text.
  1. Size query in characters. `.app-shell` is an inline-size container named `app-shell`, the fit body `app-body` (a size container), and `.app-replay-footer` `app-replay-footer`. Their font size is the body text size, so `em` in a container query counts characters of body text: `@container app-shell (max-width: 24em) { ... }` matches a 390 px phone at 125% text and over, a 320 px phone at 100%. The kit uses 24em (replay footer, two rows), 12em (step header place spoken only) and, on the sheet overlay, `max-height: 24em` (sheet covers the screen).
  2. Style query on the variable itself, for a rule that is only about text size: `@container style(--app-text-scale: 2) { ... }`. It matches exact values only, so list the steps your host offers (`style(--app-text-scale: 1.5) or style(--app-text-scale: 2)`). The modal sheet uses it.
- The share image is the exception: it is a picture, scaled as a whole by its width (container units), never by `--app-text-scale`.
- No fixed-height row that holds text. Use `min-height` in `em` plus padding. The test rejects `height: <n>px` in `kit.css`.
- Layouts must not clip at 320 px wide at 200% text. Rows wrap (`RuledRow` trailing drops under), `ActionRow` wraps, `TopBar` wraps. Long text wraps or scrolls (`ReasoningPanel`, `NotationList maxRows`); never cut mid-sentence without a cue.
- Boards size to the width; the body scrolls. Put the controls a thumb needs in `AppShell footer`. Play and replay screens use the small-screen pattern above (`AppShell fit`), so the board shrinks instead of pushing the status and words off screen.

## Adding a catalogue wall

The walls are wired: `catalogue/apps-<game>.tsx` renders `AppsWall` with your `screens` and fixtures, registered in `catalogue/main.tsx` under "Chess app", "Rock Paper Scissors app", "Hold'em app" and "Go app". Each state renders in the chosen light and dark themes, at 390 × 844 and 320 × 568, at 100% and 200% text. A frame that spills sideways or clips text gets a red outline and its caption counts the problems. Run `pnpm dev` and open `#apps-<game>`.

`AppsFrame` (`catalogue/apps-frame.tsx`) renders any element in one phone frame if you need a one-off.

The frame check (`catalogue/apps-frame.tsx`) marks a frame red and lists its problems in the caption and the frame's tooltip. It flags:

- anything outside the frame, and any box that hides its overflow while holding wider content (clipped sideways). A single line cut with an ellipsis (`white-space: nowrap; text-overflow: ellipsis`) is a cue, not a clip;
- text over text: the line boxes of two visible text elements, neither inside the other, overlap. It is not flagged when one of the two sits in a positioned layer above the other (a sheet, a toast, the "Read the rest" cue over faded words) and an opaque background in that layer covers the overlap. Board marks that sit on a board on purpose (coordinates in a square's corner, a label over a stone) go inside an element with `data-app-layered="true"`: it and everything inside it are left out of this check. Use it for drawn marks only, never for a layout that happens to collide;
- hidden under the footer: a body that does not scroll (`fixedBody`, or a body with nothing to scroll) holding text below its bottom edge, or text under a sticky or fixed footer inside such a body. Text inside its own scroller (reasoning, a record) is reached by scrolling that box and is not flagged;
- narrow text: a block narrower than 2ch holding a word of three or more letters (one letter per line).

The check skips visually hidden text: the kit's `.app-sr`, any absolutely positioned box clipped with `clip: rect(0 0 0 0)` or `clip-path: inset(50%)`, any 1 px box that hides its overflow, and everything inside them. Each frame carries `data-screen-id`, `data-state-id` and `data-problems`, so a script can list flags by state. Catalogue page styles do not reach inside a frame (the page `h1` rule skips `.app-theme-scope`, `.app-shell` and `.app-share`; frame and panel rules use child combinators), so a game sheet needs no heading resets.

## Adding fixtures

In `catalogue/apps-fixtures/<game>.tsx`, export `<game>Fixtures: FixtureSet`, one `screenFixtures(screen, states)` per registered screen. Use the fictional data in `catalogue/apps-fixtures/types.ts` (`SAMPLE_MODELS`, `SAMPLE_RECORDS`, `SAMPLE_DATES`, `SAMPLE_WORDS`) or your own. Never pair a real model's name with a status, a wait or a claim. Positions shown as real games must come from real, legal games. Model reasoning in fixtures goes inside `ReasoningPanel words` or another element with `data-reasoning="true"`.

## Copy rules (verbatim, binding on every string on every screen)

- No explanatory text. A screen carries only: names and titles, dates, move labels/notation, the models' own reasoning (replays only), result sentences, control labels, status that is a changing fact (whose move, the move just played, seconds waited, check), one-line errors and one-line empty states, the server's own lines verbatim, and the legal line at sign-in. No sentence that explains the product, reassures, states a policy, tells the person how to use a control, or captions what is visible. When unsure, delete and do not replace.
- Reasoning never appears while a person is playing; only in replays.
- Banned words in app copy: Arena, Battlefield, Lobby, Table, Seat, Human, bot, battle, Elo, rating, rank, leaderboard, climb, live, locked, refresh. No eval, strength, speed or cost claims. No clock. Never print how many models there are. No exclamation marks, no emoji, no em dashes (also none in docs or comments you write). Sentence case, British spelling, dry voice. Primary action label is "Play <Game>".
- Three haptics only, no confetti. Respect reduced motion.
- Text must scale: every text style uses rem/em or a scale variable so 200% text scales everything (names, bars, buttons, tabs, menus), and layouts must not clip at 320 px wide. No fixed-height rows that hold text. Long text scrolls or wraps; never cut mid-sentence without a cue.
- One ruled-row style (the "scoresheet" row) used everywhere a list of rows appears. One name for each concept, one wording per confirmation.
- Contrast: every piece/marker/captured-item must be readable on every theme's paper and board colours (compute contrast; aim >= 3:1 for graphics, 4.5:1 for text).
- No bracketed placeholders on screen. Design real fallbacks (for example a retired model, a missing maker).

`tests/apps-copy.test.tsx` renders every state of every registered screen and also fails on: reasoning markup (`data-reasoning="true"`) in any screen whose group is not `replay` or `share`; the word "match" outside reasoning (verb uses "Match my phone", "No models match." and "did not match" are allowed); and an `ErrorLine` or `EmptyLine` with more than one sentence. Known failures sit in two allow-lists in that file (`REASONING_OUTSIDE_REPLAY_ALLOWED`, `MATCH_WORD_ALLOWED`); a further test fails when a listed screen no longer fails, so remove its id when you fix it. Both lists must end empty. It also fails on banned words (whole word, any case, with simple endings, outside `data-reasoning="true"`), em dashes, exclamation marks, emoji, square-bracket placeholders, "clock", and every removed sentence in `DENIED_LINES`. It checks visible text and spoken attributes (`aria-label`, `title`, `alt`, `placeholder`, `aria-valuetext`). It cannot judge whether a new sentence explains; that is on you.

One name for each concept, already fixed in the kit: "Who can see your games" (`VISIBILITY_LABEL`) with "Everyone", "Followers", "Only you"; "<FORMAT> copied." for every copy; "No reasoning recorded for this <unit>." for a step without words; "Not played yet" for no record; "Retired" and "Unavailable" for model status; "Keep waiting", "Leave for now", "Claim the win" for waits; "Match my phone" for the system theme.

## Kit rounds after the first (all adopted)

All four games have adopted every kit round; nothing is left to tick.

- Round two: the shared copy constants, `RULE_TERMS`, the kit's shared screens (welcome, sign-in, account setup, notifications, waking, connection states, share), the small-screen pattern for play and replay, `ConfirmDialog body`, records without draws for Go.
- Round three (inside the kit): the share image scales as a whole, `WelcomeScreen surfaceRatio`, the two-line status, `ruleTerm`, `TextField`, `AppSheet closeControl`, `data-app-layered` for board marks.
- Round four (December 2026 polish): `StatusLine who` (a leading name gives way to the fact), one-line name bars on the narrowest fit body, `joinedLine` and `WakingScreen opponentNames` for several opponents, `shareSentence("split", ...)`, the share quote clamp with a surface floor of a third, the modal sheet that scrolls inside itself with a capped title, `ResultBlock` actions before the game's slot, and `--app-fit-floor: 0px` for a wide, short surface. Hold'em uses the plural joined line, the split sentence and the kit quote clamp; all four games put the model's name in `who`.

## Open for the founder

Merged from the kit and the four game pages (each game page keeps its own list with the detail).

All apps:

- Legal line wording: "Going on means you accept the Terms and the Privacy notice." (`LEGAL_LINE_TEXT`) needs Legal confirmation.
- Waking wording: the chess "Setting up the board." and "The board would not start." became "Setting up the game." and "The game would not start." so they read right for Rock Paper Scissors and Hold'em.
- Fonts. The design hotlinks IBM Plex Sans, IBM Plex Mono and Newsreader from Google Fonts. A library must not hotlink, and pachisi ships only JetBrains Mono. The kit uses `--app-font-sans` (pachisi's system stack), `--app-font-mono` (JetBrains Mono, then system mono) and `--app-font-voice` ("Newsreader" if installed, then Iowan Old Style, Charter, Georgia). Shipping Plex and Newsreader (both OFL) as app assets is a separate decision with a licence check.
- Six themes or two. All six are built; the walls show any light and dark pair.
- Visibility default. `VisibilityChoice` has no preset; the default is a privacy review decision.
- The word "rank" for cards and chess files. The copy test bans it outside reasoning until the founder rules.
- Sound loudness target and the sound set. Only the cue types exist.
- Unconfirmed platform facts stay off screens: the one-retry rule, replay timing, whether an unavailable-model, claimed or ended game counts on the record.
- The share image: the name it carries (the build uses the handle) and how long a quote may be (the image shows two lines).

Chess:

- Whether chess shows captured pieces (`CapturedTray` exists and is used).
- Whether claimed, unavailable, abandoned and ended games count on the record.
- Suggested opponents.

Rock Paper Scissors:

- The default series length (9 is drawn).
- Which side seals first.
- Whether leaving keeps a series open.
- Whether a resigned or claimed series gets a replay.
- A model on the same pick every round: shown, not explained.
- GPT-5 Mini's recorded words in the public sample read as if it saw the other pick; kept off every screen.
- Whether the welcome, the one-round replay and its share image may show a real round beside the person.
- Hiding the pick words in the picker at narrow widths with large text.
- The game term "Picks." on the rules page.

Hold'em:

- The words replacing "Table" and "Seat". The build uses "Players" and the order number.
- Which position the person plays.
- A model that fails: today no result; folding it and playing on is designed as a second state.
- The next-hand control between hands in a series.
- Whether a raiser acting again after the others answer is intended platform behaviour.
- A call that takes every chip, offered once as "Call 9".
- What happens at the 32-action cap.
- Whether leaving after a long wait keeps the game open.
- Legal and Compliance review before any store submission.

Go:

- Whether the count shows at the ending pass.
- Letter coordinates in a model's words.
- Whether passes count toward the 180-move limit.
- Whether a model can resign.
- Model unavailable and seven-day closing in Go; whether a claimed or ended game counts on the record.
- Whether the final score can be read after the game.
- Komi on the play screen.
- Stone and capture sounds.
