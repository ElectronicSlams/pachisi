# eSlams Go

The Go app: one person against one language model on a 9x9 board, then the replay with the model's own words. Built on the kit in `src/apps/kit/` (see `docs/apps.md`). Source in `src/apps/go/`, styles in `styles/apps/go.css`, fixtures in `catalogue/apps-fixtures/go.tsx` (with `go-sample.ts`), stones in `assets/apps/go/`, tests in `tests/apps-go.test.tsx`.

## Direction

Same direction as chess: ruled paper, one ink, the mono for notation and the serif only for a model's words. The Go surface is its own: Go's scoresheet is the printed game record (kifu), so the board is drawn as a printed diagram, ink lines on the theme's light square, and the replay's second view, Moves, is a numbered-stone diagram with the move list. Three marks carry the game without sentences:

- **The count.** A small square in a side's stone colour on every empty point that counts for it; a cross on every empty point that counts for nobody. Stones are never marked, because every stone on the board counts for its owner. The count table (stones, territory, komi, score, nobody) appears on the result (with a Count or Stones switch) and on the replay's Moves view at the end; the last replay step shows the board marks and the three totals on one line. Never during play.
- **Refused points.** On the person's turn every empty point the rules refuse carries a small cross before it is tapped. Tapping one draws a dashed ring and a firm cross, and the status line names the point and the reason: "E5: Occupied", "C2: No liberties", "C8: Repeats a position". Place stays disabled.
- **Passes.** A pass is a "Passed" chip on that side's name bar, the status line "GPT-4.1 passed.", a "Pass" cell in the moves, and, when one more pass ends the game, the control itself reads "Pass and end the game".

## Answers to the brief's questions (E6)

1. **Placing without mis-taps.** At 320 px wide a point is about 34 px. A tap puts a faint stone and a ring on the point and replaces the footer row with "Cancel" and "Place at D5" on one compact row (thumb reach, never over the board). Tapping elsewhere moves it. Nothing is sent until "Place at". A setting, "Confirm each stone", turns this off for one-tap play, as OGS lets players choose. Magnification was rejected: the confirm costs one tap and shows the coordinate in words.
2. **Not losing a won game to dead stones.** Before: the rules page says it in one line. At the pass: the pass that ends the game asks "Pass and end the game?" with two buttons in the footer, the board in full view; no count and no totals mid-game (founder question below). After: the count table and the overlay on the result and in the replay.
3. **A count to believe.** The overlay plus a table whose rows add up (27 + 0 = 27; 26 + 0 + 6.5 = 32.5; 28 nobody; 27 + 26 + 28 = 81).
4. **Words against the board.** Points a model names are underlined in its words and dashed on the board; a named point other than the move just played is also listed under the step as written and as the board's coordinate ("45 → A4"). Only forms proven on the sample are read (see "Points in a model's words"), so the replay never shows a mismatch the model did not make.
5. **Strong players and beginners.** Nothing claims strength. The Moves view, SGF copy and the count serve a strong player; the refused-point crosses and the count serve a beginner.
6. **9x9.** Owned: the board is the app; the rules page says "Go on a 9 by 9 board". No mention of other sizes on any screen.
7. **A first game.** The empty board with star points, Black first, the refused crosses, the pass label and the rules page.
8. **What to share.** The final board with the count, or a moment: a position with the model's words and the points it named.

## Components (all exported from `src/apps/go/index.ts`)

| Component | Props | Notes |
| --- | --- | --- |
| `GoStone` | `colour`, `size` (`board`, `small`), `ghost?` | Original flat stone (`STONE_GEOMETRY`), colours from `--app-piece-*`. |
| `GoBoard` | `board`, `last?`, `removed?`, `chosen?`, `refused?`, `named?`, `area?`, `numbers?`, `coordinates?`, `dim?`, `interactive?`, `labelPoints?`, `label`, `onPoint?` | Controlled 9x9 board, square with or without coordinates, so it fills a `FitSurface` box exactly. One SVG for lines and star points under a 9 by 9 grid of points. Points are buttons only on the person's turn, with roving focus and arrow keys. Every point is spoken: `pointLabel` ("A4, white stone, last move", "C2, empty, not allowed, no liberties", "D4, empty, counts for nobody"). |
| `GoMoveList` | `moves`, `current?`, `pending?`, `next?`, `words?`, `onSelect?`, `window?`, `maxRows?`, `label?` | The kit `NotationList` and `NotationCell` in three columns (number, Black, White, each with its stone); columns never narrower than 6ch. |
| `goNameBar`, `CapturesRow` | | Name bar props: colour, captures (one stone of the captured colour on the kit's captured ground, then the count) and "Passed", on the name line. |
| `GoCountTable`, `GoTotals` | `count` | The count table (stacks at large text); the three totals on one line for the last replay step. |
| `GoStepHeader`, `GoWords`, `GoNamedLine`, `splitWords`, `namedPoints`, `rowColumnPoint`, `ROW_COLUMN_BASE` | | Replay step "12 A4" (kit `ReplayStepHeader`, spoken in the one form); the words with named points in `NamedToken`; the named-points line. |
| `areaOf`, `moveNumbers`, `GoTabs` | | Board props for the count overlay and the numbered moves; the three tabs. |

Everything else is the kit: `WelcomeScreen`, `SignInMethodsScreen`, `SignInCodeScreen`, `AccountSetupScreen` (bio and location in `extra`), `WakingScreen`, `NotificationsScreen`, `NotificationAskSheet`, `ConnectionRibbon`, `ConnectionStatus`, `ConnectionAction`, `ShareCard`, `SearchField`, `ViewSwitch`, `ReplayFooter`, `FitSurface`, `PlayArea fit`, `ReasoningPanel fit`, and the copy constants.

Rules (`rules.ts`): `play`, `refusalAt`, `refusals`, `replay`, `count`, `chainAt`, `pointName`, `pointFromName`, `toSgf`, `GO_KOMI`, `GO_MOVE_CAP`, `STAR_POINTS`. Words (`copy.ts`): `GO_ENDINGS` (seven endings), `GO_RULES` (sixteen lines, shared terms from `RULE_TERMS`), `GO_WAIT`, `waitStage`, `moveSpoken`, `moveText`, `REFUSAL_LABELS`, `endingLine`.

## Screens and states (16 screens, 123 states)

| Screen (`id`) | States |
| --- | --- |
| `welcome` | 2 (board and facts only, no words) |
| `sign-in` | 6 |
| `sign-in-code` | 5 |
| `setup` | 4 |
| `home` | 9 (never played, has played, your move, model's move, model passed, offline, offline without a game, replace confirm, long name) |
| `opponents` | 6 |
| `model` | 6 |
| `waking` | 5 |
| `play` | 30 (empty board, turn, chosen, occupied, no liberties, superko, coordinates off, captured, sending, four waits, model opens, model passed, pass confirm, ending-pass confirm, you passed, viewing, moves, reconnecting, offline, changed, unconfirmed, signed out, over, menu, SGF copied, resign, long name) |
| `result` | 12 (lost and won by count, stones-only view, move limit won and lost, resignation, win claimed, ended by you, replay pending, notification ask, SGF copied, long name) |
| `replay` | 18 (start, a point number, your move, row and column counted from 0, capture, long words, model's pass, last step with and without the count, playing White, moves view mid-game and at the end, playing, sheet, SGF copied, coordinates off, no words, a stretch without words) |
| `games` | 4 |
| `settings` | 5 |
| `notifications` | 4 |
| `rules` | 1 |
| `share` | 6 (win with the count, loss, win not public, a moment with words, dark image, long names) |

Play and replay use the kit's small-screen pattern: `AppShell fit`, the board in `PlayArea fit` or `FitSurface`, the status in `footerStatus`, compact footer bars (Place and Cancel, the pass confirm, the waits, the connection control), and in replay `ReplayStepHeader`, `ReasoningPanel fit` with "Read the rest", and `ReplayFooter`. The model's name in a status ("GPT-4.1 is thinking.", "GPT-4.1 passed.") is `StatusLine who`, so a long name gives way before the fact and the seconds. The replay's Moves view is the numbered board, then one scroller holding the move list, the count at the end and the result line, so two rows of moves show at 320 by 568 and 200% text. The play footer is Moves, the game menu and Pass on one row; stepping back and forward is in the viewing state, reached from Moves. Home with a game in progress uses the same pattern: the board in a `FitSurface`, the status in `footerStatus`, and Continue and Start a different game in a compact row. The share screen previews the kit share image whole in a `FitSurface` (4:5), its text scaled with the image.

Past-games rows say how a game ended and the move ("Two passes, move 57"), never the margin: the final area is session state only. The result screen and the last replay step work the count out from the final board with the same rule. Records carry no draws: Go cannot draw.

## Coordinates and the spoken form

One convention: column letters A to J without I from the left, row numbers 1 to 9 from the bottom (as Go players write them and as the sample's own text does). Point 0 is A9, point 40 is E5, point 80 is J1. The one spoken form of a move: "Move 12, White, A4", "Move 56, White, pass", with ", has reasoning" in replays when the model's words are on it. The strip, the move cells and the replay header use the same string. Visible notation is "12 A4" or "56 Pass". Coordinates show or hide from Settings, the game menu and the replay sheet.

**Board-bound text (an exception to text scaling).** The coordinate letters and numbers round the board (`min(--app-text-small, 4.2cqw, 4.2cqh)` of the fitted box) and the move numbers on stones in the Moves view (`3.7cqi`) size with the board, not with the text scale: at 200% they would no longer fit beside the points they label. The same information is always in scaled text elsewhere: every point is spoken with its coordinate (`pointLabel`, including "move 12" on numbered stones), the status line names the last move and any refused point ("GPT-4.1 played A4.", "E5: Occupied"), the step header names the step ("12 A4"), the confirm names the point ("Place at D5"), and the Moves list gives every move in scaled text.

## Points in a model's words

Two forms are read and marked; each is proven against every sample move in `tests/apps-go.test.tsx`:

- A point number after "at", "point" or "position", or alone in brackets ("(0)"): the platform's numbers. Every one in the sample is the move played.
- The platform's label "row R, column C", counted from 0 at the top left (`ROW_COLUMN_BASE`). Every sample move whose words give both a point number and a row and column agrees with base 0 ("52 (row 5, column 7)", "66 (row 7, column 3)", "30 (row 3, column 3)"). Had any contradicted it, no row and column text would be read at all.

Not read, so never marked: letter coordinates (the sample contradicts every reading: "45 (E6)" where 45 is A4, "60 (G7)" where 60 is G3 counted from the bottom, G7 from the top), pairs such as "(3,4)" (order not proven), and "Move 64" (a move number).

## Tokens

No new tokens. The board ground is `--app-square-light`, lines and star points `--app-coord`, stones `--app-piece-dark`/`-line` and `--app-piece-light`/`-line`, the last-move ring and move numbers `--app-piece-dark-detail` on black and `--app-piece-light-line` on white, named points and the chosen ring `--app-last-move-line`, refused crosses (smaller and thinner than the nobody cross; the two never show together) `--app-coord`, captured rings `--app-hint`, the pass chip `--app-mark`. `tests/apps-go.test.tsx` checks each pair at 3:1 (graphics) or 4.5:1 (text) in all six themes.

## Facts relied on (brief Part E, Exists)

9x9 only; Black moves first; komi 6.5 to White; area scoring with nothing removed; positional superko; suicide refused unless it captures; pass always available; two passes, resignation or 180 moves end the game; points 0 to 80 along rows from the top left; captures per side and the legal points each turn; wait states at 10, 30 and 120 seconds with Claim the win; reasoning per move, replay only; one game in progress per account.

## Data check

`tests/apps-go.test.tsx` replays the sample game (game 818a6e86, 57 moves) with the app's rules and matches all 57 boards and capture counts the platform recorded, the two captures (G5 by Black at move 37, C2 by White at move 46), the two passes, and the final count: Black 27, White 26 + 6.5 = 32.5, 28 points for nobody, White by 5.5, as the platform's result says. Every play, replay, result, home, welcome and share fixture is checked against those positions, including every refused point (suicide points from move 23 on). Every point a model's words name, as the app reads them, is the move it played. No fixture record carries a draw. No ko arises in the sample, so the superko state uses an eight-move constructed sequence against a fictional model, checked by the same engine.

## Open for the founder

- **The count at the ending pass.** The confirm of the pass that ends the game is now the question and two buttons only ("Pass and end the game?", "Keep playing"), in the footer with the board in full view. The count and totals show on the result and at the last replay step. Showing the count before the last pass would help a player notice a stone left in their area, but reads as a score during play. Decide whether it comes back.
- **Letter coordinates in a model's words.** The sample's models write letters both ways ("60 (G7)" counts rows from the top; "45 (E6)" fits no reading). They are not marked. Confirm whether the platform prompt gives the models a letter convention.
- **Move limit.** Do passes count toward the 180 moves?
- **Model resignation.** Can a model resign in Go? Not drawn.
- **Unconfirmed endings kept off screens:** model unavailable (the one-retry rule is chess's), a game closed after seven days idle. Whether a claimed win or an ended game counts on the record (no record row is shown for them).
- **Final score after the game.** Unconfirmed whether it can be read later; the app works it out from the final board.
- **Komi on the play screen.** Komi left the name bars to keep the board large at 200% text; it is on the waking screen, the home setup rows, the rules and the count.
- **Sound.** Stone and capture cues do not exist; only the cue types.
