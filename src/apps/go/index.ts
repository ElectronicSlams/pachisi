import type { ScreenRegistry } from "../kit/screens";
import { codeScreen, setupScreen, signInScreen, welcomeScreen } from "./screens/entry";
import { homeScreen, modelScreen, opponentsScreen, wakingScreen } from "./screens/home";
import { playScreen } from "./screens/play";
import { gamesScreen, notificationsScreen, rulesScreen, settingsScreen, shareScreen } from "./screens/records";
import { replayScreen } from "./screens/replay";
import { resultScreen } from "./screens/result";

/* The go app. Owned by the go agent: edit only inside src/apps/go/. See docs/apps.md and docs/apps/go.md. */
export const game = "go" as const;

export {
  GO_SIZE, GO_POINTS, GO_KOMI, GO_MOVE_CAP, GO_COLUMNS, EMPTY_BOARD, STAR_POINTS, chainAt, colourOf, count, moverOf, neighbours, otherColour, play,
  pointFromName, pointName, pointsText, refusalAt, refusals, replay, stoneOf, toSgf,
  type GoColour, type GoCount, type GoMove, type GoOwner, type GoPlayResult, type GoPosition, type GoRefusal, type GoStone as GoStoneLetter,
} from "./rules";
export { GoStone, STONE_GEOMETRY, type GoStoneProps } from "./stones";
export { GoBoard, pointLabel, type GoBoardProps, type GoChosen } from "./board";
export {
  GoMoveList, CapturesRow, goNameBar, areaOf, moveNumbers, GoCountTable, GoTotals, GoStepHeader, splitWords, namedPoints, rowColumnPoint, ROW_COLUMN_BASE,
  GoWords, GoNamedLine, type GoMoveListProps, type WordPart,
} from "./parts";
export {
  GO_ENDINGS, GO_RULES, GO_WAIT, KOMI_TEXT, REFUSAL_LABELS, SIDE_LABELS, capturedSpoken, endingLine, moveSpoken, moveText, waitStage,
  type GoEnding, type GoEndingCopy, type GoWaitStage,
} from "./copy";
export { GoTabs, lastPoint, type GoAction, type GoActionType, type GoActionHandler, type GoBoardState } from "./shared";
export { GoWelcome, GoSignIn, GoCode, GoSetup, welcomeScreen, signInScreen, codeScreen, setupScreen, type GoWelcomeProps, type GoSignInProps, type GoCodeProps, type GoSetupProps } from "./screens/entry";
export { GoHome, GoOpponents, GoModelPage, GoWaking, homeScreen, opponentsScreen, modelScreen, wakingScreen, type GoHomeProps, type GoOpponentsProps, type GoModelProps, type GoModelGame, type GoWakingProps } from "./screens/home";
export { GoPlay, playScreen, type GoPlayProps, type GoPlayPhase } from "./screens/play";
export { GoResult, resultScreen, type GoResultProps } from "./screens/result";
export { GoReplay, replayScreen, type GoReplayProps } from "./screens/replay";
export { GoGames, GoSettings, GoNotifications, GoRules, GoShare, gamesScreen, settingsScreen, notificationsScreen, rulesScreen, shareScreen, type GoGamesProps, type GoGameRow, type GoSettingsProps, type GoNotificationsProps, type GoShareProps } from "./screens/records";

/** Every screen of the app, in any order; walls sort by group. Each needs fixtures in catalogue/apps-fixtures/go.tsx. */
export const screens: ScreenRegistry = [
  welcomeScreen, signInScreen, codeScreen, setupScreen, homeScreen, opponentsScreen, modelScreen, wakingScreen,
  playScreen, resultScreen, replayScreen, gamesScreen, settingsScreen, notificationsScreen, rulesScreen, shareScreen,
] as ScreenRegistry;
