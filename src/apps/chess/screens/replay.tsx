"use client";

import { ViewSwitch } from "../../kit/controls";
import { REPLAY_SHARE_LABEL, REPLAY_SHEET_TITLE } from "../../kit/copy";
import { modelDisplayName } from "../../kit/identity";
import { AppSheet, Toast, copiedLine } from "../../kit/overlays";
import { FitSurface } from "../../kit/play";
import { PositionStrip, ReasoningPanel, ReplayControls, ReplayFooter } from "../../kit/replay";
import { CopyActions } from "../../kit/result";
import { RuledList, RuledRow } from "../../kit/rows";
import { defineScreen } from "../../kit/screens";
import { AppButton, AppShell, IconButton, TopBar } from "../../kit/shell";
import type { AppDate, AppModel } from "../../kit/types";
import { ChessBoard } from "../board";
import { moveLabel, moveSpoken, plySide, SIDE_LABELS, type ChessSide } from "../copy";
import { ChessMoveList, ChessStepHeader, ChessWords, namedSquares } from "../parts";
import { noAction, type ChessActionHandler, type ChessBoardState } from "../shared";

export type ChessReplayProps = {
  readonly opponent: AppModel;
  readonly side: ChessSide;
  readonly date: AppDate;
  /** The result as a short fact, shown over the moves: "Won, checkmate". */
  readonly result: string;
  /** Every half-move of the game, in standard notation. */
  readonly sans: readonly string[];
  /** The model's own words per half-move, or null. Always null on the person's half-moves. */
  readonly words: readonly (string | null)[];
  /** The half-move on the board: 0 is the start position. */
  readonly ply: number;
  /** The position after that half-move. */
  readonly board: ChessBoardState;
  readonly flipped?: boolean;
  readonly view?: "board" | "moves";
  readonly playing?: boolean;
  /** The share, copy and flip sheet. */
  readonly sheet?: boolean;
  /** The model's words on this move, open in full (after "Read the rest"). */
  readonly wordsOpen?: boolean;
  readonly copied?: "PGN" | "FEN" | null;
  readonly onAction?: ChessActionHandler;
};

/** A run of the model's moves without words around this half-move, and the next half-move with words. */
function silentRun(words: readonly (string | null)[], ply: number, side: ChessSide): { readonly length: number; readonly next: number | null } {
  const model = (i: number) => plySide(i) !== side;
  let length = 0;
  for (let i = ply; i >= 1 && !words[i - 1]; i -= 1) if (model(i)) length += 1;
  let next: number | null = null;
  for (let i = ply + 1; i <= words.length; i += 1) {
    if (words[i - 1]) { next = i; break; }
    if (model(i)) length += 1;
  }
  return { length, next };
}

/** Words longer than this run past two lines on a 320 px phone at large text: the fitted panel gets the "Read the rest" cue. */
const MORE_AFTER = 40;

export function ChessReplay({ opponent, side, date, result, sans, words, ply, board, flipped = false, view = "board", playing = false, sheet = false, wordsOpen = false, copied = null, onAction = noAction }: ChessReplayProps) {
  const name = modelDisplayName(opponent);
  const count = sans.length;
  const at = Math.min(Math.max(0, ply), count);
  const san = at ? sans[at - 1] ?? "" : "";
  const said = at ? words[at - 1] ?? null : null;
  const hasWords = words.map((w) => Boolean(w));
  const mine = at > 0 && plySide(at) === side;
  const kind = at === 0 ? "start" : mine ? "person" : said ? "words" : "none";
  const run = kind === "none" ? silentRun(words, at, side) : { length: 0, next: null };
  const orientation = (side === "black") !== flipped ? "black" : "white";
  const long = kind === "words" && (said?.length ?? 0) > MORE_AFTER;

  return (
    <AppShell
      fit
      top={<TopBar title={name} subtitle={date.label} back={{ label: "Back to your games", onBack: () => onAction({ type: "back" }) }} />}
      footer={(
        <ReplayFooter
          strip={(
            <PositionStrip
              count={count}
              index={at}
              words={hasWords}
              label="Move in the game"
              valueText={(i) => moveSpoken(i, sans[i - 1] ?? "", hasWords[i - 1] ?? false)}
              onSeek={(i) => onAction({ type: "seek", value: i })}
            />
          )}
          controls={(
            <ReplayControls
              compact
              atStart={at === 0}
              atEnd={at === count}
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
                <RuledRow onPress={() => onAction({ type: "share" })}>Share an image of this game</RuledRow>
              </RuledList>
              <CopyActions copies={[
                { format: "PGN", label: "Copy the game as PGN", onCopy: () => onAction({ type: "copy-pgn" }) },
                { format: "FEN", label: "Copy this position as FEN", onCopy: () => onAction({ type: "copy-fen" }) },
              ]} />
              <RuledList>
                <RuledRow onPress={() => onAction({ type: "flip" })}>Flip the board</RuledRow>
                <RuledRow onPress={() => onAction({ type: "close-more" })}>Close</RuledRow>
              </RuledList>
            </AppSheet>
          ) : null}
          {wordsOpen && kind === "words" && said ? (
            <AppSheet inline open title={moveLabel(at, san)} onClose={() => onAction({ type: "close-more" })}>
              <ReasoningPanel kind="words" speaker={name} words={<ChessWords words={said} />} />
              <AppButton variant="secondary" onPress={() => onAction({ type: "close-more" })}>Back to the board</AppButton>
            </AppSheet>
          ) : null}
          {copied ? <Toast>{copiedLine(copied)}</Toast> : null}
        </>
      )}
      className="app-chess app-chess-replay"
    >
      {view === "moves" ? (
        <>
          <p className="app-chess-replay__result">{`You played ${SIDE_LABELS[side]}. ${result}.`}</p>
          <ChessMoveList sans={sans} current={at} words={hasWords} maxRows={40} onSelect={(i) => onAction({ type: "seek", value: i })} />
        </>
      ) : (
        <>
          <FitSurface>
            <ChessBoard
              placement={board.placement}
              orientation={orientation}
              last={board.last}
              check={board.check}
              named={kind === "words" ? namedSquares(said) : []}
              label={`Chess board, ${moveSpoken(at, san)}.`}
            />
          </FitSurface>
          <ChessStepHeader ply={at} san={san} count={count} hasWords={kind === "words"} />
          <ReasoningPanel
            fit
            kind={kind}
            speaker={name}
            words={said ? <ChessWords words={said} /> : undefined}
            onMore={long ? () => onAction({ type: "read-more" }) : undefined}
            action={kind === "none" && run.next && run.length >= 4 ? <AppButton variant="link" onPress={() => onAction({ type: "next-words", value: run.next ?? 0 })}>Go to the next move with words</AppButton> : undefined}
          />
        </>
      )}
    </AppShell>
  );
}

export const replayScreen = defineScreen<ChessReplayProps>({ id: "replay", name: "Replay", group: "replay", render: (props) => <ChessReplay {...props} /> });
