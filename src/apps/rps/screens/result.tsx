"use client";
/* The end of a game: the result sentence, how it ended, the final score and the whole record. */
import { defineScreen } from "../../kit/screens";
import { TopBar } from "../../kit/shell";
import { EmptyLine } from "../../kit/rows";
import { ResultBlock, type ResultOutcome } from "../../kit/result";
import { NotificationAskSheet } from "../../kit/compositions";
import { READ_REPLAY_LABEL, REPLAY_NOT_READY_LINE } from "../../kit/copy";
import type { AppModel } from "../../kit/types";
import { RpsPoints, RpsRecord, lengthText } from "../components";
import { picksOnly, scoreText, seriesOutcome, tally, verdictLine, type RpsRound } from "../rules";
import { RPS_PLAY_LABEL, RpsTabs, nameOf, noop, RpsShell } from "./common";

/** How the game ended. Only endings the platform has: every round played, a resignation, a claimed win. */
export type RpsEnding = "complete" | "resigned" | "claimed";

export type RpsResultProps = {
  readonly model: AppModel;
  readonly length: number;
  /** Every round played. The model's words are not shown here. */
  readonly rounds: readonly RpsRound[];
  readonly ending?: RpsEnding;
  /** The replay is not ready yet. */
  readonly saving?: boolean;
  /** The one notification ask, after the first finished game. */
  readonly askNotifications?: boolean;
  readonly onPlay?: () => void;
  readonly onReplay?: () => void;
};

/** The result sentence and the outcome, from the person's side. */
export function resultSentence({ model, length, rounds, ending = "complete" }: Pick<RpsResultProps, "model" | "length" | "rounds" | "ending">): { outcome: ResultOutcome; sentence: string; ending: string } {
  const name = nameOf(model);
  const score = tally(rounds);
  const at = rounds.length;
  if (ending === "resigned") return { outcome: "lost", sentence: `You resigned. ${name} won.`, ending: length === 1 ? "Resigned before the reveal." : `Resigned at round ${at + 1} of ${length}, ${scoreText(score)}.` };
  if (ending === "claimed") return { outcome: "won", sentence: "You claimed the win.", ending: length === 1 ? "No pick for two minutes." : `No pick for two minutes, round ${at + 1} of ${length}.` };
  const outcome = seriesOutcome(score);
  if (length === 1 && rounds[0]) {
    const verdict = verdictLine(rounds[0]);
    const sentence = outcome === "won" ? `You won. ${verdict}` : outcome === "lost" ? `${name} won. ${verdict}` : `A draw. ${verdict}`;
    return { outcome, sentence, ending: `1 round, ${scoreText(score)}.` };
  }
  const sentence = outcome === "won" ? "You won the series. Somewhere, a datacenter is embarrassed."
    : outcome === "lost" ? `${name} won the series.`
    : "A drawn series. Nobody read anybody.";
  return { outcome, sentence, ending: `${lengthText(length)}, ${scoreText(score)}.` };
}

/**
 * Whether the result offers the replay. A series that was resigned or claimed does not, until the
 * platform confirms such a series gets one (open question in docs/apps/rps.md).
 */
export function offersReplay(ending: RpsEnding = "complete"): boolean {
  return ending === "complete";
}

export function RpsResult(props: RpsResultProps) {
  const { model, length, rounds, ending = "complete", saving = false, askNotifications = false } = props;
  const name = nameOf(model);
  const score = tally(rounds);
  const { outcome, sentence, ending: endingLine } = resultSentence(props);
  const replay = offersReplay(ending);
  return (
    <RpsShell
      top={<TopBar title={name} subtitle={lengthText(length)} back={{ label: "Back to play", onBack: noop }} />}
      tabs={<RpsTabs current="play" />}
      overlay={askNotifications ? <NotificationAskSheet inline /> : undefined}
    >
      <ResultBlock
        outcome={outcome}
        sentence={sentence}
        ending={endingLine}
        primary={{ label: RPS_PLAY_LABEL, onPress: props.onPlay ?? noop }}
        secondary={replay && !saving ? { label: READ_REPLAY_LABEL, onPress: props.onReplay ?? noop } : undefined}
      >
        <dl className="app-rps-final">
          <div className="app-rps-final__side"><dt>You</dt><dd><RpsPoints halfPoints={score.you} /></dd></div>
          <div className="app-rps-final__side"><dt>{name}</dt><dd><RpsPoints halfPoints={score.model} /></dd></div>
        </dl>
        {rounds.length ? <RpsRecord rounds={picksOnly(rounds)} modelName={name} maxRows={10} /> : null}
        {replay && saving ? <EmptyLine>{REPLAY_NOT_READY_LINE}</EmptyLine> : null}
      </ResultBlock>
    </RpsShell>
  );
}

export const resultScreen = defineScreen<RpsResultProps>({ id: "result", name: "Result", group: "result", render: (props) => <RpsResult {...props} /> });
