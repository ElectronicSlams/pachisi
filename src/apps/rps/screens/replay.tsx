"use client";
/* The replay of the person's own game, one round per step: both picks, the score after the round,
   and what the model said it was doing that round. Shown only after the game is over. */
import { defineScreen } from "../../kit/screens";
import { AppButton, IconButton, TopBar } from "../../kit/shell";
import { RuledList, RuledRow } from "../../kit/rows";
import { AppSheet } from "../../kit/overlays";
import { FitSurface } from "../../kit/play";
import { ViewSwitch } from "../../kit/controls";
import { PositionStrip, ReasoningPanel, ReplayControls, ReplayFooter, ReplayStepHeader } from "../../kit/replay";
import { REPLAY_SHARE_LABEL, REPLAY_SHEET_TITLE } from "../../kit/copy";
import type { AppDate, AppModel } from "../../kit/types";
import { RpsPair, RpsRecord, lengthText } from "../components";
import { spokenRound, tally, verdictLine, type RpsRound } from "../rules";
import { nameOf, noop, RpsShell } from "./common";

/** Width over height of the two picks side by side, for the fitted replay layout. */
export const RPS_PAIR_RATIO = 2;
/** Words longer than this run past two lines on a 320 px phone at 200% text: the panel shows the "more" cue. */
const LONG_WORDS = 40;

export type RpsReplayView = "picks" | "rounds";

export type RpsReplayProps = {
  readonly model: AppModel;
  readonly date: AppDate;
  /** Every round of the finished game, with the model's words where it gave any. */
  readonly rounds: readonly RpsRound[];
  /** 0 is before the first round; n is round n. */
  readonly index: number;
  readonly view?: RpsReplayView;
  readonly sheet?: boolean;
  readonly playing?: boolean;
  readonly onSeek?: (index: number) => void;
  readonly onView?: (view: RpsReplayView) => void;
  readonly onMore?: () => void;
};

/** The one spoken form for a replay position: "Before round 1" or the round's spoken form. */
export function replayPositionText(rounds: readonly RpsRound[], index: number, modelName: string): string {
  const round = rounds[index - 1];
  return index <= 0 || !round ? "Before round 1" : spokenRound(round, index, modelName);
}

export function RpsReplay({ model, date, rounds, index, view = "picks", sheet = false, playing = false, onSeek, onView, onMore }: RpsReplayProps) {
  const name = nameOf(model);
  const count = rounds.length;
  const at = Math.min(Math.max(0, index), count);
  const round = at > 0 ? rounds[at - 1] : undefined;
  const score = tally(rounds.slice(0, at));
  const words = rounds.map((item) => !!item.words);
  const nextWithWords = words.findIndex((spoke, step) => spoke && step + 1 > at);
  const seek = onSeek ?? noop;
  const first = { name: "You", pick: round?.you ?? null, points: score.you };
  const second = { name, pick: round?.model ?? null, points: score.model };
  return (
    <RpsShell
      fit
      className="app-rps-replay"
      top={<TopBar title={name} subtitle={<time dateTime={date.iso}>{date.label}</time>} back={{ label: "Back to your games", onBack: noop }} />}
      footer={(
        <ReplayFooter
          strip={<PositionStrip count={count} index={at} words={words} onSeek={seek} valueText={(step) => replayPositionText(rounds, step, name)} label="Round" />}
          controls={<ReplayControls compact unit="round" onFirst={noop} onPrevious={noop} onNext={noop} onLast={noop} onTogglePlay={noop} playing={playing} atStart={at === 0} atEnd={at === count} />}
          view={<ViewSwitch label="View" grow={false} value={view} options={[{ value: "picks", label: "Picks" }, { value: "rounds", label: "Rounds" }]} onChange={onView ?? noop} />}
          share={<IconButton icon="share" label={REPLAY_SHARE_LABEL} onPress={noop} expanded={sheet} />}
        />
      )}
      overlay={sheet ? (
        <AppSheet inline open onClose={noop} title={REPLAY_SHEET_TITLE}>
          <RuledList>
            {round ? <RuledRow onPress={noop}>Share this round as an image</RuledRow> : null}
            <RuledRow onPress={noop}>Share the game as an image</RuledRow>
            <RuledRow onPress={noop}>Close</RuledRow>
          </RuledList>
        </AppSheet>
      ) : undefined}
    >
      {view === "rounds" ? (
        <RpsRecord rounds={rounds} modelName={name} current={at} onSelect={seek} showWords />
      ) : (
        <>
          {/* The names sit inside the surface, under their slots, so they come out of the surface's height, not the words'. */}
          <FitSurface ratio={RPS_PAIR_RATIO}><RpsPair fill first={first} second={second} /></FitSurface>
          <ReplayStepHeader label={round ? `Round ${at} of ${count}` : "Start"} who={round ? verdictLine(round) : lengthText(count)} />
          {round ? (
            round.words
              ? <ReasoningPanel fit kind="words" speaker={name} words={round.words} unit="round" onMore={round.words.length > LONG_WORDS ? onMore ?? noop : undefined} />
              : <ReasoningPanel fit kind="none" unit="round" action={nextWithWords >= 0 ? <AppButton variant="link" onPress={() => seek(nextWithWords + 1)}>Go to the next round with words</AppButton> : undefined} />
          ) : <ReasoningPanel fit kind="start" startLine="Before round 1." />}
        </>
      )}
    </RpsShell>
  );
}

export const replayScreen = defineScreen<RpsReplayProps>({ id: "replay", name: "Replay", group: "replay", render: (props) => <RpsReplay {...props} /> });
