"use client";

import type { ReactNode } from "react";
import { ConnectionAction, ConnectionStatus } from "../../kit/compositions";
import { RESIGN_CONFIRM, sendingLine } from "../../kit/copy";
import { AppSheet, ConfirmDialog, Toast, copiedLine } from "../../kit/overlays";
import { PlayArea, StatusLine, WaitChoice, WaitIndicator } from "../../kit/play";
import { RuledList, RuledRow } from "../../kit/rows";
import { defineScreen } from "../../kit/screens";
import { ActionRow, AppButton, AppShell, IconButton } from "../../kit/shell";
import { modelDisplayName } from "../../kit/identity";
import type { AppModel } from "../../kit/types";
import { ChessBoard, type ChessTarget } from "../board";
import { moveNumber, moveSpoken, plySide, SIDE_LABELS, waitStage, type ChessSide } from "../copy";
import { ChessMoveList, chessNameBar, PromotionSheet, type PromotionChoice } from "../parts";
import { noAction, type ChessActionHandler, type ChessBoardState } from "../shared";

export type ChessPlayPhase =
  /** The board takes the person's move. */
  | "your-move"
  /** The person's move is shown and on its way; taken back if refused. */
  | "sending"
  /** The model is to move: the wait stage follows waitSeconds (10, 30, 120). */
  | "model"
  /** Looking at an earlier move; the board takes no moves. */
  | "viewing"
  /** Connection lost under 8 seconds. Nothing is sent. */
  | "reconnecting"
  /** Connection lost over 8 seconds. The board pauses; no move is queued. */
  | "offline"
  /** Sign-in expired. */
  | "signed-out"
  /** The server has not confirmed the person's last move. */
  | "unconfirmed"
  /** The game changed on another device; the latest position is loaded. */
  | "changed"
  /** The last move ended the game; the result follows. */
  | "over";

export type ChessPlayProps = {
  readonly opponent: AppModel;
  /** The person's side. The board is turned to it unless flipped. */
  readonly side: ChessSide;
  /** The manual flip. The name bars move with the board. */
  readonly flipped?: boolean;
  /** The position on the board (the viewed one while viewing). */
  readonly board: ChessBoardState;
  /** Every half-move played, in standard notation. */
  readonly sans: readonly string[];
  /** The half-move being viewed, while phase is "viewing". */
  readonly viewing?: number;
  /** Pieces taken by each side so far (FEN letters), from the move history. */
  readonly captured: { readonly white: readonly string[]; readonly black: readonly string[] };
  /** Material on the board, White minus Black, in pawn points. */
  readonly material: number;
  readonly phase: ChessPlayPhase;
  /** Seconds the model has been on its move, measured by the app. */
  readonly waitSeconds?: number;
  /** A chosen piece and its legal targets (tap then tap). */
  readonly selection?: { readonly square: string; readonly targets: readonly ChessTarget[] } | null;
  /** A piece being dragged, the square under the finger and its legal targets. */
  readonly drag?: { readonly from: string; readonly over: string | null; readonly targets: readonly ChessTarget[] } | null;
  /** The server offers a draw claim this turn (threefold repetition or the 50-move rule). */
  readonly drawClaim?: boolean;
  /** A line from the server, verbatim, under a connection state. */
  readonly serverLine?: string;
  /** How the game just ended, while phase is "over": "Checkmate." */
  readonly overLine?: string;
  readonly overlay?: "menu" | "resign" | "score" | "promotion" | null;
  readonly promotionFocus?: PromotionChoice;
  /** The format just copied from the menu. */
  readonly copied?: "PGN" | "FEN" | null;
  readonly onAction?: ChessActionHandler;
};

export function ChessPlay(props: ChessPlayProps) {
  const {
    opponent, side, flipped = false, board, sans, viewing, captured, material, phase, waitSeconds = 0, selection = null, drag = null,
    drawClaim = false, serverLine, overLine = "Checkmate.", overlay = null, promotionFocus = "q", copied = null, onAction = noAction,
  } = props;
  const name = modelDisplayName(opponent);
  const played = sans.length;
  const lastSan = sans[played - 1] ?? "";
  const lastBy = played ? plySide(played) : null;
  const opponentSide: ChessSide = side === "white" ? "black" : "white";
  const viewingPly = phase === "viewing" ? viewing ?? played : played;
  const sideToMove: ChessSide = played % 2 === 0 ? "white" : "black";
  const personToMove = phase !== "model" && phase !== "over" && sideToMove === side;
  const modelToMove = phase === "model";
  const stage = waitStage(waitSeconds);
  const orientation = (side === "black") !== flipped ? "black" : "white";
  const lead = material * (side === "white" ? 1 : -1);
  const interactive = (phase === "your-move" || phase === "changed") && !overlay;
  const dim = phase === "offline" || phase === "signed-out";
  const inCheck = Boolean(board.check) && personToMove;
  const connection = phase === "reconnecting" || phase === "offline" || phase === "signed-out" || phase === "changed" || phase === "unconfirmed" ? phase : null;

  let status: ReactNode;
  if (connection) status = <ConnectionStatus state={connection} secondary={serverLine ?? (connection === "unconfirmed" && lastSan ? `You played ${lastSan}.` : undefined)} />;
  else if (phase === "your-move") {
    const fact = lastBy === opponentSide ? `${name} played ${lastSan}.` : `Move ${moveNumber(played + 1)}.`;
    status = inCheck ? <StatusLine primary="Check." secondary={fact} tone="alert" /> : <StatusLine primary="Your move." secondary={fact} />;
  } else if (phase === "sending") status = <StatusLine primary={sendingLine("move")} secondary={`You played ${lastSan}.`} />;
  else if (phase === "model") {
    if (stage === "to-move") status = <StatusLine who={name} primary="to move." secondary={lastSan ? `You played ${lastSan}.` : undefined} />;
    else if (stage === "thinking") status = <StatusLine who={name} primary="is thinking." secondary={<WaitIndicator seconds={waitSeconds} />} />;
    else if (stage === "keep-or-leave") status = <StatusLine primary="Still thinking." secondary={<WaitIndicator seconds={waitSeconds} />} />;
    else status = <StatusLine primary="Two minutes, no move." secondary={<WaitIndicator seconds={waitSeconds} />} />;
  } else if (phase === "viewing") status = <StatusLine primary={viewingPly ? `Looking at move ${moveNumber(viewingPly)}.` : "Looking at the start."} />;
  else status = <StatusLine primary={overLine} secondary={lastBy === side ? `You played ${lastSan}.` : `${name} played ${lastSan}.`} />;

  const context: ReactNode = phase === "model" && stage === "keep-or-leave"
    ? <WaitChoice compact stage="keep-or-leave" onKeepWaiting={() => onAction({ type: "keep-waiting" })} onLeave={() => onAction({ type: "leave" })} />
    : phase === "model" && stage === "keep-or-claim"
      ? <WaitChoice compact stage="keep-or-claim" onKeepWaiting={() => onAction({ type: "keep-waiting" })} onLeave={() => onAction({ type: "leave" })} onClaim={() => onAction({ type: "claim-win" })} />
      : connection ? <ConnectionAction state={connection} onRetry={() => onAction({ type: "retry" })} onSignIn={() => onAction({ type: "sign-in" })} onSendAgain={() => onAction({ type: "retry-move" })} />
        : phase === "viewing" ? <ActionRow compact><AppButton size="sm" grow onPress={() => onAction({ type: "back-to-game" })}>Back to the game</AppButton></ActionRow>
          : drawClaim && phase === "your-move" ? <ActionRow compact><AppButton variant="secondary" size="sm" grow onPress={() => onAction({ type: "claim-draw" })}>Claim a draw</AppButton></ActionRow>
            : null;
  const waiting = phase === "model" && (stage === "keep-or-leave" || stage === "keep-or-claim");
  const footer = (
    <>
      {context}
      {waiting ? null : (
        <div className="app-chess-bar">
          <IconButton icon="previous" label="Back one move" disabled={viewingPly === 0} onPress={() => onAction({ type: "step-back" })} />
          <IconButton icon="next" label="Forward one move" disabled={viewingPly >= played} onPress={() => onAction({ type: "step-forward" })} />
          <IconButton icon="list" label="Moves" onPress={() => onAction({ type: "open-score" })} />
          <span className="app-chess-bar__gap" />
          <IconButton icon="flip" label="Flip the board" pressed={flipped} onPress={() => onAction({ type: "flip" })} />
          <IconButton icon="menu" label="Game menu" onPress={() => onAction({ type: "menu" })} />
        </div>
      )}
    </>
  );

  const targets = drag?.targets ?? selection?.targets ?? [];
  const overlayNode = overlay === "menu" ? (
    <AppSheet inline open title="Game" onClose={() => onAction({ type: "close-menu" })}>
      <RuledList>
        <RuledRow onPress={() => onAction({ type: "rules" })}>How chess works here</RuledRow>
        <RuledRow onPress={() => onAction({ type: "flip" })}>Flip the board</RuledRow>
        <RuledRow onPress={() => onAction({ type: "copy-pgn" })} trailing={<span className="app-mono">PGN</span>}>Copy the game as PGN</RuledRow>
        <RuledRow onPress={() => onAction({ type: "copy-fen" })} trailing={<span className="app-mono">FEN</span>}>Copy this position as FEN</RuledRow>
        <RuledRow onPress={() => onAction({ type: "leave" })}>Leave for now</RuledRow>
        <RuledRow onPress={() => onAction({ type: "resign" })} tone="danger" disabled={dim}>Resign</RuledRow>
        <RuledRow onPress={() => onAction({ type: "close-menu" })}>Close</RuledRow>
      </RuledList>
    </AppSheet>
  ) : overlay === "resign" ? (
    <ConfirmDialog inline open {...RESIGN_CONFIRM} destructive onConfirm={() => onAction({ type: "confirm-resign" })} onCancel={() => onAction({ type: "keep-playing" })} />
  ) : overlay === "score" ? (
    <AppSheet inline open title="Moves" onClose={() => onAction({ type: "close-score" })}>
      <ChessMoveList sans={sans} current={viewingPly} pending={modelToMove} next={personToMove && phase !== "viewing"} maxRows={8} onSelect={(ply) => onAction({ type: "seek", value: ply })} />
      <AppButton variant="secondary" onPress={() => onAction({ type: "close-score" })}>Back to the board</AppButton>
    </AppSheet>
  ) : overlay === "promotion" ? (
    <PromotionSheet inline colour={side} focus={promotionFocus} onChoose={(choice) => onAction({ type: "promote", value: choice })} onCancel={() => onAction({ type: "unpromote" })} />
  ) : null;

  return (
    <AppShell
      fit
      label={`Game against ${name}`}
      footerStatus={status}
      footer={footer}
      overlay={<>{overlayNode}{copied ? <Toast>{copiedLine(copied)}</Toast> : null}</>}
      className="app-chess app-chess-play"
    >
      <PlayArea
        fit
        flipped={flipped}
        board={(
          <ChessBoard
            placement={board.placement}
            orientation={orientation}
            last={board.last}
            check={board.check}
            selected={drag?.from ?? selection?.square ?? null}
            targets={targets}
            lifted={drag?.from ?? null}
            over={drag?.over ?? null}
            interactive={interactive}
            dim={dim}
            label={`Chess board${phase === "viewing" ? `, ${moveSpoken(viewingPly, sans[viewingPly - 1] ?? "")}` : ""}. You are ${SIDE_LABELS[side]}.`}
            onSquare={(square) => onAction({ type: "square", value: square })}
            onDragStart={(square) => onAction({ type: "drag-start", value: square })}
            onDragOver={(square) => onAction({ type: "drag-over", value: square ?? "" })}
            onDrop={(square) => onAction({ type: "drop", value: square ?? "" })}
          />
        )}
        near={chessNameBar({ name: "You", side, toMove: personToMove, captured: side === "white" ? captured.white : captured.black, lead: Math.max(0, lead) })}
        far={chessNameBar({ name, side: opponentSide, toMove: modelToMove, captured: side === "white" ? captured.black : captured.white, lead: Math.max(0, -lead) })}
      />
      <div className="app-chess-score">
        <ChessMoveList
          sans={sans}
          current={viewingPly}
          pending={modelToMove}
          next={personToMove && phase !== "viewing"}
          window={1}
          onSelect={(ply) => onAction({ type: "seek", value: ply })}
        />
      </div>
    </AppShell>
  );
}

export const playScreen = defineScreen<ChessPlayProps>({ id: "play", name: "Game in progress", group: "play", render: (props) => <ChessPlay {...props} /> });
