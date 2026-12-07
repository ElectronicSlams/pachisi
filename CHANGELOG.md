# Changelog

## 0.3.0 · single-game app kit and four apps (unreleased)

Additive minor version. No existing export, component or style changed. The package version in `package.json` stays 0.2.0 until a release is cut.

- New entry `./apps` (client) and stylesheet `./apps.css` (tokens, kit, then the chess, rps, holdem and go sheets). Contract: `docs/apps.md`; one page per game in `docs/apps/`.
- Kit (`src/apps/kit/`), presentational only: shell and navigation (AppShell with the small-screen `fit` layout and `footerStatus`, AppTheme, TopBar, TabBar, IconButton, BackButton, AppButton, ActionRow, AppSheet, ConfirmDialog, Toast, SearchField, ViewSwitch, TextField), rows (RuledList, RuledRow, SectionHeader, EmptyLine, ErrorLine, GameSummaryRow), identity (ModelAvatar, ModelIdentity, OpponentRow, ModelHeader, records with or without draws), playing (PlayArea, FitSurface, NameBar, CapturedTray, StatusLine with `who`, WaitIndicator, WaitChoice, WakingState, OfflineRibbon), result and share (ResultBlock, CopyActions, ShareImageFrame), replay (ReplayControls, ReplayFooter, PositionStrip, ReasoningPanel, NamedToken, ReplayStepHeader, NotationList, NotationCell), sign-in, settings and rules; shared screens (WelcomeScreen, SignInMethodsScreen, SignInCodeScreen, AccountSetupScreen, NotificationsScreen, NotificationAskSheet, WakingScreen, ConnectionRibbon, ConnectionStatus, ConnectionAction, ShareCard, ShareScreen); shared copy in `copy.ts` (one wording per concept, `joinedLine` for one or several opponents, `shareSentence` with a split-pot form); the screen registry (`defineScreen`, `ScreenRegistry`); motion constants, the three haptics, sound cue types and the copy rules as code.
- Four apps, each in its own folder with a full `screens` registry and fixtures: Chess (16 screens, 129 states), Rock Paper Scissors (16 screens, 110 states), Hold'em (16 screens, 104 states) and Go (16 screens, 123 states). Each has its own surface (chess board and pieces, the sealed-pick duel, the card row and players ledger, the 9x9 board with the count), rules as code checked against real sample games, and its own tests (`tests/apps-<game>.test.tsx`).
- Tokens: `styles/apps/tokens.css` ports the six themes of the December 2026 chess app design and fixes two contrast faults at token level: captured pieces get a per-colour ground, and the last-move tint no longer shares the check hue. Hold'em adds card tokens per theme.
- Small screens: every play and replay screen fits 320 by 568 at 200% text without scrolling the status or the first two lines of the model's words away; a model's name in a status gives way before the fact; the modal sheet scrolls inside itself and caps its title; the share image scales as a whole and clamps a long quote.
- Reuses pachisi `Dialog`, `Avatar`, `formatModelDisplayName`, `providerInitials` and the card parsing in `src/ui/boards/cards.ts`. Fonts use the existing stacks; nothing is hotlinked.
- Tests: `tests/apps-kit.test.tsx` (behaviour, token contrast on all six themes, text scaling rules), `tests/apps-copy.test.tsx` (copy rules over every registered screen and fixture) and one test file per game.
- Catalogue: "App kit" and one wall per game at 390 and 320 wide, 100% and 200% text, in any light and dark theme pair. Each frame checks itself for overflow, clipping, text over text, text under the footer and narrow text, and lists the problems in `data-problems`.

## Unreleased

### Site components (December 2026)

Additive. No export was removed and no existing component changed behaviour. The pinned Core commit is unchanged. Components live in `src/ui/<area>/` with styles in `styles/site/<area>.css`, tests in `tests/site-<area>.test.tsx` and catalogue sections in `catalogue/site-<area>.tsx`. Files that start with `"use client"` are exported from `./client`, the rest from the root.

- Chrome: SiteHeader, SiteFooter, SearchDialog, AccountMenu, Menu, ThemeSwitch, SkipLink, StatusRibbon.
- Watching: MatchPlayer, ReplayTransport, ReasoningTranscript, ParticipantPlate, ResultStatement, MoveList, MoveLabel, MomentLabel, StepLinkControl, MatchFacts, RecommendedMatches and the `useReplayState` hook.
- Records: MatchRow, MatchList, MatchFilters, Pagination, MeetingRecord, ScheduleItem, GameEntry, SinceLastVisit, ActiveGameNotice, OpenSourceBlock, ComingSoonNotice.
- Identity: ProviderMark (now public), Breadcrumbs, GameIdentityBlock, RulesDisclosure, HowModelsPlayBlock, PlayAction, ReasoningTicks, ReasoningTicksKey, ModelIdentityBlock, ModelDetails, ProviderBlock, ReasoningExcerpt, ProfileIdentity, FollowControl.
- Playing: PlaySetup, ModelPicker, GamePicker, SidePicker, SeriesLengthControl, SeatAssignment, TurnStatus, SeriesScore, ActionPanel, PrivateInventory, PlayResultPanel, AudienceControl, ActiveGameConflict.
- Inputs: TextField, TextAreaField, ChoiceGroup, Combobox, ConfirmByTyping, SettingsSection, CloseAccountSection, ClosureDialog, AvatarEditor, SafetyMenu, ShareSheet.
- Boards: PlayingCard, CardFan, CardTable, CardHand, HoldemBoard, HeartsBoard, HanabiBoard, HanabiHand, GinRummyBoard, LiarsDiceBoard, Die, BattleshipBoard, BackgammonBoard, RpsBoard, NegotiationBoard, ChessPlayBoard, ConnectFourPlayBoard. The `TableFrame` and `TableFrameSeat` types (and `CardCode`) are frame contracts in `src/game/board-types.ts`, re-exported from the root.
- Event: Starfield, FloatingBoardSet, ComingSoonStage, AnnouncementSignup.
- One implementation each: `ActiveGameConflict` wraps `ActiveGameNotice`, and `SafetyMenu` uses `Menu`. The playing area's card suit type is exported as `InventoryCardSuit` so it does not clash with the boards area's `CardSuit`. Provider initials come from one shared rule (`providerInitials`), so OpenAI reads "OA" on identity, watching and playing marks. Watching side marks add `board-first` and `board-second` disc colours that match the shared Board's discs.
- Marked "Proposed, needs privacy review": `AudienceControl`; the per-game audience controls in `ShareSheet` (shown only with `showProposed`); `AnnouncementSignup`, which still needs approved consent text and a subscribe endpoint. `ShareSheet` and `AudienceControl` take the followers audience sentence as a required `followersStatement` prop with no default, because who can see a person's game is a privacy decision.
- Not ported: `MomentLabel` detection rules (the host decides which moment applies), and `MoveLabel` wording beyond Connect Four, poker and negotiation (other games show the host's label as given).
- The catalogue imports `styles/stadium-chrome.css` for the chrome section and adds eight site sections.

### Post-merge hygiene

Post-merge hygiene for the November work on `main` (`486aa05`). No export was removed. The pinned Core commit is unchanged; only the three hold'em traces were regenerated.

- Fixed: `GameReplay` no longer resets to the first frame when a host re-renders with an inline `demonstration` object.
- The physics validator now checks Goofspiel `committed` and Pentago `placement`. Six new planted corruptions bring the self-test to 44 planted errors.
- Hold'em traces regenerated at the same pin (`7731e2f`) with scripted betting plans: Limit shows bet, call, raise and fold to a showdown, No-limit shows bet:2, raise:4, bet:4, fold, call and all-in, and Leduc shows bet, call, fold and raise, so the Limit and No-limit demos no longer match. The poker validator now checks action sizes, folds, street commitments and the pot ledger, with four new planted corruptions (48 in all), and seats show chips committed on the street. The bundled set is now 745 frames and 695 transitions.
- `GameReplay`, `GameAnimation` and `LegalDemonstration` validate the `design` prop against the designs registered for the game.
- The catalogue lazy-loads its census, sweep, source and coverage JSON.
- The package tarball no longer includes `docs/captures` or `docs/research`.
- The Connect Four local round has a short accessible label instead of the raw cell list.
- Docs sweep: current trace and self-test counts, one changelog order, README repository layout, subpath exports and physics readiness restored, inventory exports, physics regeneration instructions and the list of Core issues still to file upstream.
- `NOTICE.md` states the public repository status as a fact, records provider artwork removal and retention of separately licensed references, and lists the licence families and named copyleft sources in the reference collections.
- Review follow-up: replay identity ignores object key order and avoids short-hash collisions; the browser host test now reorders frame fields. Pachisi palette snapshots use `pachisi.theme-tokens.v2`, separately from Platform’s v1 wire reference.
- Local CI evidence in `docs/validation/` is re-recorded with `pnpm ci:local` after these changes.

## 0.2.0 working collection · 6 November 2026

Work merged to `main` between 1 and 6 November. The pinned Core commit is unchanged (`7731e2f`). Car Racing and Pentago were re-recorded as longer demonstrations, which brings the bundled set from 722 frames and 672 transitions to 740 frames and 690 transitions. Goofspiel frames gained the `committed` field, and the five sealed or discard games now publish neutral action labels.

- Add all-game design selection, local and public GitHub research, and the blue/violet/lime/red/gold pack palette.
- Fix sealed replay disclosure, live Checkers ranks, settled Connect Four stills, Pentago Porcelain and game-specific card-table labels.
- Add public position inspection, stable design IDs and explicit input capabilities.
- Record complete Pentago, Goofspiel and Racing demonstrations. Expand browser and packed-consumer regressions and fail on new physics-renderer findings.
- Rewrite the README around catalogue discovery, consuming real frames, public replay boundaries and reproducible local validation.

### Game design lab

- Fix clipped catalogue boards: restrict the short arena-table layout to supported card tables, reserve caption space in arena/event boards and remove the preview's conflicting height cap. Keep filtered selections consistent and add a per-game comparison of implemented studies/presentations, replay links and shareable game URLs.
- Research 270 distinct GitHub candidates through 57 searches; inspect 49 repositories and archive 443 selected original files from 38, including 148 SVG assets. Map all 50 games and declared variants to sources with explicit gaps; preserve full commits, original licenses, Git blob IDs and SHA-256 hashes. Add searchable catalogue sources and offline integrity checks; verify reference sources are excluded from the packed library.
- Review all 50 games and their declared variants in an interactive catalogue lab; add 33 authored studies with 47 frames, category filtering, primary-source inspiration and explicit coverage boundaries.
- Export paused-by-default `GameReplay` from `game/demo`, with deterministic frame controls, speed, reduced-motion handling and outcome text.
- Correct tall-map/shooter clipping, terrain foot contacts, road-relative alignment/camera fit, shared hockey cells, Blackjack conceal/reveal, long-card-row disclosure and external-seat crop scope. Improve mobile inspection, Go stone edges and wrapping captions.
- Strengthen lander/racing/walker equation checks and add eight corruption tests, bringing the self-test to 38 planted errors at the time. The original 722 pinned frames and the canonical theme assets were preserved; the later Car Racing and Pentago recordings described above added frames on top of them.
- Ship 20 Connect Four board designs on four surfaces, including Gumball and Bullseye from first-party prototypes. Add a shared comparison slider, local two-player board, copyable IDs, design links, six native reference captures and optional design selection for Board, GameAnimation, GameReplay and LegalDemonstration.
- Census all 50 games across first-party prototypes, archived Platform renderers, native captures and 38 local public-source selections. Extend the per-game design chooser, shared-frame comparison, replay selection and share links across the catalogue. Include package registry lookup, new family materials and Shudan's attributed Go stones.
- Add a second public GitHub design sweep across all 50 games, with per-game findings, pinned source links, visual observations, offline-verifiable snapshots and explicit variant relationships in the catalogue.

## 0.2.0 — 2026-10-29

Minor release: additive exports, new tests and docs, renderer fixes. No existing export was removed. Registry publication remains disabled and Platform consumption is still not activated.

### Consolidation

- Add `design-archive/` (341 files): de-duplicated historical eSlams design prototypes, briefs and assets from June to October 2026, with `ARCHIVE_INDEX.md` recording sources, hashes, exclusions and stale facts. Non-canonical, not built, not imported.
- Add `reference/platform/` (707 files): verbatim un-built Platform presentation source from `eSlamsPlatform@0fa7dfe` (19 replay renderer kinds including the Pixi arcade stage, the arena card table, Battlefield client, home animations, share image, games CSS), plus the 12-family native Skia renderer with 375 golden images, theme tokens and the mobile arena/renderer/feedback/audio set recovered from `8dd06c12` (deleted upstream on 2026-08-16). `MANIFEST.json` records sha256 per file.
- Mahjong tiles are CC BY 4.0 (FluffyStuff and xhokir) and playing cards are CC0; `NOTICE.md` records both. Provider logos embedded as data URIs in two archived Arena prototype files are an open founder/legal decision; standalone provider-mark folders were excluded.

### Contracts

- Added `@electronicslams/pachisi/contract`: the server-safe eSlams live render contract ported from Platform `0fa7dfe` (`DisplayFrameV1`, `DisplayCell`, `PublicStateEnvelope`, `ActionTarget`, `BoardScene`, `BoardSceneNode`, `AccessibleBoardNode`, `SceneEnvelope`, `GameRenderSpec`, 12 `GameRendererFamily` values, `parseDisplayFrame`, `adaptPublicStateToDisplayFrame`, `buildSceneEnvelope`, `assertBoardSceneSafe`, `SCENE_BUILDER_REGISTRY`, `RENDERER_FAMILY_ALIASES`, the six contract version constants plus `MOBILE_MINIMUM_APP_VERSION`, and the public-replay privacy checks). Vendored core-types subset; no catalogue.
- Added `@electronicslams/pachisi/game/board-adapter`: the Platform host adapter (`boardFrameFromCells`, `normalizeCellToken`, `emptyBoardFrame`, `placeholderFrame`, `cardFrameFromRecord`, `describeBoardFrame`) with explicit geometry instead of `GAME_CATALOG`, and the new non-throwing `boardFrameFromDisplayFrame(frame, options)` projection returning `{ frame, issues, metadata }`.
- Added `@electronicslams/pachisi/game/interactions`: pure legal-action labels, board from/to/promotion, cell targets and RL control slots (Platform `arena-interactions.ts`, `ArenaSeed` replaced by `ArenaGameLike`).
- Added `@electronicslams/pachisi/theme-tokens`: typed theme contract (Classic Light/Dark plus Neon/Club/Arcade/Midnight as archived-mobile reference data) from the pre-removal Platform `packages/theme-tokens` (`8dd06c12`); preference persistence not ported.
- `styles/tokens.css`: added `--win-text`, `--loss-text`, `--draw-text` (light, manual dark, system dark) in one delimited additive block; existing Platform bytes unchanged (the canonical-bytes test strips only that block).
- Fixed: `CellBoardFrame.cells` doc comment no longer claims `""` is empty; it points to `normalizeCellToken`.
- Fixed in the port: renderer-family alias lookup no longer resolves inherited keys (`"constructor"`, `"toString"`) as families (Platform used a plain object lookup).
- Additive optional fields on `CellBoardFrame`: `orientation`, `check`, `toMove`, `result`, `coordinates`.
- Catalogue: "Live frame projection" example (authored synthetic tic-tac-toe `DisplayFrameV1` through `boardFrameFromDisplayFrame` and `Board`).
- `SOURCE_MANIFEST.json` now lists 76 entries; theme-tokens entries carry a per-entry `sourceCommit`.

### Physics review and renderer fixes

- Independent review of all 50 bundled traces: a standard-library validator replayed all 672 transitions (722 frames). 49 of 50 games pass. Exact rules were simulated for tic-tac-toe, Connect Four, Go, Gomoku, Hex, Othello, Pentago, Ultimate tic-tac-toe, checkers, mancala, backgammon, chess (castling rights, king safety, clocks, SAN), shogi, xiangqi, and the CartPole and MountainCar equations. The validator caught all 23 deliberately corrupted traces in its self-test.
- One known Core engine issue is recorded, not hidden: taxi frame 10 reports the passenger at the pickup origin after dropoff.
- Nine games are legal only under Core's simplified variants (Hearts, Spades and Euchre 2-player; Hanabi; Gin rummy 7-card deal; Mahjong 108 tiles; Backgammon 5 checkers; Leduc Hold'em 4 seats; Cribbage without pegging). They are now documented per game.
- Fixed: `Board` no longer draws `""` as a piece, guesses a side for an unknown token, or accepts a cell array whose length differs from `rows * cols`; it fails closed to a placeholder.
- Fixed: last-move and win-line cues were never shown because demonstration frames carried no `last` or `line`. They are now derived from consecutive frames in `src/game/cues.ts`, without regenerating traces.
- Fixed: Connect Four drop distance follows the landing row instead of always 4 cells; Go draws non-square boards and star points; backgammon draws the bar and borne-off checkers; battleship sizes its grid from `grid_size`.
- Fixed: `LegalDemonstration` no longer throws on a missing state field, and an unknown slug no longer draws a card table.
- Fixed: hover or focus no longer hands the shared clock to another preview; `IntersectionObserver` use is guarded.

### Review fixes (29 October end-to-end review, `docs/reviews/2026-10-29-end-to-end-review.md`)

- F1: Ultimate tic-tac-toe action targets now map `subBoard*9 + localCell` to the visible 9x9 cell the scene draws; all 81 mappings tested against the rendered scene.
- F2: `boardFrameFromCells` fails closed on an unknown non-empty token (placeholder plus issue) instead of erasing the piece.
- F3: new `tokens: "board" | "core"` vocabulary option on `BoardGeometry` and the display-frame projection; `"core"` maps Core Hex `B`/`W` to Board `R`/`B`. Default unchanged.
- F4: Shogi (USI moves, `+` promotion, `P*5e` drops) and Xiangqi (ranks 0–9) get their own move grammars; every bundled action parses. New `arenaBoardSquareToCell` and `ArenaBoardMove.drop`.
- F5: Connect Four discs now start above the board and travel exactly `--drop` row pitches (cells are square pitches with an inset hole instead of a grid gap; `.st-board-c4` no longer uses `gap`). Browser check measures start, travel, overshoot and settle at two widths.
- F6: Go-family boards draw a supplied winning `line` (Gomoku five-in-a-row markers and a win line through contiguous runs).
- F7: paddle-ball ball centre is inset by radius plus stroke so it never crosses the drawn walls; paddle uses the same transform.
- F8: the validator now checks ball integration, wall reflection and speed conservation for paddle-ball; the self-test grew to 30 planted errors.
- F9: `design-archive/ARCHIVE_INDEX.md` defers to the live design chronology and distinguishes retired evaluation rankings from retained match Records.
- F10: the catalogue applies a saved theme before first paint; browser check covers persistence across reload.

### Tooling

- Add `scripts/validate-demonstrations.py` and `pnpm check:physics`; the physics check is part of `pnpm check` and CI.
- Add a `pretest` build step so `pnpm test` works on a clean checkout (tests import `dist/`).

### Docs

- New `docs/contracts.md` and `docs/physics.md`; README repository layout and physics/readiness sections; NOTICE provenance for the archive and reference trees; CONTRIBUTING rules for archive folders and physics checks; inventory, design decisions, game guide, coverage JSON (`physicsValidation`, per-game `ruleVariantNote`) and validation record updated.

## 0.1.0 — 2026-10-29

- Extract existing eSlams Stadium foundations, UI primitives, composites, game visuals and event stage into a portable package.
- Preserve approved tokens, assets, typography and motion; replace app-specific dependencies with explicit presentation contracts and router adapters.
- Add catalogue, source provenance, component/game guides, package/SSR checks and browser verification.
- Reuse the established controlled-modal focus loop in Dialog and Sheet; protect nested modal events.
- Namespace tab IDs for multiple instances. Adapt the demonstration generator's relocated paths.
- Registry publication remains disabled; Platform consumption is prepared but not activated.
