import type { ScreenRegistry } from "../kit/screens";
import type { AppSoundCue } from "../kit/motion";
import { codeScreen, setupScreen, signInScreen, welcomeScreen } from "./screens/entry";
import { homeScreen, modelScreen, opponentsScreen, wakingScreen } from "./screens/choose";
import { playScreen } from "./screens/play";
import { resultScreen } from "./screens/result";
import { replayScreen } from "./screens/replay";
import { gamesScreen, notificationsScreen, rulesScreen, settingsScreen, shareScreen } from "./screens/more";

/* The rps app. Owned by the rps agent: edit only inside src/apps/rps/. See docs/apps.md and docs/apps/rps.md. */
export const game = "rps" as const;

/** Sound cues: the base set plus the seal of a pick and the reveal. Types only; no audio ships. */
export type RpsSoundCue = AppSoundCue<"seal" | "reveal">;

export * from "./rules";
export * from "./glyphs";
export * from "./components";
export { RPS_APP_NAME, RPS_GAME_NAME, RPS_PLAY_LABEL, RPS_RULES_TITLE, RPS_UNIT } from "./screens/common";
export { RpsWelcome, RpsShowcase, welcomeScreen, signInScreen, codeScreen, setupScreen, type RpsWelcomeProps, type RpsShowcaseRound, type RpsSignInProps, type RpsCodeProps, type RpsSetupProps } from "./screens/entry";
export { RpsHome, RpsOpponents, RpsModel, RpsWaking, RpsGameRows, RpsRibbon, gameDetail, homeScreen, opponentsScreen, modelScreen, wakingScreen } from "./screens/choose";
export type { RpsGameRow, RpsHomeProps, RpsOpponentsProps, RpsModelProps, RpsWakingProps, RpsActiveGame } from "./screens/choose";
export { RpsPlay, RPS_WAIT_STAGES, RPS_DUEL_RATIO, playScreen, type RpsPlayProps, type RpsPlayMoment } from "./screens/play";
export { RpsResult, resultSentence, offersReplay, resultScreen, type RpsResultProps, type RpsEnding } from "./screens/result";
export { RpsReplay, replayPositionText, replayScreen, RPS_PAIR_RATIO, type RpsReplayProps, type RpsReplayView } from "./screens/replay";
export { RpsGames, RpsSettings, RpsRules, RpsShare, RPS_RULES, shareDetail, gamesScreen, settingsScreen, notificationsScreen, rulesScreen, shareScreen } from "./screens/more";
export type { RpsGamesProps, RpsSettingsProps, RpsNotificationsProps, RpsShareProps } from "./screens/more";

/** Every screen of the app, in any order; walls sort by group. Each needs fixtures in catalogue/apps-fixtures/rps.tsx. */
export const screens: ScreenRegistry = [
  welcomeScreen, signInScreen, codeScreen, setupScreen, homeScreen, opponentsScreen, modelScreen, wakingScreen,
  playScreen, resultScreen, replayScreen, gamesScreen, settingsScreen, notificationsScreen, rulesScreen, shareScreen,
] as ScreenRegistry;
