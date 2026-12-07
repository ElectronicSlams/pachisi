# eSlams Hold'em

The Hold'em app: one person against three language models, four players, one hand or a series. Built on the kit in `src/apps/kit/` (see `docs/apps.md`). Source in `src/apps/holdem/`, styles in `styles/apps/holdem.css`, fixtures in `catalogue/apps-fixtures/holdem.tsx` (with `holdem-sample.ts` and `holdem-hands.ts`), assets in `assets/apps/holdem/`, tests in `tests/apps-holdem.test.tsx`.

## Direction

The chess scoresheet carried over, with a game surface of its own. There is no felt, no oval and no chip art. The four players are four ruled rows of a ledger, in the order they play, each led by its order numeral (1 to 4). Chips are written as numbers in two columns, "In" (this betting round) and "Chips" (left), plus "Won" (hands won) in a series. The board is a row of five card places above the ledger; undealt places are dashed. The person's two cards sit in the footer, beside the status and just above the actions, with the hand they make now ("Pair of eights"). The card back is ruled like a scoresheet. No currency symbols, no money words, nothing that pays out: the score is hands won, and the rules page says chips do not count.

## Components (all exported from `src/apps/holdem/index.ts`)

| Component | Props | Notes |
| --- | --- | --- |
| `HoldemCard` | `face` (`up`, `back`, `slot`, `unrecorded`), `card?`, `size` (`board`, `hole`, `small`), `best?`, `muted?`, `decorative?` | Vector suits (`SuitMark`, `SUIT_PATHS`), value top left. The value is read only when `face` is `up`. Spoken "9 of spades", "Face-down card", "Not dealt yet", "Card not known", and "..., in the winning hand". |
| `BoardCards` | `cards`, `best?`, `label?` | Five places, sized from its own width. Spoken "Board: ... In the winning hand: ...". |
| `HoleCards` | `cards?` (a null entry is a card nobody named), `hidden?`, `size`, `best?`, `owner?` | Two faces or two backs. Spoken with the winning cards named ("..., both in the winning hand") and the owner first where hands sit together. |
| `cardsSpoken` | `cards`, `best`, `join` | The one spoken form of a set of cards. |
| `OrderMark`, `Figure` | | The numeral (spoken "Plays first" and so on), filled for the player to act, dashed once folded; a labelled number (In, Chips, Won). |
| `PlayersLedger` | `rows: HoldemLedgerRow[]`, `toActLabel?`, `showWon?`, `showIn?`, `showChips?`, `label?` | Four `RuledRow`s. Status: hand name at a showdown, to act, "No action, folded", Folded, All-in, last action. In and Chips hide once a hand is over. |
| `ledgerFromPlay`, `ledgerFromReplay` | a play view; a replay view and the acting step | The only ways to build ledger rows. From a play view the only faces are hands shown at a showdown; the person's own cards sit in the footer. |
| `PlayBar` | `street`, `pot`, `hand?`, `title`, `actionsShown` | Top of the play screen: street, pot, hand number, then the Actions and Game menu controls. Stays on screen above the scrolling ledger. |
| `PlayStatus`, `YourCards` | `you`, `folded?`, `status` | The play footer status slot: the person's two cards and hand name beside the status line, always on screen. At the end of a hand the hand name shows once: when the winning hand is also the person's (a split pot), the status leaves it out. |
| `PotLine`, `BoardBlock` | `street`, `pot`, `board`, `best?`, `hand?` | Street and pot; with the board for the result. |
| `ActionMenu` | `choices`, `onChoose`, `disabled?`, `busy?` | `ActionRow compact` of `AppButton size="compact"`, always one order: fold, check or call, bets or the raise, all-in. Fold dashed, all-in heavier and behind a confirm. |
| `HandsWonList` | `players` | Series tally as ruled rows. |
| `HoldemRecord` | `steps`, `current?`, `series?`, `onSelect?`, `pending?` | The kit `NotationList` titled "Actions": one row per street (per hand and street in a series). Cells never break inside a word (`white-space: nowrap`, the street column at least 6.5em); under 19em of width the street goes on its own line above its actions and each action, "No action, folded" included, stays on one line a step smaller. |
| `HoldemGameRow`, `OpponentAvatars`, `LengthStepper`, `HoldemTabs` | | A game row for three opponents (avatars side by side, never overlapping), the series length (1, then 3 to 60 in threes), the tabs. Model rows and the model header are the kit's `OpponentRow` and `ModelHeader` with `showRecord={false}`. |

Rules and words (`rules.ts`): `startHand`, `legalTokens`, `applyToken`, `playHand`, `handResult`, `bestHand`, `choicesFor`, `actionLabel`, `scoreText`.

### Two view types (`view.ts`): leaking is a type error

- `HoldemPlayView` is what play and result take: public state plus `you` (the person's two cards and hand name). During a hand (`phase: "live"`) there is no field for any other player's cards (`cards?: never` on every player, `shown?: never` on the view) and none for words (`words?: never`). At the end of a hand (`phase: "hand-end"`) it carries `shown`: the cards of players still in at a showdown (B3). Built by `playViewAt`.
- `HoldemReplayView` is what only the replay takes: every player's cards, folded hands included; a card nobody named is null. Built by `replayViewAt` (with `unrecorded` for assumed cards).
- `HoldemPlayStep` (no words) for the play screen's Actions; `HoldemStep` (with words) for the replay. Built by `playStepsOf` and `stepsOf`.
- `catalogue/apps-fixtures/holdem-types.ts` holds `@ts-expect-error` lines that `pnpm typecheck` fails on if a replay view, a step with words, or a play view with cards or words ever becomes assignable to the play screen's props. `tests/apps-holdem.test.tsx` checks the same at runtime for every play view of every fixture hand and every face drawn on play, result, home and welcome.

Other words: `stepSpoken`, `handEndLines`, `playerList` (the person first, "you" lower case mid-sentence), `distinctNames` (repeated names told apart by order), `FAILED_ACTION_LABEL` ("No action, folded").

## Screens and states (16 screens, 104 states)

Screen ids follow chess: `welcome`, `sign-in`, `sign-in-code`, `setup` (account setup), `home`, `opponents` (the new-game page), `model`, `waking`, `play`, `result`, `replay`, `games`, `settings`, `notifications`, `rules`, `share`.

| Screen (`id`) | States |
| --- | --- |
| Welcome (`welcome`, kit `WelcomeScreen`) | a finished hand; offline |
| Sign-in (`sign-in`, `sign-in-code`, kit screens) | methods; Apple first on iPhone; email error; too many tries; provider failed; code half typed; resend wait; code wrong; authenticator; too many tries |
| Setup (`setup`, kit `AccountSetupScreen`) | handle offered; handle taken; visibility not chosen after Save; chosen |
| Home (`home`) | your action; their action; nothing yet; offline; signed out; Play Hold'em with a game in progress (`replaceGameConfirm`) |
| Choose an opponent (`opponents`) | nothing chosen; three chosen, six hands; one unavailable; choosing who plays third (models chosen for another order are left out); no models; list error; starting |
| Model page (`model`) | with games; no games, no maker; retired; long name |
| Starting (`waking`, kit `WakingScreen` with `opponentNames`) | setting up; everyone joined ("Atlas 2, Orion and Lyra ... have joined."); would not start, with a sample server line |
| Play (`play`) | nothing owed; 2 owed; flop 4 owed; no raise left; action sending; all-in confirm; waiting on the first, second and third model; two minutes (keep or leave, no claim); actions with the open cell; a model failed and is folded, the hand plays on; your action after a model failed; you folded; showdown between hands; won with no showdown; split pot; series; you all-in; all-in dealt out; offline; reconnecting; signed out; changed on another device; last action not confirmed; game menu; resign confirm |
| Result (`result`) | won at a showdown; won by folds; lost; split pot; series won; a model failed, no result (today's rule); replay not ready; notification ask |
| Replay (`replay`) | the deal; first action with words; words naming its own cards; the raise; your action; longest words with "Read the rest"; opened; playing; last step; actions by street; share sheet; a model failed and play went on; its actions; no words; a series stretch with no words |
| Past games (`games`) | some, one offline; none; offline |
| Settings (`settings`), Notifications (`notifications`) | list; notifications off; theme picker; account; notifications on with lines, on and empty, off, not asked |
| Rules (`rules`) | How Hold'em works here; Hand names |
| Share image (`share`, kit `ShareScreen`) | lost with the winner's words; won; split; not public; long name and long words |

## Small screens (320 by 568 at 200% text)

Play uses `AppShell fit`. The top is `PlayBar` (street, pot, hand number, two icon controls), so the pot never scrolls away. The board is a `FitSurface` (ratio 4, with `--app-fit-floor: 0px`: its width already limits it, so the kit floor would only add empty space) that shrinks to the height left; the ledger or the Actions list scrolls under it. The footer status slot holds the person's two cards and the status line ("Your action.", "Orion is thinking." with the name in `StatusLine who`, so a long name gives way before "is thinking." and the seconds, the connection line), so the cards and whose action it is are always visible; the footer holds the compact action menu, `WaitChoice compact` or `ConnectionAction`.

Replay uses `AppShell fit`: street and pot, the board as a `FitSurface`, `ReplayStepHeader`, `ReasoningPanel fit` (with "Read the rest" past about two lines), then the ledger, below the fold, reached by scrolling the body; at 320 by 568 and 200% text two lines of words and "Read the rest" are on screen; the footer is `ReplayFooter` with the strip, `ReplayControls compact`, a Board/Actions `ViewSwitch` and the share control (`REPLAY_SHARE_LABEL`, sheet title `REPLAY_SHEET_TITLE`).

## One spoken form

An action has one label everywhere: "Check", "Call 2", "Fold", "Bet 2", "Bet 4", "Raise by 4", "All-in 9", and "No action, folded" for a model that gave none. A replay step is spoken "Flop, GPT-5.4: Raise by 4" (with "Hand 2, " first in a series); the strip, the Actions cells and the step header use the same parts. The first step is "Deal" in the header, the strip and the panel. Steps are actions; `unit="action"`, so a silent step reads "No reasoning recorded for this action." Statuses: "Your action.", "Sending your action.", "Orion to act.", "Orion is thinking.", "Still thinking.", "Two minutes, no action.", "You folded.", "You are all-in.", "Orion won the pot of 58.", "Split pot: you and Atlas 2, 4 each.", "Everyone else folded.". The list of actions is "Actions"; "record" means won and lost counts only, and Hold'em shows none.

## Words for Table and Seat (open for the founder)

Neither word appears. The group is "Players" (the ledger's name and the setup heading). A player's position is its order numeral, spoken "Plays first", "Plays second" and so on; the picker sheet is titled the same way ("Plays third").

## Tokens added (per theme)

| Token | Classic Light | Classic Dark | Neon | Club | Arcade | Midnight |
| --- | --- | --- | --- | --- | --- | --- |
| `--app-holdem-card-face` | `#FCFCF8` | `#F4F5EE` | `#F4F4F6` | `#FBF5E4` | `#FFFFFF` | `#F3F5FC` |
| `--app-holdem-card-ink` | `#16202B` | `#16202B` | `#0B0B0E` | `#2B1A0B` | `#1B1035` | `#0A1024` |
| `--app-holdem-card-red` | `#B3261E` | `#B3261E` | `#B0174F` | `#8E1B10` | `#A3122C` | `#B3261E` |
| `--app-holdem-card-edge` | `#4A5562` | `#F4F5EE` | `#F4F4F6` | `#FBF5E4` | `#1B1035` | `#F3F5FC` |
| `--app-holdem-back` | `#E6E9E0` | `#2A333D` | `#17171D` | `#1E3A28` | `#FFF7CF` | `#1C2648` |
| `--app-holdem-back-line` | `#66705F` | `#7D8994` | `#8FB82A` | `#B89150` | `#1B1035` | `#7F8DBA` |

Checked in the test: card ink 15 to 18:1 and card red 6 to 8.3:1 on the face; back lines 3.6:1 or more on the back and 4.7:1 or more on the paper; card edge or face 3:1 or more on the paper. Suits differ by silhouette, so red and black are never the only cue.

## Facts relied on

Four players, always; ante 1; 20 chips each, reset every hand; the menu `check, call, fold, bet:2, bet:4, raise:4, all-in`, legal ones only; one raise per betting round; cap 32 actions; score is hands won (1, split on an exact tie), chips do not count; series 1 or 3 to 60 in threes; no claim the win (`WaitChoice claimAvailable={false}`); today a model failure ends the game with no result; reasoning and folded hands only in the replay after the game; showdown cards at the end of a hand (B3).

Observed in the real sample hand and built into the rules so it replays exactly: the first player acts first only before the flop, and later streets start with the next player after the last to act; a player who raises or goes all-in acts again once the others have answered (actions 15 and 18); a player with no chips left is asked to check (actions 18 to 22). Because every hand starts with equal chips, nobody can be all-in for less than another has put in, so a side pot cannot arise.

## A model that fails

Today a failure ends the game with no result: the rules page says so ("A model that fails ends the game with no result.") and the result has a "no result" state. The platform is changing this to fold the model and play on; that is designed as a second state, on the wall only: the ledger and the Actions say "No action, folded" for that model, the status line names it ("Lyra ...: No action, folded."), the hand plays on, and the replay shows the step with "No reasoning recorded for this action." The built hand (`HAND_FAILED`) is checked by the rules module. Change the rules page line when the platform ships the change.

## Data check

`tests/apps-holdem.test.tsx` replays the real hand (22 actions) through the rules: every actor, legal action, street, board, pot, stack, amount in and fold matches the record, chips are conserved, and the winner matches the platform's hands-won score (order 3, full house, pot 58). The built hands (everyone folds, an exact tie, an all-in, a model that fails) are checked for legality, unique cards, pots and winners.

The public replay has no hole cards. The fixtures take them from the models' own words ("JH 2H", "9S8H", "KD3", "Q-T offsuit"); suits never named are assumed (order 1 queen of clubs and ten of diamonds, order 4 three of clubs), and no assumed suit changes any hand or the winner (tested).

What was done with the assumed cards: any deal holding one is shown only with the kit's fictional models and no real date (play, result, share, home and welcome; the welcome and home show only the board and order 3's two named cards, with no names). The one exception is the replay of the real hand, which keeps the real model names, the real date, the real actions and the models' own words, and draws only the cards that are stated: the three assumed cards draw as a dashed "?" card, spoken "Card not known". A test fails if a real name or the real date appears anywhere else, or if an assumed card is drawn beside them. No real-name replay with full hole cards remains.

## Deviations

- Cards use `HoldemCard`, not `PlayingCard`: the app needs vector suits that scale with text and read by shape on every theme. Parsing and spoken names come from `src/ui/boards/cards.ts`.
- The replay keeps the real names, which repeat (GPT-5.4 plays orders 1 and 3); the numerals in the ledger and the Actions tell them apart. Share images use fictional names; `distinctNames` is there for a share or title that must name repeated models.
- The replay keeps the platform's forced checks after the all-in because they are in the record; play is designed for the remaining cards being dealt without anyone acting.
- The share sentence uses `shareSentence` with the winner as the opponent ("Orion beat steady-river-412."); a split pot uses `shareSentence("split", ...)` ("steady-river-412 and Atlas 2 split the pot.") on a draw image.

## Open for the founder

1. Table and Seat: "Players" and the order numeral ("Plays first"). Rule on it (G5).
2. Which order the person plays. The fixtures use 2, as in the sample.
3. A model that fails: today no result; folding it and playing on is designed as a second state. Confirm when the platform ships it.
4. Between hands in a series: is there a pause the person controls? No "Next hand" control is drawn and no "next hand" line is shown.
5. The raiser acting again after its own raise looks like a platform defect; confirm before it ships in the rules page.
6. A call that takes every chip is offered once, as "Call 9", with no separate all-in.
7. What happens at the 32-action cap (showdown or no result) is not known; the rules page states the limit only.
8. Hand names avoid the banned word (G6): "Straight, nine high", "Two pair, eights and threes".
9. Whether leaving after a long wait keeps the game open, and how long it stays open, is not confirmed; the rules page says only that you may leave.
10. Store rating and wording need Legal and Compliance review before submission (G4).
