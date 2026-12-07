"use client";

import { REPLAY_SHARE_LABEL, REPLAY_SHEET_TITLE } from "../../kit/copy";
import { ViewSwitch } from "../../kit/controls";
import { modelDisplayName } from "../../kit/identity";
import { AppSheet, Toast, copiedLine } from "../../kit/overlays";
import { FitSurface } from "../../kit/play";
import { PositionStrip, ReasoningPanel, ReplayControls, ReplayFooter } from "../../kit/replay";
import { CopyActions } from "../../kit/result";
import { RuledList, RuledRow } from "../../kit/rows";
import { defineScreen } from "../../kit/screens";
import { AppButton, AppShell, IconButton, TopBar } from "../../kit/shell";
import type { AppDate, AppModel } from "../../kit/types";
import { GoBoard } from "../board";
import { moveSpoken, SIDE_LABELS } from "../copy";
import { areaOf, GoCountTable, GoMoveList, GoNamedLine, GoStepHeader, GoTotals, GoWords, moveNumbers, namedPoints } from "../parts";
import { count, moverOf, type GoColour, type GoMove } from "../rules";
import { lastPoint, noAction, type GoActionHandler, type GoBoardState } from "../shared";

/** Words longer than this run past two lines on a 320 px phone at 200% text: the panel shows "Read the rest". */
const MORE_AFTER = 40;

export type GoReplayProps = {
  readonly opponent: AppModel;
  readonly side: GoColour;
  readonly date: AppDate;
  /** The result as a short fact, on the moves view: "Lost, two passes". */
  readonly result: string;
  /** Every move of the game: points or "pass". */
  readonly moves: readonly GoMove[];
  /** The model's own words per move, or null. Always null on the person's moves. */
  readonly words: readonly (string | null)[];
  /** The move on the board: 0 is the empty board. */
  readonly ply: number;
  /** The position after that move. */
  readonly board: GoBoardState;
  /** The game ended by counting the board: the last step shows the count. */
  readonly counted?: boolean;
  /** At the last step of a counted game: the board shows who each point counts for (default) or the stones alone. */
  readonly area?: "count" | "stones";
  readonly view?: "board" | "moves";
  readonly coordinates?: boolean;
  readonly playing?: boolean;
  /** The share and copy sheet. */
  readonly sheet?: boolean;
  readonly copied?: "SGF" | null;
  readonly onAction?: GoActionHandler;
};

/** A run of the model's moves without words around this move, and the next move with words. */
function silentRun(words: readonly (string | null)[], ply: number, side: GoColour): { readonly length: number; readonly next: number | null } {
  const model = (i: number) => moverOf(i) !== side;
  let length = 0;
  for (let i = ply; i >= 1 && !words[i - 1]; i -= 1) if (model(i)) length += 1;
  let next: number | null = null;
  for (let i = ply + 1; i <= words.length; i += 1) {
    if (words[i - 1]) { next = i; break; }
    if (model(i)) length += 1;
  }
  return { length, next };
}

export function GoReplay({ opponent, side, date, result, moves, words, ply, board, counted = false, area = "count", view = "board", coordinates = true, playing = false, sheet = false, copied = null, onAction = noAction }: GoReplayProps) {
  const name = modelDisplayName(opponent);
  const total = moves.length;
  const at = Math.min(Math.max(0, ply), total);
  const move = at ? moves[at - 1] ?? null : null;
  const said = at ? words[at - 1] ?? null : null;
  const hasWords = words.map((w) => Boolean(w));
  const mine = at > 0 && moverOf(at) === side;
  const kind = at === 0 ? "start" : mine ? "person" : said ? "words" : "none";
  const run = kind === "none" ? silentRun(words, at, side) : { length: 0, next: null };
  const who = at === 0 ? "" : mine ? "You" : name;
  const finalCount = counted && at === total ? count(board.board) : null;
  const showArea = finalCount !== null && area === "count";

  return (
    <AppShell
      fit
      top={<TopBar title={name} subtitle={date.label} back={{ label: "Back to your games", onBack: () => onAction({ type: "back" }) }} />}
      footer={(
        <ReplayFooter
          strip={(
            <PositionStrip
              count={total}
              index={at}
              words={hasWords}
              label="Move in the game"
              valueText={(i) => moveSpoken(i, moves[i - 1] ?? null, hasWords[i - 1] ?? false)}
              onSeek={(i) => onAction({ type: "seek", value: i })}
            />
          )}
          controls={(
            <ReplayControls
              compact
              atStart={at === 0}
              atEnd={at === total}
              playing={playing}
              onFirst={() => onAction({ type: "first" })}
              onPrevious={() => onAction({ type: "previous" })}
              onNext={() => onAction({ type: "next" })}
              onLast={() => onAction({ type: "last" })}
              onTogglePlay={() => onAction({ type: "toggle-play" })}
            />
          )}
          view={<ViewSwitch label="View" value={view} options={[{ value: "board", label: "Board" }, { value: "moves", label: "Moves" }]} onChange={(value) => onAction({ type: "view", value })} />}
          share={<IconButton icon="share" label={REPLAY_SHARE_LABEL} onPress={() => onAction({ type: "more" })} />}
        />
      )}
      overlay={(
        <>
          {sheet ? (
            <AppSheet inline open title={REPLAY_SHEET_TITLE} onClose={() => onAction({ type: "close-more" })}>
              <RuledList>
                <RuledRow onPress={() => onAction({ type: "share" })}>Share this position as an image</RuledRow>
              </RuledList>
              <CopyActions copies={[{ format: "SGF", label: "Copy the game as SGF", onCopy: () => onAction({ type: "copy-sgf" }) }]} />
              <RuledList>
                <RuledRow onPress={() => onAction({ type: "coordinates" })}>{coordinates ? "Hide coordinates" : "Show coordinates"}</RuledRow>
                {counted ? <RuledRow onPress={() => onAction({ type: "area", value: area === "count" ? "stones" : "count" })}>{area === "count" ? "Hide the count" : "Show the count"}</RuledRow> : null}
                <RuledRow onPress={() => onAction({ type: "close-more" })}>Close</RuledRow>
              </RuledList>
            </AppSheet>
          ) : null}
          {copied ? <Toast>{copiedLine(copied)}</Toast> : null}
        </>
      )}
      className="app-go app-go-replay"
    >
      {view === "moves" ? (
        <>
          <FitSurface>
            <GoBoard board={board.board} numbers={moveNumbers(board.board, moves, at)} coordinates={coordinates} label={`Moves on the board, ${moveSpoken(at, move)}`} />
          </FitSurface>
          <div className="app-go-replay-moves" tabIndex={0} role="group" aria-label="Moves and the count">
            <GoMoveList moves={moves} current={at} words={hasWords} onSelect={(i) => onAction({ type: "seek", value: i })} />
            {finalCount ? <GoCountTable count={finalCount} /> : null}
            <p className="app-go-replay-result">{`You played ${SIDE_LABELS[side]}. ${result}.`}</p>
          </div>
        </>
      ) : (
        <>
          <FitSurface>
            <GoBoard
              board={board.board}
              last={lastPoint(board)}
              removed={board.removed}
              named={kind === "words" ? namedPoints(said).map((n) => n.point) : []}
              area={showArea ? areaOf(board.board) : null}
              coordinates={coordinates}
              label={`Go board, ${moveSpoken(at, move)}.`}
            />
          </FitSurface>
          <GoStepHeader ply={at} move={move} who={who} count={total} hasWords={kind === "words"} />
          {finalCount ? <GoTotals count={finalCount} /> : null}
          {kind === "words" ? <GoNamedLine words={said} except={typeof move === "number" ? move : null} /> : null}
          <ReasoningPanel
            fit
            kind={kind}
            speaker={name}
            personLine={move === "pass" ? "You passed." : "Your move."}
            words={said ? <GoWords words={said} /> : undefined}
            onMore={said && said.length > MORE_AFTER ? () => onAction({ type: "read-rest" }) : undefined}
            action={kind === "none" && run.next && run.length >= 4 ? <AppButton variant="link" onPress={() => onAction({ type: "next-words", value: run.next ?? 0 })}>Go to the next move with words</AppButton> : undefined}
          />
        </>
      )}
    </AppShell>
  );
}

export const replayScreen = defineScreen<GoReplayProps>({ id: "replay", name: "Replay", group: "replay", render: (props) => <GoReplay {...props} /> });
