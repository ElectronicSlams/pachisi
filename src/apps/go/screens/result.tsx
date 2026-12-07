"use client";

import { NotificationAskSheet } from "../../kit/compositions";
import { APP_GAME_NAMES, READ_REPLAY_LABEL, REPLAY_NOT_READY_LINE, playLabel } from "../../kit/copy";
import { ViewSwitch } from "../../kit/controls";
import { modelDisplayName, recordText } from "../../kit/identity";
import { EmptyLine, RuledList, RuledRow } from "../../kit/rows";
import { ResultBlock } from "../../kit/result";
import { defineScreen } from "../../kit/screens";
import { SettingsRow } from "../../kit/settings";
import { AppShell, TopBar } from "../../kit/shell";
import { VISIBILITY_LABEL, VISIBILITY_OPTION_LABELS, type AppDate, type AppModel, type AppRecord, type AppVisibility } from "../../kit/types";
import { GoBoard } from "../board";
import { endingLine, GO_ENDINGS, SIDE_LABELS, type GoEnding } from "../copy";
import { areaOf, GoCountTable } from "../parts";
import { count, type GoColour } from "../rules";
import { GoTabs, lastPoint, noAction, type GoActionHandler, type GoBoardState } from "../shared";

export type GoResultProps = {
  readonly opponent: AppModel;
  readonly side: GoColour;
  readonly ending: GoEnding;
  /** Moves played. */
  readonly plies: number;
  readonly date: AppDate;
  /** The final position. Omitted when there is none to show. */
  readonly board?: GoBoardState | null;
  /**
   * The winning margin with komi, for endings decided by the count. With a board it is worked out from the board; this is
   * for a counted ending shown without one.
   */
  readonly margin?: number;
  /** The board shows who each point counts for (default) or the stones alone. */
  readonly view?: "count" | "stones";
  /** The person's record against this model after this game. Shown only for endings that are recorded. */
  readonly record?: AppRecord | null;
  readonly visibility: AppVisibility;
  /** The replay is still being published. */
  readonly replayPending?: boolean;
  readonly copied?: "SGF" | null;
  /** The one notification request, after the first finished game. */
  readonly askNotifications?: boolean;
  readonly onAction?: GoActionHandler;
};

export function GoResult({ opponent, side, ending, plies, date, board, margin, view = "count", record, visibility, replayPending = false, copied = null, askNotifications = false, onAction = noAction }: GoResultProps) {
  const name = modelDisplayName(opponent);
  const copy = GO_ENDINGS[ending];
  const counted = copy.counted && board ? count(board.board) : null;
  const shownMargin = counted ? counted.margin : margin ?? 0;
  return (
    <AppShell
      top={<TopBar title={name} subtitle={`${date.label}. You played ${SIDE_LABELS[side]}.`} back={{ label: "Back to the first screen", onBack: () => onAction({ type: "back" }) }} />}
      tabs={<GoTabs current="play" onAction={onAction} />}
      overlay={askNotifications ? (
        <NotificationAskSheet inline onAllow={() => onAction({ type: "allow-notifications" })} onNotNow={() => onAction({ type: "not-now" })} />
      ) : undefined}
      className="app-go"
    >
      <ResultBlock
        outcome={copy.outcome}
        sentence={copy.sentence(name, shownMargin)}
        ending={endingLine(ending, plies)}
        primary={{ label: playLabel(APP_GAME_NAMES.go), onPress: () => onAction({ type: "play" }) }}
        secondary={replayPending ? undefined : { label: READ_REPLAY_LABEL, onPress: () => onAction({ type: "replay" }) }}
        copies={[{ format: "SGF", label: "Copy the game as SGF", onCopy: () => onAction({ type: "copy-sgf" }) }]}
        copiedFormat={copied}
      >
        {board ? (
          <>
            <GoBoard board={board.board} last={lastPoint(board)} area={counted && view === "count" ? areaOf(board.board) : null} label={`Final position. You played ${SIDE_LABELS[side]}.`} />
            {counted ? <ViewSwitch label="Board" value={view} options={[{ value: "count", label: "Count" }, { value: "stones", label: "Stones" }]} onChange={(value) => onAction({ type: "area", value })} /> : null}
            {counted ? <GoCountTable count={counted} /> : null}
          </>
        ) : null}
        {replayPending ? <EmptyLine>{REPLAY_NOT_READY_LINE}</EmptyLine> : null}
        <RuledList label="This game">
          {copy.recorded && record ? <RuledRow trailing={<span className="app-mono">{recordText(record, undefined, { draws: false })}</span>}>{`Against ${name}`}</RuledRow> : null}
          <SettingsRow label={VISIBILITY_LABEL} value={VISIBILITY_OPTION_LABELS[visibility]} onPress={() => onAction({ type: "change-visibility" })} />
          <RuledRow onPress={() => onAction({ type: "new-opponent" })}>New opponent</RuledRow>
          {board ? <RuledRow onPress={() => onAction({ type: "share" })}>Share an image of this game</RuledRow> : null}
        </RuledList>
      </ResultBlock>
    </AppShell>
  );
}

export const resultScreen = defineScreen<GoResultProps>({ id: "result", name: "Result", group: "result", render: (props) => <GoResult {...props} /> });
