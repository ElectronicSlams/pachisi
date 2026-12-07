"use client";
/* The game in progress: the duel, the status, the picker under the thumb and the round record.
   Nothing on this screen can show the model's pick before the reveal or any of its words: the rounds
   it takes carry picks only (RpsPlayedRound), and the duel's open phase has no place for a model pick. */
import type { ReactNode } from "react";
import { defineScreen } from "../../kit/screens";
import { IconButton, TopBar } from "../../kit/shell";
import { RuledList, RuledRow } from "../../kit/rows";
import { PlayArea, StatusLine, WaitChoice, WaitIndicator } from "../../kit/play";
import { AppSheet, ConfirmDialog } from "../../kit/overlays";
import { ModelAvatar } from "../../kit/identity";
import { ConnectionAction, ConnectionStatus } from "../../kit/compositions";
import { RESIGN_CONFIRM, sendingLine } from "../../kit/copy";
import type { AppModel } from "../../kit/types";
import { RpsDuel, RpsPicker, RpsPoints, RpsRecord, type RpsDuelProps, type RpsPickerProps } from "../components";
import { decidedWith, roundLabel, roundWinner, tally, verdictLine, type RpsPick, type RpsPlayedRound } from "../rules";
import { RPS_RULES_TITLE, RPS_UNIT, nameOf, noop, type RpsConnection, RpsShell } from "./common";

/** Seconds at which a model wait changes state: the same as chess. */
export const RPS_WAIT_STAGES = { slow: 10, choice: 30, claim: 120 } as const;

/** Width over height of the duel (two stacked slots), for the fitted play layout. */
export const RPS_DUEL_RATIO = 1.5;

export type RpsPlayMoment =
  /** The person picks. The model's slot is open or already sealed. */
  | "choose"
  /** The person's pick is on its way to the server. */
  | "sending"
  /** The person's pick is sealed; the model is to pick. */
  | "waiting"
  /** The last round has just been revealed; the next round's pick is open. */
  | "reveal";

export type RpsPlayProps = {
  readonly model: AppModel;
  readonly length: number;
  /** Rounds revealed so far: both picks only. A round with the model's words does not fit this type. */
  readonly rounds: readonly RpsPlayedRound[];
  readonly moment: RpsPlayMoment;
  /** In "choose": the model has already sealed its pick. */
  readonly modelSealed?: boolean;
  /** In "sending" and "waiting": the person's own pick. */
  readonly yourPick?: RpsPick | null;
  /** In "waiting": seconds the model has been picking, measured by the app. */
  readonly seconds?: number;
  readonly connection?: RpsConnection;
  /** One line when a pick is refused. */
  readonly error?: string | null;
  /** A line from the server, verbatim, under the connection line. */
  readonly serverLine?: string | null;
  readonly overlay?: "menu" | "resign" | null;
  readonly onPick?: (pick: RpsPick) => void;
  readonly onKeepWaiting?: () => void;
  readonly onLeave?: () => void;
  readonly onClaim?: () => void;
  readonly onMenu?: () => void;
};

function waitStatus(name: string, seconds: number): { primary: string; who?: string; secondary?: ReactNode } {
  if (seconds >= RPS_WAIT_STAGES.claim) return { primary: "Two minutes, no pick.", secondary: <WaitIndicator seconds={seconds} /> };
  if (seconds >= RPS_WAIT_STAGES.choice) return { primary: "Still picking.", secondary: <WaitIndicator seconds={seconds} /> };
  if (seconds >= RPS_WAIT_STAGES.slow) return { who: name, primary: "to pick.", secondary: <WaitIndicator seconds={seconds} /> };
  return { who: name, primary: "to pick." };
}

function roundTo(round: RpsPlayedRound, number: number, name: string): string {
  const winner = roundWinner(round);
  if (winner === "draw") return `Round ${number} drawn.`;
  return `Round ${number} to ${winner === "you" ? "you" : name}.`;
}

export function RpsPlay(props: RpsPlayProps) {
  const { model, length, moment, modelSealed = false, yourPick = null, seconds = 0, connection = "online", error = null, serverLine = null, overlay = null } = props;
  const name = nameOf(model);
  /* Copy the two picks only, whatever the host passed at run time. */
  const rounds: RpsPlayedRound[] = props.rounds.map(({ you, model: theirs }) => ({ you, model: theirs }));
  const score = tally(rounds);
  const last = rounds[rounds.length - 1];
  const finished = rounds.length >= length;
  const playing = rounds.length + 1;
  const online = connection === "online";
  /* These states take the picker away; "changed" leaves it, on the game as it now stands. */
  const blocked = connection === "offline" || connection === "signed-out" || connection === "reconnecting" || connection === "unconfirmed";
  const revealing = moment === "reveal" && !!last;

  const duel: RpsDuelProps = revealing
    ? { phase: "revealed", round: last, modelName: name, roundLabel: `Round ${rounds.length} of ${length}` }
    : {
      phase: "open",
      modelName: name,
      roundLabel: roundLabel(playing, length),
      model: moment === "choose" ? (modelSealed ? "sealed" : "open") : "open",
      you: moment === "choose" || !yourPick ? { state: "open" } : { state: moment === "sending" ? "sending" : "sealed", pick: yourPick },
    };

  let status: ReactNode;
  if (!online) status = <ConnectionStatus state={connection} unit={RPS_UNIT} secondary={serverLine ?? undefined} />;
  else if (error) status = <StatusLine primary={error} tone="alert" />;
  else if (revealing) {
    const decided = decidedWith(rounds, length);
    const left = length - rounds.length;
    status = <StatusLine primary={verdictLine(last)} secondary={decided ? `${roundTo(last, rounds.length, name)} Series decided, ${left} to play.` : roundTo(last, rounds.length, name)} />;
  } else if (moment === "choose") status = <StatusLine primary="Your pick." secondary={modelSealed ? `${name} has picked.` : undefined} />;
  else if (moment === "sending") status = <StatusLine primary={sendingLine("pick")} />;
  else {
    const wait = waitStatus(name, seconds);
    status = <StatusLine who={wait.who} primary={wait.primary} secondary={wait.secondary} />;
  }

  const waitStage = online && moment === "waiting" && seconds >= RPS_WAIT_STAGES.choice ? (seconds >= RPS_WAIT_STAGES.claim ? "keep-or-claim" : "keep-or-leave") : null;
  const pickerState: RpsPickerProps["state"] = blocked || (moment === "reveal" && finished) ? "off"
    : moment === "choose" || moment === "reveal" ? "choose"
    : moment === "sending" ? "sending" : "sealed";
  const connectionControl = connection === "online" || connection === "reconnecting" || connection === "changed" ? null : <ConnectionAction state={connection} onRetry={noop} onSignIn={noop} onSendAgain={noop} />;
  const footer = waitStage
    ? <WaitChoice compact stage={waitStage} onKeepWaiting={props.onKeepWaiting ?? noop} onLeave={props.onLeave ?? noop} onClaim={props.onClaim ?? noop} />
    : connectionControl ?? <RpsPicker state={pickerState} chosen={moment === "sending" || moment === "waiting" ? yourPick : null} onPick={props.onPick} />;

  /* "to pick" marks whose pick is open now. During a reveal the duel shows the round just played, so neither bar says "to pick" over it. */
  const youToPick = online && moment === "choose";
  const modelToPick = online && ((moment === "choose" && !modelSealed) || moment === "waiting");
  const pending = finished ? null : {
    you: moment === "sending" || moment === "waiting" ? yourPick : null,
    model: moment === "choose" && modelSealed ? "sealed" as const : "open" as const,
  };

  return (
    <RpsShell
      fit
      className="app-rps-play"
      top={<TopBar title={roundLabel(Math.min(playing, length), length)} actions={<IconButton icon="menu" label="Game menu" onPress={props.onMenu ?? noop} expanded={overlay === "menu"} />} />}
      footerStatus={status}
      footer={footer}
      overlay={overlay === "resign"
        ? <ConfirmDialog inline open destructive question={RESIGN_CONFIRM.question} confirmLabel={RESIGN_CONFIRM.confirmLabel} cancelLabel={RESIGN_CONFIRM.cancelLabel} onConfirm={noop} onCancel={noop} />
        : overlay === "menu" ? (
          <AppSheet inline open onClose={noop} title="Game">
            <RuledList>
              <RuledRow onPress={noop}>{RPS_RULES_TITLE}</RuledRow>
              <RuledRow onPress={noop}>Leave for now</RuledRow>
              <RuledRow onPress={noop} tone="danger">Resign</RuledRow>
              <RuledRow onPress={noop}>Close</RuledRow>
            </RuledList>
          </AppSheet>
        ) : undefined}
    >
      <PlayArea
        fit
        ratio={RPS_DUEL_RATIO}
        board={<RpsDuel {...duel} />}
        far={{ name, avatar: <ModelAvatar model={model} />, toMove: modelToPick, toMoveLabel: "to pick", end: <RpsPoints halfPoints={score.model} /> }}
        near={{ name: "You", toMove: youToPick, toMoveLabel: "to pick", end: <RpsPoints halfPoints={score.you} /> }}
      />
      <div className="app-rps-play__record">
        <RpsRecord rounds={rounds} modelName={name} pending={pending} maxRows={6} />
      </div>
    </RpsShell>
  );
}

export const playScreen = defineScreen<RpsPlayProps>({ id: "play", name: "Game in progress", group: "play", render: (props) => <RpsPlay {...props} /> });
