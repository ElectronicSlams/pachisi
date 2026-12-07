"use client";

import { NotificationAskSheet } from "../../kit/compositions";
import { APP_GAME_NAMES, playLabel, READ_REPLAY_LABEL, REPLAY_NOT_READY_LINE } from "../../kit/copy";
import { modelDisplayName, recordText } from "../../kit/identity";
import { EmptyLine, RuledList, RuledRow } from "../../kit/rows";
import { ResultBlock } from "../../kit/result";
import { defineScreen } from "../../kit/screens";
import { SettingsRow } from "../../kit/settings";
import { AppShell, TopBar } from "../../kit/shell";
import { VISIBILITY_LABEL, VISIBILITY_OPTION_LABELS, type AppDate, type AppModel, type AppRecord, type AppVisibility } from "../../kit/types";
import { ChessBoard } from "../board";
import { CHESS_ENDINGS, endingLine, SIDE_LABELS, type ChessEnding, type ChessSide } from "../copy";
import { ChessTabs, noAction, type ChessActionHandler, type ChessBoardState } from "../shared";

export type ChessResultProps = {
  readonly opponent: AppModel;
  readonly side: ChessSide;
  readonly ending: ChessEnding;
  /** Half-moves played. */
  readonly plies: number;
  readonly date: AppDate;
  /** The final position. Omitted when there is none to show. */
  readonly board?: ChessBoardState | null;
  /** The person's record against this model after this game. Shown only for endings that count. */
  readonly record?: AppRecord | null;
  readonly visibility: AppVisibility;
  /** The replay is still being published. */
  readonly replayPending?: boolean;
  readonly copied?: "PGN" | "FEN" | null;
  /** The one notification request, after the first finished game. */
  readonly askNotifications?: boolean;
  readonly onAction?: ChessActionHandler;
};

export function ChessResult({ opponent, side, ending, plies, date, board, record, visibility, replayPending = false, copied = null, askNotifications = false, onAction = noAction }: ChessResultProps) {
  const name = modelDisplayName(opponent);
  const copy = CHESS_ENDINGS[ending];
  return (
    <AppShell
      top={<TopBar title={name} subtitle={`${date.label}. You played ${SIDE_LABELS[side]}.`} back={{ label: "Back to the first screen", onBack: () => onAction({ type: "back" }) }} />}
      tabs={<ChessTabs current="play" onAction={onAction} />}
      overlay={askNotifications ? (
        <NotificationAskSheet inline onAllow={() => onAction({ type: "allow-notifications" })} onNotNow={() => onAction({ type: "not-now" })} />
      ) : undefined}
      className="app-chess"
    >
      <ResultBlock
        outcome={copy.outcome}
        sentence={copy.sentence(name)}
        ending={endingLine(ending, plies)}
        primary={{ label: playLabel(APP_GAME_NAMES.chess), onPress: () => onAction({ type: "play" }) }}
        secondary={replayPending ? undefined : { label: READ_REPLAY_LABEL, onPress: () => onAction({ type: "replay" }) }}
        copies={[
          { format: "PGN", label: "Copy the game as PGN", onCopy: () => onAction({ type: "copy-pgn" }) },
          { format: "FEN", label: "Copy this position as FEN", onCopy: () => onAction({ type: "copy-fen" }) },
        ]}
        copiedFormat={copied}
      >
        {board ? (
          <div className="app-chess-result-board">
            <ChessBoard placement={board.placement} last={board.last} check={board.check} orientation={side} coordinates={false} labelSquares={false} label={`Final position. You played ${SIDE_LABELS[side]}.`} />
          </div>
        ) : null}
        {replayPending ? <EmptyLine>{REPLAY_NOT_READY_LINE}</EmptyLine> : null}
        <RuledList label="This game">
          {copy.counted && record ? <RuledRow trailing={<span className="app-mono">{recordText(record)}</span>}>{`Against ${name}`}</RuledRow> : null}
          <SettingsRow label={VISIBILITY_LABEL} value={VISIBILITY_OPTION_LABELS[visibility]} onPress={() => onAction({ type: "change-visibility" })} />
          <RuledRow onPress={() => onAction({ type: "new-opponent" })}>New opponent</RuledRow>
          {board ? <RuledRow onPress={() => onAction({ type: "share" })}>Share an image of this game</RuledRow> : null}
        </RuledList>
      </ResultBlock>
    </AppShell>
  );
}

export const resultScreen = defineScreen<ChessResultProps>({ id: "result", name: "Result", group: "result", render: (props) => <ChessResult {...props} /> });
