"use client";

import { ConnectionRibbon, WakingScreen } from "../../kit/compositions";
import { APP_GAME_NAMES, READ_REPLAY_LABEL, appName, playLabel, replaceGameConfirm, stepText } from "../../kit/copy";
import { SearchField, ViewSwitch } from "../../kit/controls";
import { ModelHeader, OpponentRow, modelDisplayName, recordText } from "../../kit/identity";
import { ConfirmDialog } from "../../kit/overlays";
import { FitSurface, StatusLine, WaitIndicator } from "../../kit/play";
import { EmptyLine, ErrorLine, RuledList, RuledRow, SectionHeader } from "../../kit/rows";
import { defineScreen } from "../../kit/screens";
import { SettingsRow } from "../../kit/settings";
import { GameSummaryRow } from "../../kit/summary";
import { ActionRow, AppButton, AppShell, TopBar } from "../../kit/shell";
import { VISIBILITY_LABEL, VISIBILITY_OPTION_LABELS, type AppDate, type AppGameOutcome, type AppModel, type AppRecord, type AppVisibility } from "../../kit/types";
import { GoBoard } from "../board";
import { KOMI_TEXT, moveText, SIDE_LABELS, waitStage } from "../copy";
import { EMPTY_BOARD, GO_KOMI, otherColour, pointsText, type GoColour, type GoMove } from "../rules";
import { GoStone } from "../stones";
import { GoTabs, lastPoint, noAction, type GoActionHandler, type GoBoardState } from "../shared";

const GAME = APP_GAME_NAMES.go;

/* The first signed-in screen, the opponent list, a model's page and the wait while a game starts. */

export type GoHomeProps = {
  /** A game in progress. Returning to it is the whole screen. */
  readonly game?: {
    readonly opponent: AppModel;
    readonly side: GoColour;
    readonly board: GoBoardState;
    /** Moves played. */
    readonly plies: number;
    readonly lastMove: GoMove | null;
    /** Seconds the model has been on its move; omit when it is the person's move. */
    readonly waitSeconds?: number;
  } | null;
  /** The next game, when none is in progress. */
  readonly next?: {
    readonly side: GoColour;
    readonly opponent: AppModel;
    readonly visibility: AppVisibility;
    readonly record?: AppRecord | null;
    readonly date: AppDate;
    /** The person's last finished game: its final position and move count. */
    readonly lastGame?: { readonly board: GoBoardState; readonly plies: number } | null;
  } | null;
  /** Offline: the screen shows what the phone has. */
  readonly offline?: boolean;
  /** The confirm before replacing the game in progress. */
  readonly confirmReplace?: boolean;
  readonly onAction?: GoActionHandler;
};

function SideLabel({ colour }: { readonly colour: GoColour }) {
  return <span className="app-row__label app-go-side"><GoStone colour={colour} size="small" />{SIDE_LABELS[colour]}</span>;
}

export function GoHome({ game = null, next = null, offline = false, confirmReplace = false, onAction = noAction }: GoHomeProps) {
  const ribbon = offline ? <ConnectionRibbon state="offline" onRetry={() => onAction({ type: "retry" })} /> : undefined;
  if (game) {
    const name = modelDisplayName(game.opponent);
    const personToMove = game.waitSeconds === undefined;
    const stage = waitStage(game.waitSeconds ?? 0);
    const lastText = game.lastMove === "pass" ? "passed" : game.lastMove === null ? "" : `played ${moveText(game.lastMove)}`;
    const replace = replaceGameConfirm(name, stepText("move", game.plies + 1));
    return (
      <AppShell
        fit
        ribbon={ribbon}
        top={<TopBar title={appName(GAME)} />}
        tabs={<GoTabs current="play" onAction={onAction} />}
        footerStatus={personToMove
          ? <StatusLine primary="Your move." secondary={lastText ? `${name} ${lastText}. Move ${game.plies + 1}.` : `Move ${game.plies + 1}.`} />
          : <StatusLine who={name} primary={stage === "to-move" ? "to move." : "is thinking."} secondary={stage === "to-move" ? (lastText ? `You ${lastText}.` : undefined) : <WaitIndicator seconds={game.waitSeconds ?? 0} />} />}
        footer={(
          <ActionRow compact>
            {offline ? null : <AppButton variant="secondary" onPress={() => onAction({ type: "start-different" })}>Start a different game</AppButton>}
            <AppButton onPress={() => onAction({ type: "continue" })}>Continue the game</AppButton>
          </ActionRow>
        )}
        overlay={confirmReplace ? (
          <ConfirmDialog inline open question={replace.question} confirmLabel={replace.confirmLabel} cancelLabel={replace.cancelLabel} destructive onConfirm={() => onAction({ type: "confirm-replace" })} onCancel={() => onAction({ type: "keep-game" })} />
        ) : undefined}
        className="app-go"
      >
        <FitSurface>
          <GoBoard board={game.board.board} last={lastPoint(game.board)} coordinates={false} labelPoints={false} label={`Your game against ${name}. You are ${SIDE_LABELS[game.side]}.`} />
        </FitSurface>
      </AppShell>
    );
  }
  const setup = next;
  return (
    <AppShell
      ribbon={ribbon}
      top={<TopBar title={appName(GAME)} />}
      tabs={<GoTabs current="play" onAction={onAction} />}
      footer={<div className="app-footer-stack"><AppButton disabled={offline} onPress={() => onAction({ type: "play" })}>{playLabel(GAME)}</AppButton></div>}
      className="app-go"
    >
      {setup?.lastGame ? (
        <div className="app-go-lastgame">
          <div className="app-go-lastgame__board">
            <GoBoard board={setup.lastGame.board.board} last={lastPoint(setup.lastGame.board)} coordinates={false} labelPoints={false} label={`Your last game, after move ${setup.lastGame.plies}`} />
          </div>
          <div className="app-go-lastgame__text">
            <p className="app-go-lastgame__title">Last game</p>
            <p className="app-mono">{`${setup.lastGame.plies} moves`}</p>
            <AppButton variant="link" onPress={() => onAction({ type: "replay" })}>{READ_REPLAY_LABEL}</AppButton>
          </div>
        </div>
      ) : (
        <div className="app-go-board-pad">
          <GoBoard board={EMPTY_BOARD} coordinates={false} labelPoints={false} label="The empty board" />
        </div>
      )}
      {setup ? (
        <RuledList label="Next game">
          <RuledRow lead={<SideLabel colour={setup.side} />} trailing={<AppButton variant="link" onPress={() => onAction({ type: "swap-sides" })}>Swap sides</AppButton>}>
            <span className="app-row__title">You</span>
          </RuledRow>
          <RuledRow lead={<SideLabel colour={otherColour(setup.side)} />} trailing={<AppButton variant="link" onPress={() => onAction({ type: "change-opponent" })}>Change</AppButton>}>
            <span className="app-row__title">{modelDisplayName(setup.opponent)}</span>
            {setup.opponent.makerName ? <span className="app-row__meta">{setup.opponent.makerName}</span> : null}
          </RuledRow>
          <RuledRow lead={<span className="app-row__label">Komi</span>}><span className="app-mono">{pointsText(GO_KOMI)}</span></RuledRow>
          <SettingsRow label={VISIBILITY_LABEL} value={VISIBILITY_OPTION_LABELS[setup.visibility]} onPress={() => onAction({ type: "change-visibility" })} />
          {setup.record ? <RuledRow lead={<span className="app-row__label">So far</span>}><span className="app-mono">{recordText(setup.record, undefined, { draws: false })}</span></RuledRow> : null}
          <RuledRow lead={<span className="app-row__label">Date</span>}><time dateTime={setup.date.iso}>{setup.date.label}</time></RuledRow>
        </RuledList>
      ) : null}
    </AppShell>
  );
}

export type GoOpponentsProps = {
  readonly query: string;
  readonly view: "makers" | "played";
  /** Rows grouped under a title: a maker, "Played", or the search results. */
  readonly sections: readonly { readonly title: string; readonly rows: readonly { readonly model: AppModel; readonly record?: AppRecord | null }[] }[];
  /** The chosen opponent's id. */
  readonly selected?: string;
  readonly error?: string | null;
  readonly onAction?: GoActionHandler;
};

export function GoOpponents({ query, view, sections, selected, error = null, onAction = noAction }: GoOpponentsProps) {
  const searching = query.trim().length > 0;
  const empty = !sections.some((section) => section.rows.length);
  return (
    <AppShell top={<TopBar title="Choose an opponent" back={{ label: "Back to the first screen", onBack: () => onAction({ type: "back" }) }} />} className="app-go">
      <div className="app-stack app-go-stack--tight">
        <SearchField label="Search by name or maker" value={query} onChange={(value) => onAction({ type: "search", value })} emptyLine={!error && searching && empty ? "No models match." : null} />
        {searching ? null : <ViewSwitch label="Show" value={view} options={[{ value: "makers", label: "By maker" }, { value: "played", label: "Played" }]} onChange={(value) => onAction({ type: "view", value })} />}
      </div>
      {error ? <ErrorLine action={<AppButton variant="link" onPress={() => onAction({ type: "retry" })}>Try again</AppButton>}>{error}</ErrorLine> : null}
      {!error && empty && !searching ? <EmptyLine>{view === "played" ? "No games yet." : "No models to play right now."}</EmptyLine> : null}
      {error ? null : sections.filter((section) => section.rows.length).map((section, index) => (
        <section key={section.title}>
          <SectionHeader id={`go-opponents-${index}`}>{section.title}</SectionHeader>
          <RuledList labelledBy={`go-opponents-${index}`}>
            {section.rows.map(({ model, record }) => (
              <OpponentRow key={model.id} model={model} record={record} draws={false} selected={model.id === selected} onPress={model.status === "unavailable" || model.status === "retired" ? () => onAction({ type: "open-model", value: model.id }) : () => onAction({ type: "choose-opponent", value: model.id })} />
            ))}
          </RuledList>
        </section>
      ))}
    </AppShell>
  );
}

export type GoModelGame = { readonly outcome: AppGameOutcome; readonly detail: string; readonly side: GoColour; readonly date: AppDate };
export type GoModelProps = {
  readonly model: AppModel;
  readonly record: AppRecord | null;
  readonly games: readonly GoModelGame[];
  readonly onAction?: GoActionHandler;
};

export function GoModelPage({ model, record, games, onAction = noAction }: GoModelProps) {
  const ready = (model.status ?? "ready") === "ready";
  return (
    <AppShell
      top={<TopBar title="Opponent" back={{ label: "Back to opponents", onBack: () => onAction({ type: "back" }) }} />}
      footer={ready ? <div className="app-footer-stack"><AppButton onPress={() => onAction({ type: "play" })}>{playLabel(GAME)}</AppButton></div> : undefined}
      className="app-go"
    >
      <ModelHeader model={model} record={record} draws={false} />
      {games.length ? (
        <>
          <SectionHeader id="go-model-games">Your games</SectionHeader>
          <RuledList labelledBy="go-model-games">
            {games.map((game, index) => <GameSummaryRow key={index} opponent={model} outcome={game.outcome} detail={game.detail} side={SIDE_LABELS[game.side]} date={game.date} onPress={() => onAction({ type: "open-game", value: index })} />)}
          </RuledList>
        </>
      ) : null}
    </AppShell>
  );
}

export type GoWakingProps = {
  readonly phase: "waking" | "joined" | "failed";
  readonly opponent: AppModel;
  readonly side: GoColour;
  /** Seconds since "Play Go". */
  readonly seconds?: number;
  readonly serverLine?: string;
  /** The person has a finished game to read instead. */
  readonly hasLastGame?: boolean;
  readonly onAction?: GoActionHandler;
};

export function GoWaking({ phase, opponent, side, seconds, serverLine, hasLastGame = false, onAction = noAction }: GoWakingProps) {
  const name = modelDisplayName(opponent);
  return (
    <WakingScreen
      className="app-go"
      phase={phase}
      opponentName={name}
      subtitle={`You play ${SIDE_LABELS[side]}`}
      seconds={seconds}
      serverLine={serverLine}
      hasLastGame={hasLastGame}
      onRetry={() => onAction({ type: "retry" })}
      onReadLastGame={() => onAction({ type: "read-last-game" })}
      onCancel={() => onAction({ type: "cancel" })}
      surface={<GoBoard board={EMPTY_BOARD} dim coordinates={false} labelPoints={false} label="The empty board" />}
      players={(
        <RuledList label="Players">
          <RuledRow lead={<SideLabel colour="black" />}><span className="app-row__title">{side === "black" ? "You" : name}</span></RuledRow>
          <RuledRow lead={<SideLabel colour="white" />} trailing={<span className="app-mono">{KOMI_TEXT}</span>}><span className="app-row__title">{side === "white" ? "You" : name}</span></RuledRow>
        </RuledList>
      )}
    />
  );
}

export const homeScreen = defineScreen<GoHomeProps>({ id: "home", name: "First signed-in screen", group: "home", render: (props) => <GoHome {...props} /> });
export const opponentsScreen = defineScreen<GoOpponentsProps>({ id: "opponents", name: "Choose an opponent", group: "opponents", render: (props) => <GoOpponents {...props} /> });
export const modelScreen = defineScreen<GoModelProps>({ id: "model", name: "Model page", group: "model", render: (props) => <GoModelPage {...props} /> });
export const wakingScreen = defineScreen<GoWakingProps>({ id: "waking", name: "Starting a game", group: "waking", render: (props) => <GoWaking {...props} /> });
