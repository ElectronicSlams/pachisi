"use client";
/*
 * Hold'em during and after a game: play (every input and wait state), the result, the replay.
 * Play and result take HoldemPlayView, which has no field for another player's cards during a hand and none for
 * reasoning; only the replay takes HoldemReplayView. See src/apps/holdem/view.ts.
 */
import type { ReactNode } from "react";
import {
  AppSheet, AppShell, ConfirmDialog, ConnectionAction, ConnectionStatus, EmptyLine, FitSurface, IconButton, NamedToken,
  NotificationAskSheet, PositionStrip, READ_REPLAY_LABEL, REPLAY_NOT_READY_LINE, REPLAY_SHARE_LABEL, REPLAY_SHEET_TITLE,
  RESIGN_CONFIRM, ReasoningPanel, ReplayControls, ReplayFooter, ReplayStepHeader, ResultBlock, RuledList, RuledRow, StatusLine,
  TopBar, ViewSwitch, WaitChoice, WaitIndicator, AppButton, defineScreen, sendingLine,
  type AppModel, type ConnectionState, type ResultOutcome,
} from "../../kit/index";
import type { CardCode } from "../../../ui/boards/cards";
import { BoardCards } from "../cards";
import { HOLDEM_TITLE, HoldemTabs, PLAY_LABEL, namesList, noop } from "../parts";
import type { HoldemChoice, HoldemOrder, HoldemToken } from "../rules";
import {
  ActionMenu, BOARD_RATIO, BoardBlock, HandsWonList, HoldemRecord, PlayBar, PlayStatus, PlayersLedger, PotLine,
  ledgerFromPlay, ledgerFromReplay,
} from "../surface";
import { FAILED_ACTION_LABEL, handEndLines, stepSpoken, type HoldemHandEndView, type HoldemPlayStep, type HoldemPlayView, type HoldemReplayView, type HoldemStep } from "../view";

/* Play */

/** What the person is looking at now. */
export type PlayMoment =
  /** The person is to act. `last` is the action just before, by another player: "Atlas 2: Bet 2". */
  | { readonly kind: "your-action"; readonly choices: readonly HoldemChoice[]; readonly last?: { readonly who: string; readonly label: string } }
  /** A model is to act. `seconds` is this wait, measured by the app. */
  | { readonly kind: "waiting"; readonly who: string; readonly seconds: number; readonly last?: { readonly who: string; readonly label: string } }
  /** The hand is over. */
  | { readonly kind: "hand-end" };

export type PlayProps = {
  /** "Hand 4 of 6"; omitted for a game of one hand. */
  readonly hand?: { readonly number: number; readonly of: number };
  /** Public state and the person's own cards. Nothing else can be passed. */
  readonly view: HoldemPlayView;
  readonly moment: PlayMoment;
  /** Show the actions of the hand instead of the players. */
  readonly show?: "players" | "actions";
  /** Actions so far, without words. */
  readonly steps?: readonly HoldemPlayStep[];
  /** Offline, reconnecting, signed out, changed on another device, or the last action not confirmed. */
  readonly connection?: ConnectionState | null;
  /** The action being sent. */
  readonly sending?: HoldemToken | null;
  readonly overlay?: "all-in" | "menu" | "resign" | null;
};

function waitStatus(who: string, seconds: number): { readonly primary: string; readonly who?: string; readonly stage: "none" | "keep-or-leave" | "keep-or-claim" } {
  if (seconds >= 120) return { primary: "Two minutes, no action.", stage: "keep-or-claim" };
  if (seconds >= 30) return { primary: "Still thinking.", stage: "keep-or-leave" };
  if (seconds >= 10) return { who, primary: "is thinking.", stage: "none" };
  return { who, primary: "to act.", stage: "none" };
}

/** The last action. A failure leads with what happened, so a long model name cannot push it out of the clamped line. */
const lastLine = (last?: { readonly who: string; readonly label: string }) => {
  if (!last) return undefined;
  return last.label === FAILED_ACTION_LABEL ? `${last.label}: ${last.who}.` : `${last.who}: ${last.label}.`;
};

export const playScreen = defineScreen<PlayProps>({
  id: "play", name: "Game in progress", group: "play",
  render: ({ hand, view, moment, show = "players", steps = [], connection = null, sending = null, overlay = null }) => {
    const series = !!hand && hand.of > 1;
    const you = view.players.find((player) => player.isYou);
    const youFolded = !!you?.folded;
    let status: ReactNode;
    let footer: ReactNode;
    if (connection) {
      const toAct = view.players.find((p) => p.toAct);
      status = <ConnectionStatus state={connection} unit="action" secondary={toAct ? (toAct.isYou ? "Your action." : `${toAct.name} to act.`) : undefined} />;
      footer = connection === "reconnecting" || connection === "changed" ? undefined : <ConnectionAction state={connection} onRetry={noop} onSignIn={noop} onSendAgain={noop} />;
    } else if (moment.kind === "your-action") {
      status = <StatusLine primary={sending ? sendingLine("action") : "Your action."} secondary={lastLine(moment.last)} />;
      footer = <ActionMenu choices={moment.choices} onChoose={noop} busy={sending} />;
    } else if (moment.kind === "waiting") {
      const wait = waitStatus(moment.who, moment.seconds);
      const lead = youFolded ? "You folded." : you?.allIn ? "You are all-in." : null;
      status = (
        <StatusLine
          who={lead ? undefined : wait.who}
          primary={lead ?? wait.primary}
          secondary={<>{lead ? <span>{wait.who ? <><span className="app-status__who">{wait.who}</span>{" "}</> : null}{wait.primary} </span> : null}{lastLine(moment.last) && !lead ? <span>{lastLine(moment.last)} </span> : null}{moment.seconds >= 10 ? <WaitIndicator seconds={moment.seconds} /> : null}</>}
        />
      );
      footer = wait.stage === "none" ? undefined : <WaitChoice compact stage={wait.stage} claimAvailable={false} onKeepWaiting={noop} onLeave={noop} />;
    } else if (view.phase === "hand-end") {
      const lines = handEndLines(view);
      /* The hand name shows once: under the person's cards when it is theirs too (a split pot), else here. */
      const ownHand = !youFolded && view.you.handName && lines.detail === `${view.you.handName}.`;
      status = <StatusLine primary={lines.sentence} secondary={ownHand ? undefined : lines.detail} />;
    }
    const allIn = moment.kind === "your-action" ? moment.choices.find((choice) => choice.token === "all-in") : undefined;
    const pendingOrder = view.players.find((p) => p.toAct);
    return (
      <AppShell
        className="app-holdem app-holdem-play"
        fit
        top={<PlayBar title={hand && hand.of > 1 ? `Hand ${hand.number} of ${hand.of}` : HOLDEM_TITLE} street={view.street} pot={view.pot} actionsShown={show === "actions"} onActions={noop} onMenu={noop} />}
        footerStatus={<PlayStatus you={view.you} folded={youFolded} status={status} stacked={!!connection} />}
        footer={footer}
        overlay={overlay === "all-in" && allIn
          ? <ConfirmDialog inline open question={`All-in with ${allIn.amount}?`} confirmLabel={allIn.label} cancelLabel="Back" onConfirm={noop} onCancel={noop} />
          : overlay === "resign"
            ? <ConfirmDialog inline open question={RESIGN_CONFIRM.question} confirmLabel={RESIGN_CONFIRM.confirmLabel} cancelLabel={RESIGN_CONFIRM.cancelLabel} destructive onConfirm={noop} onCancel={noop} />
            : overlay === "menu"
              ? <AppSheet inline open onClose={noop} title="Game"><RuledList><RuledRow onPress={noop}>How Hold'em works here</RuledRow><RuledRow onPress={noop}>Hand names</RuledRow><RuledRow onPress={noop}>Leave for now</RuledRow><RuledRow onPress={noop} tone="danger">Resign</RuledRow><RuledRow onPress={noop}>Close</RuledRow></RuledList></AppSheet>
              : undefined}
      >
        <FitSurface ratio={BOARD_RATIO} className="app-holdem-fitboard"><BoardCards cards={view.board} best={view.phase === "hand-end" ? view.best : []} /></FitSurface>
        {series ? <p className="app-holdem-handline">{`Hand ${hand!.number} of ${hand!.of}`}</p> : null}
        {show === "actions"
          ? <HoldemRecord steps={steps} pending={moment.kind === "waiting" && pendingOrder ? { street: view.street, order: pendingOrder.order, who: pendingOrder.name } : null} />
          : <PlayersLedger rows={ledgerFromPlay(view)} showWon={series} showIn={view.phase === "live"} showChips={view.phase === "live"} />}
      </AppShell>
    );
  },
});

/* Result */

export type ResultProps = {
  readonly outcome: ResultOutcome;
  readonly sentence: string;
  readonly ending?: string;
  readonly opponents: readonly AppModel[];
  /** The last hand as it ended (one-hand games). A play view: folded cards stay hidden until the replay. */
  readonly hand?: HoldemHandEndView;
  /** Hands won by each player (a series). */
  readonly tally?: readonly { readonly order: HoldemOrder; readonly name: string; readonly won: string; readonly top?: boolean }[];
  /** The replay is not ready yet. */
  readonly saving?: boolean;
  /** The notification ask, after the first finished game. */
  readonly ask?: boolean;
};

export const resultScreen = defineScreen<ResultProps>({
  id: "result", name: "Result", group: "result",
  render: ({ outcome, sentence, ending, opponents, hand, tally, saving = false, ask = false }) => (
    <AppShell
      className="app-holdem"
      top={<TopBar title={HOLDEM_TITLE} subtitle={namesList(opponents)} back={{ label: "Back to play", onBack: noop }} />}
      tabs={<HoldemTabs current="play" />}
      overlay={ask ? <NotificationAskSheet inline /> : undefined}
    >
      <ResultBlock outcome={outcome} sentence={sentence} ending={ending} primary={{ label: PLAY_LABEL, onPress: noop }} secondary={saving || outcome === "no-result" ? undefined : { label: READ_REPLAY_LABEL, onPress: noop }}>
        {hand ? (
          <div className="app-holdem-result-hand">
            <BoardBlock street={hand.street} pot={hand.pot} board={hand.board} best={hand.best} />
            <PlayersLedger rows={ledgerFromPlay(hand)} showIn={false} showChips={false} label="Players at the end" />
          </div>
        ) : null}
        {tally ? <div className="app-holdem-result-hand"><HandsWonList players={tally} /></div> : null}
        {saving ? <EmptyLine>{REPLAY_NOT_READY_LINE}</EmptyLine> : null}
      </ResultBlock>
    </AppShell>
  ),
});

/* Replay */

/** A run of card codes in a model's words: "9S8H", "8D". */
const CARD_RUN = /(?<![A-Za-z0-9])(?:(?:10|[2-9TJQKA])[SHDC])+(?![A-Za-z0-9])/gu;

/**
 * The model's words with the cards it names underlined. Only codes of cards shown in this replay are marked, so
 * ordinary words ("AS", "AD") are left alone. Words are never edited.
 */
export function wordsWithCards(words: string, cards: readonly CardCode[]): ReactNode {
  const known = new Set<string>(cards);
  const out: ReactNode[] = [];
  let at = 0;
  for (const match of words.matchAll(CARD_RUN)) {
    const codes = match[0].match(/(?:10|[2-9TJQKA])[SHDC]/gu) ?? [];
    if (!codes.every((code) => known.has(code.replace(/^10/u, "T")))) continue;
    const start = match.index ?? 0;
    if (start > at) out.push(words.slice(at, start));
    out.push(<NamedToken key={start}>{match[0]}</NamedToken>);
    at = start + match[0].length;
  }
  if (at < words.length) out.push(words.slice(at));
  return out;
}

export type ReplayProps = {
  readonly title: string;
  readonly date: string;
  readonly steps: readonly HoldemStep[];
  /** 0 is the deal; 1 to steps.length are actions. */
  readonly index: number;
  /** The hand as it stood after this step, every recorded card shown. */
  readonly view: HoldemReplayView;
  readonly show?: "board" | "actions";
  readonly sheet?: boolean;
  readonly playing?: boolean;
  /** The model's words open in full (after "Read the rest"). */
  readonly expanded?: boolean;
};

/** The step header's label for the deal, the strip's spoken form for it, and the panel line: one name. */
const DEAL = "Deal";

export const replayScreen = defineScreen<ReplayProps>({
  id: "replay", name: "Replay", group: "replay",
  render: ({ title, date, steps, index, view, show = "board", sheet = false, playing = false, expanded = false }) => {
    const series = new Set(steps.map((step) => step.hand)).size > 1;
    const step = index > 0 ? steps[index - 1] : undefined;
    const nextWords = steps.slice(index).find((s) => typeof s.words === "string" && s.words.length > 0);
    const spoken = (at: number) => (at === 0 ? DEAL : stepSpoken(steps[at - 1]!, series));
    const shownCards = [...view.board, ...view.players.flatMap((p) => p.cards.filter((c): c is CardCode => !!c))];
    const words = step && !step.isYou && step.words ? step.words : null;
    return (
      <AppShell
        className="app-holdem app-holdem-replay"
        fit
        top={<TopBar title={title} subtitle={date} back={{ label: "Back to your games", onBack: noop }} />}
        footer={(
          <ReplayFooter
            strip={<PositionStrip count={steps.length} index={index} words={steps.map((s) => typeof s.words === "string" && s.words.length > 0)} onSeek={noop} valueText={spoken} label="Action in the game" />}
            controls={<ReplayControls compact unit="action" onFirst={noop} onPrevious={noop} onNext={noop} onLast={noop} onTogglePlay={noop} playing={playing} atStart={index === 0} atEnd={index === steps.length} />}
            view={<ViewSwitch label="View" value={show} onChange={noop} options={[{ value: "board", label: "Board" }, { value: "actions", label: "Actions" }]} />}
            share={<IconButton icon="share" label={REPLAY_SHARE_LABEL} onPress={noop} />}
          />
        )}
        overlay={sheet ? <AppSheet inline open onClose={noop} title={REPLAY_SHEET_TITLE}><RuledList><RuledRow onPress={noop}>Share an image of this game</RuledRow><RuledRow onPress={noop}>Close</RuledRow></RuledList></AppSheet> : undefined}
      >
        {show === "actions" ? (
          <HoldemRecord steps={steps} current={index} series={series} onSelect={noop} />
        ) : (
          <>
            <PotLine street={view.street} pot={view.pot} hand={series && step ? `Hand ${step.hand}` : undefined} />
            <FitSurface ratio={BOARD_RATIO} className="app-holdem-fitboard"><BoardCards cards={view.board} best={view.best} /></FitSurface>
            <ReplayStepHeader label={step ? step.label : DEAL} who={step ? step.who : ""} position={`${index} of ${steps.length}`} />
            {!step ? <ReasoningPanel fit kind="start" unit="action" startLine={`${DEAL}.`} />
              : step.isYou ? <ReasoningPanel fit kind="person" unit="action" personLine="Your action." />
                : words ? <ReasoningPanel fit={!expanded} kind="words" unit="action" speaker={step.who} words={wordsWithCards(words, shownCards)} onMore={!expanded && words.length > 40 ? noop : undefined} />
                  : <ReasoningPanel fit kind="none" unit="action" action={nextWords ? <AppButton variant="link" onPress={noop}>Go to the next action with words</AppButton> : undefined} />}
            <PlayersLedger rows={ledgerFromReplay(view, step ? { order: step.order, label: step.label } : null)} toActLabel={step?.label ?? "to act"} showIn={!view.over} showChips={!view.over} />
          </>
        )}
      </AppShell>
    );
  },
});
