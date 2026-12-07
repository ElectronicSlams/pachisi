"use client";
/* Hold'em screens before a game: welcome, sign-in, account setup, home, choosing opponents, a model page, starting. */
import {
  AccountSetupScreen, AppButton, AppSheet, AppShell, ConfirmDialog, ConnectionRibbon, EmptyLine, ErrorLine, ModelHeader,
  OpponentRow, RuledList, RuledRow, SectionHeader, SignInCodeScreen, SignInMethodsScreen, TopBar, WakingScreen,
  WelcomeScreen, defineScreen, modelDisplayName, replaceGameConfirm, stepText,
  type AccountSetupScreenProps, type AppDate, type AppGameOutcome, type AppModel, type SignInCodeScreenProps, type SignInMethodsScreenProps,
} from "../../kit/index";
import { MODEL_STATUS_LABELS } from "../../kit/identity";
import type { CardCode } from "../../../ui/boards/cards";
import { BoardCards, HoleCards } from "../cards";
import { GAME_NAME, HOLDEM_TITLE, HoldemGameRow, HoldemTabs, LengthStepper, PLAY_LABEL, namesList, noop } from "../parts";
import { orderSpoken, type HoldemOrder } from "../rules";
import { OrderMark } from "../surface";

/** A finished hand to open the app on: the board and the winning cards, the winning five marked. No names, no words. */
export type ShowcaseHand = { readonly board: readonly CardCode[]; readonly hole: readonly CardCode[]; readonly best: readonly CardCode[] };

function Showcase({ hand, dim = false }: { readonly hand: ShowcaseHand; readonly dim?: boolean }) {
  return (
    <div className={`app-holdem-showcase${dim ? " app-holdem-showcase--dim" : ""}`}>
      <BoardCards cards={hand.board} best={hand.best} />
      <HoleCards cards={hand.hole} size="hole" best={hand.best} />
    </div>
  );
}

/* Welcome, signed out */
export type WelcomeProps = { readonly showcase: ShowcaseHand; readonly offline?: boolean };
export const welcomeScreen = defineScreen<WelcomeProps>({
  id: "welcome", name: "Welcome, signed out", group: "entry",
  render: ({ showcase, offline = false }) => <WelcomeScreen className="app-holdem" gameName={GAME_NAME} surface={<Showcase hand={showcase} dim={offline} />} offline={offline} />,
});

/* Sign-in methods and the code */
export const signInScreen = defineScreen<SignInMethodsScreenProps>({
  id: "sign-in", name: "Sign-in methods", group: "sign-in",
  render: (props) => <SignInMethodsScreen className="app-holdem" {...props} />,
});
export const signInCodeScreen = defineScreen<SignInCodeScreenProps>({
  id: "sign-in-code", name: "Sign-in code", group: "sign-in",
  render: (props) => <SignInCodeScreen className="app-holdem" {...props} />,
});

/* Account setup */
export const setupScreen = defineScreen<AccountSetupScreenProps>({
  id: "setup", name: "New account setup", group: "sign-in",
  render: (props) => <AccountSetupScreen className="app-holdem" {...props} />,
});

/* Home, signed in */
export type ResumeGame = {
  readonly opponents: readonly AppModel[];
  readonly outcome: Extract<AppGameOutcome, "your-move" | "their-move">;
  /** The hand being played. */
  readonly hand: number;
  /** Hands in the game. */
  readonly of: number;
  readonly date: AppDate;
};
export type HomeProps = { readonly showcase: ShowcaseHand; readonly resume?: ResumeGame; readonly connection?: "offline" | "signed-out" | null; readonly replacing?: boolean };
export const homeScreen = defineScreen<HomeProps>({
  id: "home", name: "First signed-in screen", group: "home",
  render: ({ showcase, resume, connection = null, replacing = false }) => {
    const confirm = resume ? replaceGameConfirm(namesList(resume.opponents), stepText("hand", resume.hand)) : null;
    return (
      <AppShell
        className="app-holdem"
        ribbon={connection ? <ConnectionRibbon state={connection} onRetry={noop} onSignIn={noop} /> : undefined}
        top={<TopBar title={HOLDEM_TITLE} />}
        tabs={<HoldemTabs current="play" />}
        footer={<div className="app-footer-stack"><AppButton disabled={!!connection} onPress={noop}>{PLAY_LABEL}</AppButton></div>}
        overlay={replacing && confirm ? (
          <ConfirmDialog inline open question={confirm.question} confirmLabel={confirm.confirmLabel} cancelLabel={confirm.cancelLabel} destructive onConfirm={noop} onCancel={noop} />
        ) : undefined}
      >
        <Showcase hand={showcase} dim={!!connection} />
        {resume ? (
          <>
            <SectionHeader id="holdem-home-game">Your game</SectionHeader>
            <RuledList labelledBy="holdem-home-game">
              <HoldemGameRow opponents={resume.opponents} outcome={resume.outcome} detail={`Hand ${resume.hand} of ${resume.of}`} date={resume.date} offline={connection === "offline"} />
            </RuledList>
          </>
        ) : <EmptyLine>No games yet.</EmptyLine>}
      </AppShell>
    );
  },
});

/* Choosing opponents and length */
export type OpponentsProps = {
  /** The person's order. */
  readonly you: HoldemOrder;
  /** The chosen model for each order (the person's entry is ignored). */
  readonly picks: readonly [AppModel | null, AppModel | null, AppModel | null, AppModel | null];
  readonly length: number;
  readonly error?: string;
  /** The list of models, open for one order. Models chosen for another order are left out: a game has three different models. */
  readonly picker?: { readonly order: HoldemOrder; readonly models: readonly AppModel[]; readonly error?: string } | null;
  readonly busy?: boolean;
};
export const opponentsScreen = defineScreen<OpponentsProps>({
  id: "opponents", name: "Choose an opponent", group: "opponents",
  render: ({ you, picks, length, error, picker = null, busy = false }) => {
    const chosen = picks.filter((pick, i) => i !== you - 1 && pick) as AppModel[];
    const ready = chosen.length === 3 && chosen.every((model) => (model.status ?? "ready") === "ready");
    const elsewhere = picker ? new Set(picks.filter((pick, i) => pick && i !== picker.order - 1).map((pick) => pick!.id)) : new Set<string>();
    const listed = picker ? picker.models.filter((model) => !elsewhere.has(model.id)) : [];
    return (
      <AppShell
        className="app-holdem"
        top={<TopBar title="Choose an opponent" back={{ label: "Back", onBack: noop }} />}
        footer={<div className="app-footer-stack"><AppButton disabled={!ready} busy={busy} onPress={noop}>{PLAY_LABEL}</AppButton></div>}
        overlay={picker ? (
          <AppSheet inline open onClose={noop} title={orderSpoken(picker.order)}>
            {picker.error ? <ErrorLine action={<AppButton variant="link" onPress={noop}>Try again</AppButton>}>{picker.error}</ErrorLine> : null}
            {!picker.error && !listed.length ? <EmptyLine>No models to play right now.</EmptyLine> : null}
            {listed.length ? (
              <RuledList label="Models">
                {listed.map((model) => <OpponentRow key={model.id} model={model} showRecord={false} selected={picks[picker.order - 1]?.id === model.id} onPress={noop} />)}
              </RuledList>
            ) : null}
            <AppButton variant="secondary" onPress={noop}>Close</AppButton>
          </AppSheet>
        ) : undefined}
      >
        <SectionHeader id="holdem-players">Players</SectionHeader>
        <RuledList labelledBy="holdem-players">
          {([1, 2, 3, 4] as const).map((order) => {
            if (order === you) return <RuledRow key={order} lead={<OrderMark order={order} />}><span className="app-row__title">You</span></RuledRow>;
            const model = picks[order - 1];
            if (!model) return <RuledRow key={order} lead={<OrderMark order={order} />} onPress={noop} ariaLabel={`Choose who ${orderSpoken(order).toLowerCase()}`}><span className="app-holdem-choose">Choose a model</span></RuledRow>;
            const status = model.status ?? "ready";
            return (
              <RuledRow key={order} lead={<OrderMark order={order} />} onPress={noop} unavailable={status !== "ready"} trailing={status !== "ready" ? <span className="app-row__status">{MODEL_STATUS_LABELS[status]}</span> : undefined}>
                <span className="app-row__title">{modelDisplayName(model)}</span>
                {model.makerName?.trim() ? <span className="app-row__meta"><span>{model.makerName}</span></span> : null}
              </RuledRow>
            );
          })}
        </RuledList>
        {error ? <ErrorLine>{error}</ErrorLine> : null}
        <SectionHeader>Length</SectionHeader>
        <LengthStepper value={length} />
      </AppShell>
    );
  },
});

/* A model's page */
export type ModelGame = { readonly opponents: readonly AppModel[]; readonly outcome: AppGameOutcome; readonly detail: string; readonly date: AppDate };
export type ModelPageProps = { readonly model: AppModel; readonly games: readonly ModelGame[] };
export const modelScreen = defineScreen<ModelPageProps>({
  id: "model", name: "Model page", group: "model",
  render: ({ model, games }) => (
    <AppShell className="app-holdem" top={<TopBar title="Opponent" back={{ label: "Back", onBack: noop }} />}>
      <ModelHeader model={model} showRecord={false} action={<AppButton onPress={noop}>{PLAY_LABEL}</AppButton>} />
      <SectionHeader id="holdem-model-games">Your games</SectionHeader>
      {games.length ? (
        <RuledList labelledBy="holdem-model-games">
          {games.map((game, index) => <HoldemGameRow key={index} opponents={game.opponents} outcome={game.outcome} detail={game.detail} date={game.date} />)}
        </RuledList>
      ) : <EmptyLine>No games yet.</EmptyLine>}
    </AppShell>
  ),
});

/* Starting a game: the kit's WakingScreen, its joined line naming all three opponents. */
export type WakingProps = { readonly phase: "waking" | "joined" | "failed"; readonly opponents: readonly AppModel[]; readonly you: HoldemOrder; readonly seconds?: number; readonly serverLine?: string; readonly hasLastGame?: boolean };
export const wakingScreen = defineScreen<WakingProps>({
  id: "waking", name: "Starting a game", group: "waking",
  render: ({ phase, opponents, you, seconds, serverLine, hasLastGame = false }) => {
    let model = 0;
    return (
      <WakingScreen
        className="app-holdem"
        phase={phase}
        opponentName={HOLDEM_TITLE}
        opponentNames={opponents.map(modelDisplayName)}
        seconds={seconds}
        serverLine={serverLine}
        hasLastGame={hasLastGame}
        players={(
          <RuledList label="Players">
            {([1, 2, 3, 4] as const).map((order) => {
              const name = order === you ? "You" : modelDisplayName(opponents[model++] ?? { id: "", name: "" });
              return <RuledRow key={order} lead={<OrderMark order={order} />}><span className="app-row__title">{name}</span></RuledRow>;
            })}
          </RuledList>
        )}
      />
    );
  },
});
