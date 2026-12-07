"use client";
/* Home, the new-game page (opponent and length), the model page and the start of a game. */
import { defineScreen } from "../../kit/screens";
import { AppButton, TopBar } from "../../kit/shell";
import { EmptyLine, ErrorLine, RuledList, SectionHeader } from "../../kit/rows";
import { GameSummaryRow } from "../../kit/summary";
import { ModelHeader, OpponentRow } from "../../kit/identity";
import { ConfirmDialog } from "../../kit/overlays";
import { ConnectionRibbon, WakingScreen } from "../../kit/compositions";
import { CONNECTION_ACTIONS, replaceGameConfirm } from "../../kit/copy";
import type { AppDate, AppGameOutcome, AppModel, AppRecord } from "../../kit/types";
import { RpsLengthPicker, RpsTendencyTable, lengthText } from "../components";
import { RpsGlyph } from "../glyphs";
import { RPS_PICKS, scoreText, type RpsTally, type RpsTendencies } from "../rules";
import { PlayFooter, RPS_APP_NAME, RPS_PLAY_LABEL, RpsTabs, nameOf, noop, type RpsConnection, RpsShell } from "./common";

/** One of the person's series, for Home, the model page and Games. */
export type RpsGameRow = {
  readonly id: string;
  readonly model: AppModel;
  readonly outcome: AppGameOutcome;
  readonly length: number;
  /** Rounds played so far (all of them when finished). */
  readonly played: number;
  readonly score: RpsTally;
  readonly date: AppDate;
  /** Not stored on the phone while offline: cannot open. */
  readonly offline?: boolean;
};

/** "9 rounds, 5–4"; "1 round, 1–0"; in progress "Round 4 of 9, 2½–1½". */
export function gameDetail(row: Pick<RpsGameRow, "outcome" | "length" | "played" | "score">): string {
  const score = scoreText(row.score);
  if (row.outcome === "your-move" || row.outcome === "their-move") return `Round ${row.played + 1} of ${row.length}, ${score}`;
  if (row.outcome === "no-result") return `Round ${row.played} of ${row.length}`;
  return `${lengthText(row.length)}, ${score}`;
}

const OUTCOME_WORDS: Partial<Record<AppGameOutcome, string>> = { "your-move": "Your pick", "their-move": "Their pick" };

export function RpsGameRows({ rows, onOpen }: { readonly rows: readonly RpsGameRow[]; readonly onOpen?: (id: string) => void }) {
  return (
    <>
      {rows.map((row) => (
        <GameSummaryRow
          key={row.id}
          opponent={row.model}
          outcome={row.outcome}
          outcomeLabel={OUTCOME_WORDS[row.outcome]}
          detail={gameDetail(row)}
          date={row.date}
          offline={row.offline}
          onPress={() => onOpen?.(row.id)}
        />
      ))}
    </>
  );
}

/** The connection ribbon across the top, or nothing while online. */
export function RpsRibbon({ connection }: { readonly connection: RpsConnection }) {
  return connection === "online" ? null : <ConnectionRibbon state={connection} unit="round" onRetry={noop} onSignIn={noop} onSendAgain={noop} />;
}

/* ---------- Home ---------- */

export type RpsHomeProps = {
  readonly resume?: RpsGameRow | null;
  readonly tendencies?: RpsTendencies | null;
  readonly recent?: readonly RpsGameRow[];
  readonly connection?: RpsConnection;
  readonly onPlay?: () => void;
  readonly onOpen?: (id: string) => void;
};

export function RpsHome({ resume = null, tendencies = null, recent = [], connection = "online", onPlay, onOpen }: RpsHomeProps) {
  const nothingYet = !resume && !recent.length;
  return (
    <RpsShell
      ribbon={<RpsRibbon connection={connection} />}
      top={<TopBar title={RPS_APP_NAME} />}
      tabs={<RpsTabs current="play" />}
      footer={<PlayFooter onPlay={onPlay} disabled={connection !== "online"} />}
    >
      {nothingYet ? (
        <>
          <div className="app-rps-trio" aria-hidden="true">{RPS_PICKS.map((pick) => <RpsGlyph key={pick} pick={pick} />)}</div>
          <EmptyLine>No games yet.</EmptyLine>
        </>
      ) : null}
      {resume ? (
        <>
          <SectionHeader id="rps-home-resume">Your game</SectionHeader>
          <RuledList labelledBy="rps-home-resume"><RpsGameRows rows={[resume]} onOpen={onOpen} /></RuledList>
        </>
      ) : null}
      {tendencies ? (
        <>
          <SectionHeader>Your picks</SectionHeader>
          <RpsTendencyTable tendencies={tendencies} label="Your picks" />
        </>
      ) : null}
      {recent.length ? (
        <>
          <SectionHeader id="rps-home-recent">Recent</SectionHeader>
          <RuledList labelledBy="rps-home-recent"><RpsGameRows rows={recent} onOpen={onOpen} /></RuledList>
        </>
      ) : null}
    </RpsShell>
  );
}

export const homeScreen = defineScreen<RpsHomeProps>({ id: "home", name: "First signed-in screen", group: "home", render: (props) => <RpsHome {...props} /> });

/* ---------- Choose an opponent (the new-game page) ---------- */

/** The game that starting a new one would close, here or in another eSlams app. `at` uses digits: "round 4", "move 7". */
export type RpsActiveGame = { readonly opponent: string; readonly at: string };

export type RpsOpponentsProps = {
  readonly models: readonly { readonly model: AppModel; readonly record?: AppRecord | null }[];
  /** The chosen opponent's id. */
  readonly selected?: string | null;
  readonly length: number;
  readonly error?: string | null;
  readonly connection?: RpsConnection;
  readonly busy?: boolean;
  /** Ask before closing the game in progress. */
  readonly replacing?: RpsActiveGame | null;
  readonly onChoose?: (id: string) => void;
  readonly onOpenModel?: (id: string) => void;
  readonly onLength?: (length: number) => void;
  readonly onPlay?: () => void;
};

const playable = (model: AppModel) => (model.status ?? "ready") === "ready";

export function RpsOpponents({ models, selected = null, length, error = null, connection = "online", busy = false, replacing = null, onChoose, onOpenModel, onLength, onPlay }: RpsOpponentsProps) {
  const chosen = models.find(({ model }) => model.id === selected)?.model ?? null;
  const ready = chosen !== null && playable(chosen);
  const online = connection === "online";
  const confirm = replacing ? replaceGameConfirm(replacing.opponent, replacing.at) : null;
  return (
    <RpsShell
      ribbon={<RpsRibbon connection={connection} />}
      top={<TopBar title="Choose an opponent" back={{ label: "Back", onBack: noop }} />}
      footer={<PlayFooter onPlay={onPlay} busy={busy} disabled={!ready || !online} />}
      overlay={confirm ? (
        <ConfirmDialog inline open destructive question={confirm.question} confirmLabel={confirm.confirmLabel} cancelLabel={confirm.cancelLabel} onConfirm={noop} onCancel={noop} />
      ) : undefined}
    >
      {error ? <ErrorLine action={<AppButton variant="link" onPress={noop}>{CONNECTION_ACTIONS.retry}</AppButton>}>{error}</ErrorLine> : null}
      {!error && !models.length ? <EmptyLine>No models to play right now.</EmptyLine> : null}
      {models.length ? (
        <RuledList label="Opponents">
          {models.map(({ model, record }) => (
            <OpponentRow key={model.id} model={model} record={record} selected={model.id === selected} onPress={() => (playable(model) ? onChoose : onOpenModel)?.(model.id)} />
          ))}
        </RuledList>
      ) : null}
      {models.length ? (
        <>
          <SectionHeader>Length</SectionHeader>
          <RpsLengthPicker value={length} onChange={onLength} disabled={!online} />
        </>
      ) : null}
    </RpsShell>
  );
}

export const opponentsScreen = defineScreen<RpsOpponentsProps>({ id: "opponents", name: "Choose an opponent and the length", group: "opponents", render: (props) => <RpsOpponents {...props} /> });

/* ---------- Model page ---------- */

export type RpsModelProps = {
  readonly model: AppModel;
  readonly record: AppRecord | null;
  readonly games?: readonly RpsGameRow[];
  /** The model's picks in the person's own series against it. */
  readonly picks?: RpsTendencies | null;
  readonly onPlay?: () => void;
};

export function RpsModel({ model, record, games = [], picks = null, onPlay }: RpsModelProps) {
  return (
    <RpsShell top={<TopBar title="Opponent" back={{ label: "Back to opponents", onBack: noop }} />}>
      <ModelHeader model={model} record={record} action={<AppButton onPress={onPlay ?? noop}>{RPS_PLAY_LABEL}</AppButton>} />
      {picks ? (
        <>
          <SectionHeader>{`${nameOf(model)} against you`}</SectionHeader>
          <RpsTendencyTable tendencies={picks} label={`${nameOf(model)} against you`} />
        </>
      ) : null}
      <SectionHeader id="rps-model-games">Your games</SectionHeader>
      {games.length ? <RuledList labelledBy="rps-model-games"><RpsGameRows rows={games} /></RuledList> : <EmptyLine>No games yet.</EmptyLine>}
    </RpsShell>
  );
}

export const modelScreen = defineScreen<RpsModelProps>({ id: "model", name: "Model page", group: "model", render: (props) => <RpsModel {...props} /> });

/* ---------- Starting ---------- */

export type RpsWakingProps = {
  readonly model: AppModel;
  readonly length: number;
  readonly phase: "waking" | "joined" | "failed";
  readonly seconds?: number;
  /** A line from the server, verbatim. */
  readonly serverLine?: string;
  /** Offer the last replay when the game cannot start. */
  readonly hasLastGame?: boolean;
};

export function RpsWaking({ model, length, phase, seconds, serverLine, hasLastGame = true }: RpsWakingProps) {
  return <WakingScreen className="app-rps" phase={phase} opponentName={nameOf(model)} subtitle={lengthText(length)} seconds={seconds} serverLine={serverLine} hasLastGame={hasLastGame} />;
}

export const wakingScreen = defineScreen<RpsWakingProps>({ id: "waking", name: "Starting a game", group: "waking", render: (props) => <RpsWaking {...props} /> });
