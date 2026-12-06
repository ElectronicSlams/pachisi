/*
 * Boards area (register 3.8). Server-safe components have no directive; CardHand, HanabiHand,
 * ChessPlayBoard and ConnectFourPlayBoard are client components ("use client") and belong in
 * src/client.ts when the integrator wires the public entries. HeartsBoard, HanabiBoard and
 * GinRummyBoard import a client hand only for play mode.
 */
export { parseCardCode, cardName, hanabiCardName, hanabiColourName, type CardCode, type CardSuit, type HanabiCard, type HanabiColour, type ParsedCard } from "./cards";
export type { TableFrame, TableFrameSeat } from "./table-frame";
export { PlayingCard, CardFan, playingCardName, type PlayingCardProps, type PlayingCardFace, type CardFanProps } from "./playing-card";
export { CardTable, type CardTableProps, type CardTableSeat } from "./card-table";
export { CardHand, type CardHandProps, type PlayableCard } from "./card-hand";
export { HoldemBoard, describeHoldem, type HoldemBoardProps, type HoldemPosition, type HoldemSeat, type HoldemStreet } from "./holdem-board";
export { HeartsBoard, describeHearts, type HeartsBoardProps, type HeartsPosition, type HeartsSeat, type HeartsOwnHand } from "./hearts-board";
export { HanabiHand, hanabiKnownText, type HanabiHandProps, type HanabiKnown, type HanabiSlotActions } from "./hanabi-hand";
export { HanabiBoard, describeHanabi, type HanabiBoardProps, type HanabiPosition, type HanabiSeat, type HanabiOwnPlay } from "./hanabi-board";
export { GinRummyBoard, describeGinRummy, type GinRummyBoardProps, type GinRummyPosition, type GinRummySeat, type GinRummyOwnHand } from "./gin-rummy-board";
export { LiarsDiceBoard, Die, describeLiarsDice, type LiarsDiceBoardProps, type LiarsDicePosition, type LiarsDiceCup, type LiarsDiceBid } from "./liars-dice-board";
export { BattleshipBoard, describeBattleship, type BattleshipBoardProps, type BattleshipPosition, type BattleshipWaters, type BattleshipShot, type BattleshipCell } from "./battleship-board";
export { BackgammonBoard, describeBackgammon, type BackgammonBoardProps, type BackgammonPosition, type BackgammonPoint } from "./backgammon-board";
export { RpsBoard, describeRps, type RpsBoardProps, type RpsPosition, type RpsHand, type RpsThrow } from "./rps-board";
export { NegotiationBoard, describeNegotiation, type NegotiationBoardProps, type NegotiationPosition, type NegotiationOffer } from "./negotiation-board";
export { ChessPlayBoard, parsePlacement, type ChessPlayBoardProps, type ChessPlayPosition, type ChessLegalMove, type ChessPromotionPiece } from "./chess-play-board";
export { ConnectFourPlayBoard, type ConnectFourPlayBoardProps, type ConnectFourPlayPosition, type ConnectFourDisc } from "./connect-four-play-board";
