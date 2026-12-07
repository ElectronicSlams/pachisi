import type { ScreenRegistry } from "../kit/screens";
import { codeScreen, setupScreen, signInScreen, welcomeScreen } from "./screens/entry";
import { homeScreen, modelScreen, opponentsScreen, wakingScreen } from "./screens/home";
import { playScreen } from "./screens/play";
import { gamesScreen, notificationsScreen, rulesScreen, settingsScreen, shareScreen } from "./screens/records";
import { replayScreen } from "./screens/replay";
import { resultScreen } from "./screens/result";

/* The chess app. Owned by the chess agent: edit only inside src/apps/chess/. See docs/apps.md and docs/apps/chess.md. */
export const game = "chess" as const;

export { ChessBoard, placementSquares, squareLabel, type ChessBoardProps, type ChessTarget } from "./board";
export { ChessPiece, CHESS_PIECE_PATHS, CHESS_PIECE_NAMES, pieceFromLetter, pieceName, piecesInWords, sortPieces, type ChessPieceKind, type ChessColour, type ChessPieceProps } from "./pieces";
export { ChessMoveList, CapturedRow, chessNameBar, PromotionSheet, ChessStepHeader, ChessWords, ChessOptionalField, splitWords, namedSquares, type ChessMoveListProps, type PromotionChoice, type PromotionSheetProps } from "./parts";
export { CHESS_ENDINGS, CHESS_RULES, CHESS_WAIT, CHESS_MOVE_LIMIT, CHESS_IDLE_DAYS, CHESS_IDLE_DAYS_WORDS, SIDE_LABELS, endingLine, moveLabel, moveSpoken, moveNumber, plySide, otherSide, waitStage, type ChessEnding, type ChessSide, type ChessWaitStage } from "./copy";
export { ChessTabs, type ChessAction, type ChessActionType, type ChessActionHandler, type ChessBoardState } from "./shared";
export { ChessWelcome, ChessSignIn, ChessCode, ChessSetup, welcomeScreen, signInScreen, codeScreen, setupScreen, type ChessWelcomeProps, type ChessSignInProps, type ChessCodeProps, type ChessSetupProps } from "./screens/entry";
export { ChessHome, ChessOpponents, ChessModelPage, ChessWaking, homeScreen, opponentsScreen, modelScreen, wakingScreen, START_PLACEMENT, type ChessHomeProps, type ChessOpponentsProps, type ChessModelProps, type ChessModelGame, type ChessWakingProps } from "./screens/home";
export { ChessPlay, playScreen, type ChessPlayProps, type ChessPlayPhase } from "./screens/play";
export { ChessResult, resultScreen, type ChessResultProps } from "./screens/result";
export { ChessReplay, replayScreen, type ChessReplayProps } from "./screens/replay";
export { ChessGames, ChessSettings, ChessNotifications, ChessRules, ChessShare, gamesScreen, settingsScreen, notificationsScreen, rulesScreen, shareScreen, type ChessGamesProps, type ChessGameRow, type ChessSettingsProps, type ChessNotificationsProps, type ChessShareProps } from "./screens/records";

/** Every screen of the app, in any order; walls sort by group. Each needs fixtures in catalogue/apps-fixtures/chess.tsx. */
export const screens: ScreenRegistry = [
  welcomeScreen, signInScreen, codeScreen, setupScreen, homeScreen, opponentsScreen, modelScreen, wakingScreen,
  playScreen, resultScreen, replayScreen, gamesScreen, settingsScreen, notificationsScreen, rulesScreen, shareScreen,
] as ScreenRegistry;
