import type { ScreenRegistry } from "../kit/screens";
import { homeScreen, modelScreen, opponentsScreen, setupScreen, signInCodeScreen, signInScreen, wakingScreen, welcomeScreen } from "./screens/start";
import { playScreen, replayScreen, resultScreen } from "./screens/game";
import { gamesScreen, notificationsScreen, rulesScreen, settingsScreen, shareScreen } from "./screens/more";

/* The holdem app. Owned by the holdem agent: edit only inside src/apps/holdem/. See docs/apps.md and docs/apps/holdem.md. */
export const game = "holdem" as const;

export * from "./rules";
export * from "./view";
export { SUIT_PATHS, SuitMark, HoldemCard, BoardCards, HoleCards, cardsSpoken, UNRECORDED_CARD_LABEL, type HoldemCardProps, type HoldemCardSize } from "./cards";
export {
  OrderMark, Figure, PlayersLedger, PotLine, BoardBlock, PlayBar, YourCards, PlayStatus, ActionMenu, HandsWonList, HoldemRecord,
  ledgerFromPlay, ledgerFromReplay, BOARD_RATIO,
} from "./surface";
export type { PlayersLedgerProps, HoldemLedgerRow, ActionMenuProps, HoldemRecordProps } from "./surface";
export { HoldemGameRow, LengthStepper, OpponentAvatars, HoldemTabs, namesList, handsText, LENGTHS, GAME_NAME, HOLDEM_TITLE, PLAY_LABEL } from "./parts";
export type { HoldemGameRowProps, HoldemTab } from "./parts";
export { welcomeScreen, signInScreen, signInCodeScreen, setupScreen, homeScreen, opponentsScreen, modelScreen, wakingScreen } from "./screens/start";
export type { WelcomeProps, HomeProps, ResumeGame, OpponentsProps, ModelPageProps, ModelGame, WakingProps, ShowcaseHand } from "./screens/start";
export { playScreen, resultScreen, replayScreen, wordsWithCards } from "./screens/game";
export type { PlayProps, PlayMoment, ResultProps, ReplayProps } from "./screens/game";
export { gamesScreen, settingsScreen, notificationsScreen, rulesScreen, shareScreen, HOLDEM_RULES, HAND_NAMES, HAND_NAMES_TITLE } from "./screens/more";
export type { GamesProps, SettingsProps, RulesProps, ShareProps, ShareHand } from "./screens/more";

/** Every screen of the app, in any order; walls sort by group. Each needs fixtures in catalogue/apps-fixtures/holdem.tsx. */
export const screens: ScreenRegistry = [
  welcomeScreen, signInScreen, signInCodeScreen, setupScreen, homeScreen, opponentsScreen, modelScreen, wakingScreen,
  playScreen, resultScreen, replayScreen, gamesScreen, settingsScreen, notificationsScreen, rulesScreen, shareScreen,
] as ScreenRegistry;
