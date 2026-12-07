"use client";

import { ConnectionRibbon, WakingScreen } from "../../kit/compositions";
import { SearchField, ViewSwitch } from "../../kit/controls";
import { APP_GAME_NAMES, appName, playLabel, READ_REPLAY_LABEL, replaceGameConfirm, stepText } from "../../kit/copy";
import { ModelHeader, OpponentRow, modelDisplayName, recordText } from "../../kit/identity";
import { ConfirmDialog } from "../../kit/overlays";
import { StatusLine, WaitIndicator } from "../../kit/play";
import { EmptyLine, ErrorLine, RuledList, RuledRow, SectionHeader } from "../../kit/rows";
import { defineScreen } from "../../kit/screens";
import { SettingsRow } from "../../kit/settings";
import { GameSummaryRow } from "../../kit/summary";
import { AppButton, AppShell, TopBar } from "../../kit/shell";
import { VISIBILITY_LABEL, VISIBILITY_OPTION_LABELS, type AppDate, type AppGameOutcome, type AppModel, type AppRecord, type AppVisibility } from "../../kit/types";
import { ChessBoard } from "../board";
import { moveLabel, moveNumber, otherSide, SIDE_LABELS, waitStage, type ChessSide } from "../copy";
import { ChessTabs, noAction, type ChessActionHandler, type ChessBoardState } from "../shared";

const GAME = APP_GAME_NAMES.chess;

export const START_PLACEMENT = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";

/* The first signed-in screen, the opponent list, a model's page and the wait while a game starts. */

export type ChessHomeProps = {
  /** A game in progress. Returning to it is the whole screen. */
  readonly game?: {
    readonly opponent: AppModel;
    readonly side: ChessSide;
    readonly board: ChessBoardState;
    /** Half-moves played. */
    readonly plies: number;
    readonly lastSan: string;
    /** Seconds the model has been on its move; omit when it is the person's move. */
    readonly waitSeconds?: number;
  } | null;
  /** The next game, when none is in progress. */
  readonly next?: {
    readonly side: ChessSide;
    readonly opponent: AppModel;
    readonly visibility: AppVisibility;
    readonly record?: AppRecord | null;
    /** The person's last finished game: its final position and last move. */
    readonly lastGame?: { readonly board: ChessBoardState; readonly ply: number; readonly san: string } | null;
  } | null;
  /** No connection: the ribbon and its one control. */
  readonly offline?: boolean;
  /** The confirm before replacing the game in progress. */
  readonly confirmReplace?: boolean;
  readonly onAction?: ChessActionHandler;
};

function BlankScore() {
  return (
    <div className="app-notation app-chess-blank-score" aria-hidden="true">
      <ol className="app-notation__list">
        {[1, 2].map((n) => <li key={n} className="app-notation__row" style={{ ["--app-notation-columns" as string]: "3.5em minmax(0, 1fr) minmax(0, 1fr)" }}><span className="app-notation__number">{`${n}.`}</span><span /><span /></li>)}
      </ol>
    </div>
  );
}

export function ChessHome({ game = null, next = null, offline = false, confirmReplace = false, onAction = noAction }: ChessHomeProps) {
  const ribbon = offline ? <ConnectionRibbon state="offline" onRetry={() => onAction({ type: "retry" })} /> : undefined;
  if (game) {
    const name = modelDisplayName(game.opponent);
    const personToMove = game.waitSeconds === undefined;
    const stage = waitStage(game.waitSeconds ?? 0);
    return (
      <AppShell
        ribbon={ribbon}
        top={<TopBar title={appName(GAME)} />}
        tabs={<ChessTabs current="play" onAction={onAction} />}
        footer={(
          <div className="app-footer-stack app-chess-footer-tight">
            <AppButton onPress={() => onAction({ type: "continue" })}>Continue the game</AppButton>
          </div>
        )}
        overlay={confirmReplace ? (
          <ConfirmDialog inline open {...replaceGameConfirm(name, stepText("move", moveNumber(game.plies + 1)))} destructive onConfirm={() => onAction({ type: "confirm-replace" })} onCancel={() => onAction({ type: "keep-game" })} />
        ) : undefined}
        className="app-chess"
      >
        {personToMove
          ? <StatusLine primary="Your move." secondary={`${name} played ${game.lastSan}. Move ${moveNumber(game.plies + 1)}.`} />
          : <StatusLine who={name} primary={stage === "to-move" ? "to move." : "is thinking."} secondary={stage === "to-move" ? `You played ${game.lastSan}.` : <WaitIndicator seconds={game.waitSeconds ?? 0} />} />}
        <div className="app-chess-board-pad">
          <ChessBoard placement={game.board.placement} last={game.board.last} check={game.board.check} orientation={game.side} coordinates={false} labelSquares={false} label={`Your game against ${name}. You are ${SIDE_LABELS[game.side]}.`} />
        </div>
        <div className="app-pad app-chess-home-other">
          <AppButton variant="link" disabled={offline} onPress={() => onAction({ type: "start-different" })}>Start a different game</AppButton>
        </div>
      </AppShell>
    );
  }
  const setup = next;
  return (
    <AppShell
      ribbon={ribbon}
      top={<TopBar title={appName(GAME)} />}
      tabs={<ChessTabs current="play" onAction={onAction} />}
      footer={<div className="app-footer-stack"><AppButton disabled={offline} onPress={() => onAction({ type: "play" })}>{playLabel(GAME)}</AppButton></div>}
      className="app-chess"
    >
      {setup?.lastGame ? (
        <div className="app-chess-last">
          <div className="app-chess-last__board">
            <ChessBoard placement={setup.lastGame.board.placement} last={setup.lastGame.board.last} check={setup.lastGame.board.check} orientation={setup.side} coordinates={false} labelSquares={false} label={`Your last game, after ${moveLabel(setup.lastGame.ply, setup.lastGame.san)}`} />
          </div>
          <div className="app-chess-last__text">
            <p className="app-chess-last__title">Last game</p>
            <p className="app-mono">{moveLabel(setup.lastGame.ply, setup.lastGame.san)}</p>
            <AppButton variant="link" onPress={() => onAction({ type: "replay" })}>{READ_REPLAY_LABEL}</AppButton>
          </div>
        </div>
      ) : (
        <div className="app-chess-board-pad">
          <ChessBoard placement={START_PLACEMENT} coordinates={false} labelSquares={false} label="The start position" />
        </div>
      )}
      {setup ? (
        <RuledList label="Next game">
          <RuledRow lead={<span className="app-row__label">{SIDE_LABELS[setup.side]}</span>} trailing={<AppButton variant="link" onPress={() => onAction({ type: "swap-sides" })}>Swap sides</AppButton>}>
            <span className="app-row__title">You</span>
          </RuledRow>
          <RuledRow lead={<span className="app-row__label">{SIDE_LABELS[otherSide(setup.side)]}</span>} trailing={<AppButton variant="link" onPress={() => onAction({ type: "change-opponent" })}>Change</AppButton>}>
            <span className="app-row__title">{modelDisplayName(setup.opponent)}</span>
            {setup.opponent.makerName ? <span className="app-row__meta">{setup.opponent.makerName}</span> : null}
          </RuledRow>
          <SettingsRow label={VISIBILITY_LABEL} value={VISIBILITY_OPTION_LABELS[setup.visibility]} onPress={() => onAction({ type: "change-visibility" })} />
          {setup.record ? <RuledRow lead={<span className="app-row__label">So far</span>}><span className="app-mono">{recordText(setup.record)}</span></RuledRow> : null}
        </RuledList>
      ) : null}
      <BlankScore />
    </AppShell>
  );
}

export type ChessOpponentsProps = {
  readonly query: string;
  readonly view: "makers" | "played";
  /** Rows grouped under a title: a maker, "Played", or the search results. */
  readonly sections: readonly { readonly title: string; readonly rows: readonly { readonly model: AppModel; readonly record?: AppRecord | null }[] }[];
  /** The chosen opponent's id. */
  readonly selected?: string;
  readonly error?: string | null;
  readonly onAction?: ChessActionHandler;
};

export function ChessOpponents({ query, view, sections, selected, error = null, onAction = noAction }: ChessOpponentsProps) {
  const searching = query.trim().length > 0;
  const empty = !sections.some((section) => section.rows.length);
  return (
    <AppShell top={<TopBar title="Choose an opponent" back={{ label: "Back to the first screen", onBack: () => onAction({ type: "back" }) }} />} className="app-chess">
      <div className="app-stack app-chess-stack--tight">
        <SearchField hideLabel label="Search by name or maker" value={query} onChange={(value) => onAction({ type: "search", value })} emptyLine={!error && searching && empty ? "No models match." : null} />
        {searching ? null : (
          <ViewSwitch label="Show" value={view} options={[{ value: "makers", label: "By maker" }, { value: "played", label: "Played" }]} onChange={(value) => onAction({ type: "view", value })} />
        )}
      </div>
      {error ? <ErrorLine action={<AppButton variant="link" onPress={() => onAction({ type: "retry" })}>Try again</AppButton>}>{error}</ErrorLine> : null}
      {!error && empty && !searching ? <EmptyLine>{view === "played" ? "No games yet." : "No models to play right now."}</EmptyLine> : null}
      {error ? null : sections.filter((section) => section.rows.length).map((section, index) => (
        <section key={section.title}>
          <SectionHeader id={`opponents-${index}`}>{section.title}</SectionHeader>
          <RuledList labelledBy={`opponents-${index}`}>
            {section.rows.map(({ model, record }) => (
              <OpponentRow key={model.id} model={model} record={record} selected={model.id === selected} onPress={model.status === "unavailable" || model.status === "retired" ? () => onAction({ type: "open-model", value: model.id }) : () => onAction({ type: "choose-opponent", value: model.id })} />
            ))}
          </RuledList>
        </section>
      ))}
    </AppShell>
  );
}

export type ChessModelGame = { readonly outcome: AppGameOutcome; readonly detail: string; readonly side: ChessSide; readonly date: AppDate };
export type ChessModelProps = {
  readonly model: AppModel;
  readonly record: AppRecord | null;
  readonly games: readonly ChessModelGame[];
  readonly onAction?: ChessActionHandler;
};

export function ChessModelPage({ model, record, games, onAction = noAction }: ChessModelProps) {
  const ready = (model.status ?? "ready") === "ready";
  return (
    <AppShell
      top={<TopBar title="Opponent" back={{ label: "Back to opponents", onBack: () => onAction({ type: "back" }) }} />}
      footer={ready ? <div className="app-footer-stack app-chess-footer-tight"><AppButton onPress={() => onAction({ type: "play" })}>{playLabel(GAME)}</AppButton></div> : undefined}
      className="app-chess"
    >
      <ModelHeader model={model} record={record} />
      {games.length ? (
        <>
          <SectionHeader id="model-games">Your games</SectionHeader>
          <RuledList labelledBy="model-games">
            {games.map((game, index) => <GameSummaryRow key={index} opponent={model} outcome={game.outcome} detail={game.detail} side={SIDE_LABELS[game.side]} date={game.date} onPress={() => onAction({ type: "open-game", value: index })} />)}
          </RuledList>
        </>
      ) : null}
    </AppShell>
  );
}

export type ChessWakingProps = {
  readonly phase: "waking" | "joined" | "failed";
  readonly opponent: AppModel;
  readonly side: ChessSide;
  /** Seconds since "Play Chess". */
  readonly seconds?: number;
  readonly serverLine?: string;
  /** The person has a finished game to read instead. */
  readonly hasLastGame?: boolean;
  readonly onAction?: ChessActionHandler;
};

export function ChessWaking({ phase, opponent, side, seconds, serverLine, hasLastGame = false, onAction = noAction }: ChessWakingProps) {
  const name = modelDisplayName(opponent);
  return (
    <WakingScreen
      className="app-chess"
      phase={phase}
      opponentName={name}
      subtitle={`You play ${SIDE_LABELS[side]}`}
      seconds={seconds}
      serverLine={serverLine}
      hasLastGame={hasLastGame}
      onRetry={() => onAction({ type: "retry" })}
      onReadLastGame={() => onAction({ type: "read-last-game" })}
      onCancel={() => onAction({ type: "cancel" })}
      surface={<ChessBoard placement={START_PLACEMENT} orientation={side} dim coordinates={false} labelSquares={false} label="The start position" />}
      players={(
        <RuledList label="Players">
          <RuledRow lead={<span className="app-row__label">{SIDE_LABELS[otherSide(side)]}</span>}><span className="app-row__title">{name}</span></RuledRow>
          <RuledRow lead={<span className="app-row__label">{SIDE_LABELS[side]}</span>}><span className="app-row__title">You</span></RuledRow>
        </RuledList>
      )}
    />
  );
}

export const homeScreen = defineScreen<ChessHomeProps>({ id: "home", name: "First signed-in screen", group: "home", render: (props) => <ChessHome {...props} /> });
export const opponentsScreen = defineScreen<ChessOpponentsProps>({ id: "opponents", name: "Choose an opponent", group: "opponents", render: (props) => <ChessOpponents {...props} /> });
export const modelScreen = defineScreen<ChessModelProps>({ id: "model", name: "Model page", group: "model", render: (props) => <ChessModelPage {...props} /> });
export const wakingScreen = defineScreen<ChessWakingProps>({ id: "waking", name: "Starting a game", group: "waking", render: (props) => <ChessWaking {...props} /> });
