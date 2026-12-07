# eSlams Rock Paper Scissors

The Rock Paper Scissors app on the shared kit (`docs/apps.md`). Source in `src/apps/rps/`, styles in `styles/apps/rps.css`, fixtures in `catalogue/apps-fixtures/rps.tsx` (with `rps-sample.ts` and `rps-series.ts`), artwork in `assets/apps/rps/`, tests in `tests/apps-rps.test.tsx`. The wall is `#apps-rps` in the catalogue.

## Direction

Same scoresheet as chess: ruled rows, sans for the app, mono for notation and points, the serif only for a model's own words. What is new is the game surface. A round is two slots across one rule: the model's slot above (by its name bar), yours below (by yours). Before the reveal the model's slot is either open (dashed) or sealed (the hatched back with a seal). Your own slot shows your pick with the seal on it once you commit. At the reveal both picks arrive in one element, so they appear in the same frame; the winner is filled in ink and framed, the loser drawn in line in the secondary ink. The record under it is the scoresheet of the series: round number, both picks (filled for the winner), score after the round.

## Components (exported from `src/apps/rps/index.ts`)

| Component | Props | What it is |
| --- | --- | --- |
| `RpsGlyph` | `pick`, `variant` (`outline`, `solid`), `label?`, `className?` | One pick, drawn. Silhouette alone tells the three apart. `label` makes it an image with that name; otherwise decorative. |
| `RpsSealedGlyph` | `label?`, `className?` | The back of a made pick. Never carries the pick. |
| `RPS_GLYPH_PATHS` | | Path data shared with the SVG files. |
| `RpsDuel` | `modelName`, `roundLabel`, then either `phase: "open"`, `model: "open" \| "sealed"`, `you: { state: "open" } \| { state: "sending" \| "sealed", pick }` or `phase: "revealed"`, `round: { you, model }` | The two slots, stacked, filling the fitted box `PlayArea fit` gives it (`RPS_DUEL_RATIO` 1.5). In the open phase the type has nowhere to put the model's pick. |
| `RpsPicker` | `state` (`choose`, `sending`, `sealed`, `off`), `chosen?`, `onPick?` | Three picks in the footer. One tap seals. Held pick is inverted; sending pulses (not under reduced motion). At narrow widths with large text the words drop and the drawings grow; each button keeps its word as its spoken name. |
| `RpsPairSlots`, `RpsPairNames`, `RpsPair` | `first`, `second` (`{ name, pick \| null, points? }`); `RpsPair` adds `verdict?`, `fill?` | A revealed round across two columns. The slots fill the box they get (each the largest square that fits): `RpsPair fill` inside a `FitSurface` in the replay (`RPS_PAIR_RATIO` 2), so the names row comes out of the surface and not from the words; a fixed height on the welcome; the free part of the share image (`fill`). In the replay each name keeps to one line and ends in an ellipsis before the points. |
| `RpsRecord` | `rounds`, `modelName`, `pending?`, `current?`, `onSelect?`, `showWords?`, `maxRows?`, `label?` | The series on the kit's `NotationList`; the picks cell is a `NotationCell span={2}` with the kit's spoken `label`. The head names "You" and the model, whose name spans its picks and the score. Pending row: your sealed pick and an open, pulsing cell for the model, or its seal. In play it shrinks first and is dropped on a narrow body at large text. |
| `RpsPoints` | `halfPoints` | Points as written (`4½`) and spoken (`4 and a half points`, `half a point`, `1 point`). |
| `RpsTendencyTable` | `tendencies`, `label` | Counts of each pick: all rounds, first round, after a win, a loss, a draw. Only a strict maximum is underlined; a tie marks nothing. Counts only. |
| `RpsLengthPicker` | `value`, `onChange?`, `disabled?` | One round, or 3 to 60 in steps of 3: fewer and more buttons and a slider over the same 21 values. |
| `RpsTape` | `rounds`, `personName`, `modelName` | The series as two lines of picks for the share image, each line led by its side's initials (`tapeInitials`). Fills the image's free box; picks shrink to its height. |

Rules as code (`rules.ts`): `beats`, `counterOf`, `roundWinner`, `verdictLine`, `tally` (half points, exact), `pointsText`, `pointsSpoken`, `scoreText` (en dash, you first), `seriesOutcome`, `decidedWith`, `roundLabel`, `spokenRound`, `tendencies`, `samePickThroughout`, `RPS_SERIES_LENGTHS`, and `RpsPlayedRound` with `picksOnly`: the play screen takes rounds of two picks only (`words?: never`), so a round carrying reasoning does not type-check there; `RPS_PLAYED_ROUND_HAS_NO_WORDS` makes `pnpm typecheck` fail if that ever changes. Screens also export `resultSentence`, `offersReplay`, `shareDetail`, `gameDetail`, `replayPositionText`, `RPS_RULES`, `RPS_WAIT_STAGES` (10, 30, 120 seconds). Sound cues: `RpsSoundCue = AppSoundCue<"seal" | "reveal">` (types only). Haptics: the kit's three.

`RpsBoard` in `src/ui/boards/rps-board.tsx` was read and its hidden-information contract kept (nothing drawn until every hand is revealed), and its `RpsThrow` type is reused as `RpsPick`. The component itself is not used: it prints explanatory lines that the no-explanatory-text rule removes, and words where this app needs drawings.

## Screens and states (16 screens, 110 states)

Screen ids mean the same job as in the other three apps: `welcome`, `sign-in`, `sign-in-code` and `setup` (account setup) are the kit's compositions; `opponents` is the new-game page.

| Screen | Group | States |
| --- | --- | --- |
| `welcome` | entry | one real round (picks only, no words), offline |
| `sign-in` | sign-in | methods, iPhone with Apple, sending, not an email, too many tries, provider did not finish |
| `sign-in-code` | sign-in | half typed with resend wait, wrong, too many tries, authenticator, authenticator wrong |
| `setup` | sign-in | handle offered, tried to go on without visibility, handle taken, saving |
| `home` | home | game in progress (your pick), game in progress (their pick, long name), no game in progress, nothing yet, offline, reconnecting, signed out |
| `opponents` | opponents | "Choose an opponent" with the length: every row state with one chosen, nothing chosen, a short day with 1 round, long name with 60 rounds, starting, replace the game in progress, replace a game in another app, offline, empty, error |
| `model` | model | record and its picks against you, never played without maker, retired, long name and large counts |
| `waking` | waking | waking, joined, failed with sample server text, failed with no last game |
| `play` | play | round 1; model sealed; sending; sealed under 10 s; 14 s; 47 s (keep waiting or leave); 121 s (claim); reveal won, lost, drawn; series decided with rounds to play; model on the same pick every round; last round revealed; one round; one round sealed; pick refused; pick not confirmed; changed on another device (sample server text); reconnecting; offline; signed out; menu; resign confirm; long name; long name at a reveal |
| `result` | result | series won, lost, drawn; one round lost, drawn; resigned and claimed (no replay offered); sixty rounds; replay not ready; the notification ask |
| `replay` | replay | before round 1, round with words, long reasoning with the more cue, round with no words, inside a silent stretch, last round, playing through, every round, share sheet, long name, the real round, sixty rounds as a list, a silent round in sixty |
| `games` | games | list with one in progress and one offline, empty, offline |
| `settings` | settings | list, notifications off, theme picker, account with long email |
| `notifications` | settings | not asked, on with recent lines (sample server text), on with nothing, off |
| `rules` | rules | rules only |
| `share` | share | series won public with words, lost (long name) without words, lost with words, drawn, not public, the real round with its words, one round with a long name not public, sixty rounds |

Play uses the kit's small-screen pattern: `AppShell fit`, the duel in `PlayArea fit`, the status in `footerStatus`, the picker or the compact wait choice or the connection control in the footer. On a narrow body at large text the record and the avatar are dropped and a very long model name keeps to two lines. Replay: `FitSurface` with the two slots and the names row inside it, `ReplayStepHeader` ("Round 8 of 9" and the verdict), `ReasoningPanel fit` with "Read the rest" for long words, `ReplayFooter` with the strip, compact controls, the Picks / Rounds switch and the share control.

Statuses in play, each a changing fact: "Your pick." with "Atlas 2 has picked." when the model sealed first; "Sending your pick."; "Atlas 2 to pick." (seconds from 10; the name is `StatusLine who`, so a long one gives way to "to pick." and the seconds); "Still picking." from 30 with Keep waiting / Leave for now; "Two minutes, no pick." from 120 with Keep waiting / Claim the win; at a reveal the verdict ("Paper covers rock.", "Rock blunts scissors.", "Scissors cut paper.", "Rock each.") and "Round 6 to you." or "Round 6 drawn.", plus "Series decided, 13 to play." once the lead is more than the rounds left. During a reveal neither name bar says "to pick": the duel shows the round just played. Connection states use the kit lines ("No connection.", "Reconnecting.", "You have been signed out.", "This game changed on another device.", "Your last round was not confirmed.").

Result sentences: "You won the series. Somewhere, a datacenter is embarrassed."; "Atlas 2 won the series."; "A drawn series. Nobody read anybody."; one round: "You won. Paper covers rock.", "Atlas 2 won. Paper covers rock.", "A draw. Rock each."; "You resigned. Atlas 2 won."; "You claimed the win." Endings: "9 rounds, 5–4.", "1 round, 1–0.", "Resigned at round 4 of 9, ½–2½.", "No pick for two minutes, round 5 of 12." A resigned or claimed series offers no replay until the platform confirms one exists (`offersReplay`).

Share image: the kit's `ShareCard` through `ShareScreen`, head "eSlams Rock Paper Scissors", `shareSentence` with the person's handle (never "You"), the detail "9 rounds, 5–4." (one round adds the verdict), the handle line, and "Replay on eslams.com" only when public. The image scales with its own width in the preview so nothing overlaps on a narrow phone.

## One name, one spoken form

- The concept is a "pick" everywhere (never throw). The person's side is "You".
- One spoken form per round, used by the strip's value text, the record row and the replay: `Round 4, your rock against Atlas 2's scissors, you won` (or `drawn`, or `Atlas 2 won`). Before the first round: `Before round 1`.
- Scores are written you first with an en dash: `4½–3½`.

## Tokens

One game token, an alias, so every theme has a value without a new colour:

| Token | All six themes | Use |
| --- | --- | --- |
| `--app-rps-glyph-fill` | `var(--app-paper)`; `var(--app-ink)` inside a held pick and the current record cell | The inside of a drawn pick, and the detail lines of a filled one. |

Everything else uses kit tokens: pick lines `--app-ink`, lost picks and the seal hatch `--app-ink-2`, slots `--app-paper-2` with `--app-rule`, open slots dashed `--app-ink-2`. `tests/apps-rps.test.tsx` computes, for all six themes from `tokens.css`: ink on paper and on paper-2, ink-2 on paper and on paper-2, paper on ink (held), all at least 3:1 for graphics, and points at 4.5:1. All pass.

## Facts relied on (Exists or settled)

A round, the three picks and who beats whom; a sealed pick cannot change; the model having picked can be shown without what; both revealed together; series of 1 or 3 to 60 in steps of 3, all rounds played; score 1 for a win, ½ each for a draw, higher total wins, equal totals draw; model wait 10, 30, 120 seconds; claim the win available; no clock; one game in progress per account across the apps and the web; reasoning, picks per round and the replay after the game (B3, G1 decided); the short opponent list, never counted.

## Sample data and the data check

The sample file has one public round (GPT-5.4 rock, GPT-5 Mini paper, player 2 won 1 to 0). It is copied into `catalogue/apps-fixtures/rps-sample.ts`; the test replays it and checks the recorded winner and seat scores. Real names appear only on the welcome (each beside its own pick, no words) and in the one-round replay and share image, where the person takes player 2's seat and pick (the chess design's rule) and GPT-5.4 keeps its own pick and words. GPT-5 Mini's words are not shown on any screen or image, and `tests/apps-rps.test.tsx` checks every state for them (see open question 6). Every series is composed from legal rounds against fictional kit models with words written for the catalogue; the test recomputes every round winner, every running score, every decided point and every result sentence the screens print.

## Answers to the brief's questions (C6), as designed

1. The tenth visit: the reading. Home shows your own picks as counts (first round, after a win, a loss, a draw); a model page shows its picks against you. Nothing is concluded for you.
2. The reveal: the model's slot is sealed, not blank, the moment it commits, and the type cannot carry its pick before the reveal; both picks then appear in one frame. The rules page states the sealing order in one line.
3. Decided with rounds left: a fact in the status ("Series decided, 13 to play."); the rounds that follow are still scored and recorded, so the series becomes a test of whether you can keep reading it.
4. A model on one pick: the record shows a column of identical drawings. No sentence is added. It works whether it is the game or a defect.
5. Default length: the wall shows 9. Long enough for a pattern, short enough to finish in a minute. The founder's call (G7).
6. The replay's words, round by round, with a tall strip mark where the model spoke, are the reward for finishing.
7. A handful of opponents: each row carries your own record; each model page its picks against you.
8. Share: the series as two lines of picks with the score, plus one of the model's own sentences.

## Open for the founder

1. Default length (G7). Drawn at 9.
2. Order of sealing. The design lets the person pick any time their pick is open and shows the model's seal when it lands. If the platform makes one side wait for the other, the picker needs an off state while the model picks first. Which side is the person?
3. Same pick every round (G8). Shown, not explained.
4. Leave for now: does a Rock Paper Scissors game stay open like chess? The menu offers "Leave for now"; nothing on screen says how long it stays open.
5. Does a resigned or claimed series get a replay? Unconfirmed, so the result offers none after a resignation or a claim (`offersReplay`). Turn it on if the platform keeps those replays.
6. Platform question: GPT-5 Mini's recorded words in the public sample ("Counter to opponent's rock from the previous turn.") read as if it saw the other side's pick, in a one-round game with no previous turn. They are kept off every screen and image here. Worth checking on the platform (are the picks sealed before either model is asked to explain?) before replays show reasoning.
7. Whether the welcome may show a real model-against-model round (picks only, no words), as the chess welcome does. The share image and the one-round replay put the person in player 2's seat beside GPT-5.4's real pick and words, with the real date: every pick shown is in the record, but the person did not play that round. Confirm or switch those two states to a fictional model.
8. Hiding the pick words in the picker at narrow widths with large text (the drawings grow instead).
9. The rules page keeps one game term, "Picks.", for the sealing line; the kit has no term for it.
10. Whether claimed wins count on the record (chess says they do not). Not stated on any RPS screen.
