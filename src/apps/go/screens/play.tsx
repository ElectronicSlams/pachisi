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
import { GoBoard } from "../board";
import { moveText, REFUSAL_LABELS, SIDE_LABELS, waitStage } from "../copy";
import { GoMoveList, goNameBar } from "../parts";
import { moverOf, otherColour, pointName, type GoColour, type GoMove, type GoRefusal } from "../rules";
import { lastPoint, noAction, type GoActionHandler, type GoBoardState } from "../shared";

export type GoPlayPhase =
  /** The board takes the person's stone. */
  | "your-move"
  /** The person's move is shown and on its way; taken back if refused. */
  | "sending"
  /** The model is to move: the wait stage follows waitSeconds (10, 30, 120). */
  | "model"
  /** Looking at an earlier move; the board takes no stones. */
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

export type GoPlayProps = {
  readonly opponent: AppModel;
  /** The person's colour. */
  readonly side: GoColour;
  /** The position on the board (the viewed one while viewing). */
  readonly board: GoBoardState;
  /** Every move played: points or "pass". */
  readonly moves: readonly GoMove[];
  /** The move being viewed, while phase is "viewing". */
  readonly viewing?: number;
  /** Stones each side has captured, for the position on the board. */
  readonly captures: { readonly black: number; readonly white: number };
  readonly phase: GoPlayPhase;
  /** Seconds the model has been on its move, measured by the app. */
  readonly waitSeconds?: number;
  /** The point the person has chosen and not yet placed, and why it is refused if it is. */
  readonly chosen?: { readonly point: number; readonly refusal?: GoRefusal | null } | null;
  /** Empty points the person may not play this turn (from the legal points), and why. */
  readonly refused?: Readonly<Record<number, GoRefusal>>;
  /** The coordinates setting. */
  readonly coordinates?: boolean;
  /** A line from the server, verbatim, under the state line. */
  readonly serverLine?: string;
  /** How the game just ended, while phase is "over": "Two passes." */
  readonly overLine?: string;
  /** "pass" asks to confirm the pass in the footer; after the model's pass it asks to pass and end the game. */
  readonly overlay?: "menu" | "resign" | "record" | "pass" | null;
  readonly copied?: "SGF" | null;
  readonly onAction?: GoActionHandler;
};

/** The colours whose latest move was a pass with no stone since. */
function passedSides(moves: readonly GoMove[]): Set<GoColour> {
  const out = new Set<GoColour>();
  for (let i = moves.length; i >= 1 && moves[i - 1] === "pass"; i -= 1) out.add(moverOf(i));
  return out;
}

/** "played D5", "played C1 and captured 2", "passed". */
function didText(move: GoMove, captured: number): string {
  if (move === "pass") return "passed";
  return captured ? `played ${moveText(move)} and captured ${captured}` : `played ${moveText(move)}`;
}

export function GoPlay(props: GoPlayProps) {
  const {
    opponent, side, board, moves, viewing, captures, phase, waitSeconds = 0, chosen = null, refused = {}, coordinates = true,
    serverLine, overLine = "Two passes.", overlay = null, copied = null, onAction = noAction,
  } = props;
  const name = modelDisplayName(opponent);
  const played = moves.length;
  const lastMove = moves[played - 1] ?? null;
  const lastBy = played ? moverOf(played) : null;
  const removedCount = board.removed?.length ?? 0;
  const opponentSide = otherColour(side);
  const viewingPly = phase === "viewing" ? viewing ?? played : played;
  const sideToMove = moverOf(played + 1);
  const personToMove = phase !== "model" && phase !== "over" && sideToMove === side;
  const modelToMove = phase === "model";
  const stage = waitStage(waitSeconds);
  const yourTurn = phase === "your-move" || phase === "changed";
  const connection = phase === "reconnecting" || phase === "offline" || phase === "signed-out" || phase === "unconfirmed" || phase === "changed" ? phase : null;
  /** The pass waits for its confirm in the footer; the board stays in view and takes no stones. */
  const passing = yourTurn && overlay === "pass";
  const interactive = yourTurn && !overlay;
  const dim = phase === "offline" || phase === "signed-out";
  const passed = passedSides(phase === "viewing" ? moves.slice(0, viewingPly) : moves);
  /** The model passed last: one more pass ends the game. */
  const endsOnPass = yourTurn && lastMove === "pass" && lastBy === opponentSide;
  const committing = interactive && chosen !== null;
  const moveNumber = `Move ${played + 1}.`;

  let status: ReactNode;
  if (passing) status = <StatusLine primary={endsOnPass ? "Pass and end the game?" : "Pass this turn?"} secondary={moveNumber} />;
  else if (committing && chosen.refusal) status = <StatusLine primary={`${pointName(chosen.point)}: ${REFUSAL_LABELS[chosen.refusal]}`} secondary={moveNumber} tone="alert" />;
  else if (connection) status = <ConnectionStatus state={connection} secondary={serverLine} />;
  else if (yourTurn) {
    if (lastMove === "pass" && lastBy === opponentSide) status = <StatusLine who={name} primary="passed." secondary={`${moveNumber} Your move.`} />;
    else status = <StatusLine primary="Your move." secondary={lastMove !== null && lastBy === opponentSide ? `${name} ${didText(lastMove, removedCount)}.` : moveNumber} />;
  } else if (phase === "sending") status = <StatusLine primary={sendingLine("move")} secondary={lastMove !== null ? `You ${didText(lastMove, removedCount)}.` : undefined} />;
  else if (phase === "model") {
    const yours = lastMove !== null && lastBy === side ? `You ${didText(lastMove, removedCount)}.` : undefined;
    if (stage === "to-move") status = <StatusLine who={name} primary="to move." secondary={yours} />;
    else if (stage === "thinking") status = <StatusLine who={name} primary="is thinking." secondary={<WaitIndicator seconds={waitSeconds} />} />;
    else if (stage === "keep-or-leave") status = <StatusLine primary="Still thinking." secondary={<WaitIndicator seconds={waitSeconds} />} />;
    else status = <StatusLine primary="Two minutes, no move." secondary={<WaitIndicator seconds={waitSeconds} />} />;
  } else if (phase === "viewing") status = <StatusLine primary={viewingPly ? `Looking at move ${viewingPly}.` : "Looking at the start."} />;
  else status = <StatusLine primary={overLine} secondary={lastMove !== null ? (lastBy === side ? `You ${didText(lastMove, removedCount)}.` : `${name} ${didText(lastMove, removedCount)}.`) : undefined} />;

  const steps = (
    <>
      <IconButton icon="previous" label="Back one move" disabled={viewingPly === 0} onPress={() => onAction({ type: "step-back" })} />
      <IconButton icon="next" label="Forward one move" disabled={viewingPly >= played} onPress={() => onAction({ type: "step-forward" })} />
    </>
  );
  /** Moves, the menu and Pass on one row at any text size; stepping back opens from the moves list. */
  const controls = (
    <div className="app-go-bar-controls">
      <IconButton icon="list" label="Moves" onPress={() => onAction({ type: "open-record" })} />
      <IconButton icon="menu" label="Game menu" onPress={() => onAction({ type: "menu" })} />
      <span className="app-go-bar-controls__gap" />
      {yourTurn ? <AppButton variant="secondary" size="sm" onPress={() => onAction({ type: "pass" })}>{endsOnPass ? "Pass and end the game" : "Pass"}</AppButton> : null}
    </div>
  );
  let footer: ReactNode = controls;
  if (passing) {
    footer = (
      <ActionRow compact>
        <AppButton variant="secondary" onPress={() => onAction({ type: "keep-playing" })}>Keep playing</AppButton>
        <AppButton onPress={() => onAction({ type: "confirm-pass" })}>{endsOnPass ? "Pass and end the game" : "Pass"}</AppButton>
      </ActionRow>
    );
  } else if (committing) {
    footer = (
      <ActionRow compact>
        <AppButton variant="secondary" onPress={() => onAction({ type: "clear-point" })}>Cancel</AppButton>
        <AppButton disabled={Boolean(chosen.refusal)} onPress={() => onAction({ type: "place", value: chosen.point })}>{`Place at ${pointName(chosen.point)}`}</AppButton>
      </ActionRow>
    );
  } else if (phase === "model" && (stage === "keep-or-leave" || stage === "keep-or-claim")) {
    footer = <WaitChoice compact stage={stage} onKeepWaiting={() => onAction({ type: "keep-waiting" })} onLeave={() => onAction({ type: "leave" })} onClaim={() => onAction({ type: "claim-win" })} />;
  } else if (phase === "viewing") {
    footer = <div className="app-go-bar-controls">{steps}<span className="app-go-bar-controls__gap" /><AppButton size="sm" onPress={() => onAction({ type: "back-to-game" })}>Back to the game</AppButton></div>;
  } else if (connection && connection !== "changed" && connection !== "reconnecting") {
    footer = <ConnectionAction state={connection} onRetry={() => onAction({ type: "retry" })} onSignIn={() => onAction({ type: "sign-in" })} onSendAgain={() => onAction({ type: "retry-move" })} />;
  }

  const overlayNode = overlay === "menu" ? (
    <AppSheet inline open title="Game" onClose={() => onAction({ type: "close-menu" })}>
      <RuledList>
        <RuledRow onPress={() => onAction({ type: "rules" })}>How Go works here</RuledRow>
        <RuledRow onPress={() => onAction({ type: "coordinates" })}>{coordinates ? "Hide coordinates" : "Show coordinates"}</RuledRow>
        <RuledRow onPress={() => onAction({ type: "copy-sgf" })} trailing={<span className="app-mono">SGF</span>}>Copy the game as SGF</RuledRow>
        <RuledRow onPress={() => onAction({ type: "leave" })}>Leave for now</RuledRow>
        <RuledRow onPress={() => onAction({ type: "resign" })} tone="danger" disabled={dim}>Resign</RuledRow>
        <RuledRow onPress={() => onAction({ type: "close-menu" })}>Close</RuledRow>
      </RuledList>
    </AppSheet>
  ) : overlay === "resign" ? (
    <ConfirmDialog inline open question={RESIGN_CONFIRM.question} confirmLabel={RESIGN_CONFIRM.confirmLabel} cancelLabel={RESIGN_CONFIRM.cancelLabel} destructive onConfirm={() => onAction({ type: "confirm-resign" })} onCancel={() => onAction({ type: "keep-playing" })} />
  ) : overlay === "record" ? (
    <AppSheet inline open title="Moves" onClose={() => onAction({ type: "close-record" })}>
      <GoMoveList moves={moves} current={viewingPly} pending={modelToMove} next={personToMove && phase !== "viewing"} maxRows={8} onSelect={(ply) => onAction({ type: "seek", value: ply })} />
      <AppButton variant="secondary" onPress={() => onAction({ type: "close-record" })}>Back to the board</AppButton>
    </AppSheet>
  ) : null;

  return (
    <AppShell
      fit
      label={`Game against ${name}`}
      footerStatus={status}
      footer={footer}
      overlay={<>{overlayNode}{copied ? <Toast>{copiedLine(copied)}</Toast> : null}</>}
      className="app-go"
    >
      <PlayArea
        fit
        board={(
          <GoBoard
            board={board.board}
            last={lastPoint(board)}
            removed={board.removed}
            chosen={committing ? { point: chosen.point, colour: side, refusal: chosen.refusal ?? null } : null}
            refused={interactive ? refused : {}}
            coordinates={coordinates}
            interactive={interactive}
            dim={dim}
            label={`Go board${phase === "viewing" ? `, move ${viewingPly}` : ""}. You are ${SIDE_LABELS[side]}.`}
            onPoint={(point) => onAction({ type: "point", value: point })}
          />
        )}
        near={goNameBar({ name: "You", colour: side, toMove: personToMove, captures: captures[side], passed: passed.has(side) })}
        far={goNameBar({ name, colour: opponentSide, toMove: modelToMove, captures: captures[opponentSide], passed: passed.has(opponentSide) })}
      />
    </AppShell>
  );
}

export const playScreen = defineScreen<GoPlayProps>({ id: "play", name: "Game in progress", group: "play", render: (props) => <GoPlay {...props} /> });
