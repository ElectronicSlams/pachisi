# eSlams Chess

The Chess app: one person against one language model, one game at a time. Built on the kit in `src/apps/kit/` (see `docs/apps.md`). Source in `src/apps/chess/`, styles in `styles/apps/chess.css`, fixtures in `catalogue/apps-fixtures/chess.tsx` (with `chess-sample-games.ts` and `chess-rules.ts`), pieces in `assets/apps/chess/`, tests in `tests/apps-chess.test.tsx`.

## Direction

The export's scoresheet carries the game: numbered rows of White and Black moves, the open cell pulsing while the model thinks, the next cell underlined when it is your move. Squares the model named in its words are dashed on the replay board and underlined in the words. Captured pieces sit under each name bar on their own ground so both colours read on dark paper. Status lines state facts only.

## Components (all exported from `src/apps/chess/index.ts`)

| Component | Props | Notes |
| --- | --- | --- |
| `ChessPiece` | `kind`, `colour`, `size` (`board`, `small`, `large`), `className?`, `style?` | Vector silhouettes from the export (`CHESS_PIECE_PATHS`, 48 grid). The outline is heavier at `small` so pieces read at 18 px. Fills and lines come from `--app-piece-*`. |
| `ChessBoard` | `placement`, `orientation`, `last?`, `check?`, `selected?`, `targets?`, `lifted?`, `over?`, `named?`, `coordinates?`, `dim?`, `interactive?`, `labelSquares?`, `label`, `onSquare?`, `onDragStart?`, `onDragOver?`, `onDrop?` | Own board, see below. Fills its box's width and keeps a square, so it works inside `FitSurface` and `PlayArea fit`. Roving focus with arrow keys; tap or drag. |
| `ChessMoveList` | `sans`, `current?`, `pending?`, `next?`, `words?`, `onSelect?`, `window?`, `maxRows?`, `label?` | The kit `NotationList` and `NotationCell` in three columns ("Moves"). The number column is sized in `ch` from the longest move number, so "10." never wraps. |
| `CapturedRow`, `chessNameBar` | | Captured pieces sorted by value in the kit `CapturedTray` (`size="sm"` past six pieces; it wraps); the name bar props for the kit `NameBar`. |
| `PromotionSheet` | `colour`, `focus?`, `onChoose`, `onCancel`, `inline?` | Four plain buttons (one press plays); tiles and columns in `em`, two by two at large text. "Put the pawn back" appears once: as a link on the wall, as the sheet's close control in the app. |
| `ChessStepHeader`, `ChessWords` | | Replay step "2... c5" with the one spoken form; the model's words with named squares wrapped in `NamedToken`. |
| `ChessOptionalField`, `ChessTabs` | | The optional bio and location fields on the setup page (the kit has no plain text field); the Play, Games and Settings tabs. |

Shared screens come from the kit: `WelcomeScreen`, `SignInMethodsScreen`, `SignInCodeScreen`, `AccountSetupScreen`, `WakingScreen`, `NotificationsScreen`, `NotificationAskSheet`, `ConnectionStatus`, `ConnectionAction`, `ConnectionRibbon` and `ShareScreen`. Shared words come from `src/apps/kit/copy.ts`.

Words and facts (`copy.ts`): `CHESS_ENDINGS` (twelve endings, each with its sentence, how line and whether the record row shows), `CHESS_RULES` (ten lines, shared terms from `RULE_TERMS`), `CHESS_WAIT`, `waitStage`, `CHESS_MOVE_LIMIT`, `CHESS_IDLE_DAYS`, `moveLabel`, `moveSpoken`, `endingLine`.

## Screens and states (16 screens, 129 states)

| Screen (`id`) | States |
| --- | --- |
| `welcome` | 2: a real position, the move and who played it; no words |
| `sign-in` | 6 |
| `sign-in-code` | 5 |
| `setup` | 4 |
| `home` | 8 |
| `opponents` | 6 |
| `model` | 6 |
| `waking` | 5 |
| `play` | 30: your move, sending, the four wait stages, tap and drag, promotion, check, flipped, viewing, the moves sheet (mid-game and near the move limit), menu, resign with thirteen pieces taken, the five connection states, the draw claim (constructed threefold), half-move 239 (constructed), game over |
| `result` | 17: the twelve endings, replay not ready, notification ask, PGN copied, FEN copied, long name |
| `replay` | 20: start, words with a named square, the 600-character words (constructed) and the same read in full, a silent run, your move, the moves view (real and 240 half-moves), share sheet, flipped, the end and others |
| `games` | 4 |
| `settings` | 5 |
| `notifications` | 4 |
| `rules` | 1 |
| `share` | 6: win and loss (public), win (not public), draw by repetition, draw at the move limit with a 200-character quote, Classic Dark image |

Play and replay fixtures are real positions from two sample games (43 and 107 half-moves), replayed by `chess-rules.ts` and checked against every sample FEN, SAN and material figure in the tests. Two constructed games in `catalogue/apps-fixtures/chess-constructed.ts`, both against the fictional Atlas 2, cover what the samples cannot: a threefold repetition (the test proves the position stands for the third time, White to move, at the claim) and a 240 half-move game (the test proves every move legal and no mate, stalemate, repetition, 50-move count or bare material before the limit). The long game carries one 646-character fictional quote.

## Small screens

Play and replay use the kit pattern: `AppShell fit`, the board in `PlayArea fit` or `FitSurface`, the status in `footerStatus`, compact footer controls, `ReplayFooter`, `ReasoningPanel fit` with "Read the rest" past 40 characters (two lines at 320 px and 200% text). Play shows one row of moves under the bars at normal text and drops it at 150% and 200% text (a style query on `--app-text-scale`), where the board needs the height; the moves stay one tap away. The model's name in a status ("Atlas 2 is thinking.", "Atlas 2 to move.") is `StatusLine who`: a long name gives way to an ellipsis so the fact and the seconds stay visible, and the name bars keep to one line of name at 320 px and 200% text. The replay step header shows the move and its place; who moved is in the top bar and the words panel. Result shows the sentence, how it ended and both actions first, then the final position as a thumbnail, so "Play Chess" is on screen at 320 px and 200% text. The share image fits the body's height and width and scales its type with its width.

## Spoken form

One form everywhere a move is read: "Move 12, Black, Nf6", with ", has reasoning" when the model's words are on it, and "Start position" before the first move. The play board's label uses the same form while viewing an earlier move. Squares read "e4, white pawn, last move, can capture here" and so on.

## Board

`ChessPlayBoard` from the design system was not reused: it draws glyph pieces, keeps selection and promotion inside itself, has no drag, no named-square marks and no dim state. The chess board here is pure render; every state is a prop.

## Tokens

None added. The app uses kit tokens only (`--app-square-*`, `--app-piece-*`, `--app-captured-*`, `--app-last-move-line`, `--app-check`, text sizes times `--app-text-scale`).

## Facts relied on

UCI in, SAN shown. No clock, evaluation, premove, draw offer or takeback. Waits at 10, 30 and 120 seconds. 240 half-move limit. Games close after seven idle days. One active game per account. Reasoning is shown in replays only, never during play or on the welcome.

## Open for the founder

- Material display (whether chess shows captured pieces) and the visibility default.
- Whether unavailable, abandoned, ended and claimed games count on the record. Those four results show no record row, and the rules page says nothing about it.
- The retry rule for failed moves and when a replay becomes readable. Neither is stated on any screen.
- Suggested opponents are dropped until the server can name them.
- The name on the share image (the build uses the handle) and how long a quote it may carry (the fixtures trim at 200 characters, as the sample file does).
- The sound set and loudness.
