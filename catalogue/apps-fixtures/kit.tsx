/* Kit sample screens: the shared shell composed from kit parts, so the kit wall and the copy test
   have something real to check before any game registers screens. Fictional names; a generic board
   that is not any game, so every label is neutral ("Move 6") and one string per step is used for the
   step header, the notation cell and the strip's spoken value. Shared lines come from the kit copy. */
import type { ReactNode } from "react";
import {
  AccountDetails, AccountSetupScreen, ActionRow, AppButton, AppSheet, AppShell, CapturedTray, ConfirmDialog, ConnectionAction,
  ConnectionStatus, CopyActions, FitSurface, DeleteRequestLink, EmptyLine, ErrorLine, GameSummaryRow, IconButton, ModelHeader, NameBar, NamedToken,
  NotationCell, NotationList, NotificationAskSheet, NotificationsScreen, OfflineRibbon, OpponentRow, PlayArea, PositionStrip, ReasoningPanel,
  ReplayControls, ReplayFooter, ReplayStepHeader, ResultBlock, RulesList, RuledList, RuledRow, SearchField, SectionHeader, SettingsRow,
  ShareImageFrame, ShareScreen, SignInCodeScreen, SignInMethodsScreen, SignOutRow, SoundSwitch, StatusLine, SwitchRow, TabBar, ThemePicker,
  TopBar, ViewSwitch, WaitChoice, WaitIndicator, WakingScreen, WelcomeScreen, DisplayNameStep, TextField, SIGN_IN_COPY, defineScreen,
  CONNECTION_ACTIONS, CONNECTION_LINES, ENDED_BY_YOU, READ_REPLAY_LABEL, REPLAY_NOT_READY_LINE, REPLAY_SHARE_LABEL, REPLAY_SHEET_TITLE,
  RESIGN_CONFIRM, RULE_TERMS, SHARED_RULE_LINES, playLabel, replaceGameConfirm, sendingLine, shareSentence, stepText,
  type AppGameOutcome, type AppModel, type AppRecord, type AppVisibility, type ConnectionState, type NotificationsState, type ResultOutcome,
  type ScreenRegistry, type SignInProviderId,
} from "../../src/apps/kit/index";
import { SAMPLE_DATES, SAMPLE_MODELS, SAMPLE_RECORDS, SAMPLE_RECORDS_NO_DRAWS, SAMPLE_WORDS, screenFixtures, type FixtureSet } from "./types";

const noop = () => {};
const GAME = "Chess";
const tabs = (current: string) => <TabBar label="Main" current={current} items={[{ id: "play", label: "Play" }, { id: "games", label: "Games" }, { id: "settings", label: "Settings" }]} />;

/** A generic eight by eight board drawn from the board tokens, with sample marks. Not any game's position. */
export function SampleBoard({ dim = false }: { readonly dim?: boolean }) {
  const cells = Array.from({ length: 64 }, (_, index) => {
    const row = Math.floor(index / 8), col = index % 8;
    const light = (row + col) % 2 === 0;
    const mark = index === 36 || index === 52 ? "last" : index === 4 ? "check" : null;
    const piece = index === 4 || index === 12 || index === 20 ? "dark" : index === 36 || index === 60 || index === 59 ? "light" : null;
    return (
      <span key={index} className={`catalogue-apps-sq catalogue-apps-sq--${light ? "l" : "d"}${mark ? ` catalogue-apps-sq--${mark}` : ""}`}>
        {piece ? <span className={`catalogue-apps-piece catalogue-apps-piece--${piece}`} /> : null}
      </span>
    );
  });
  return <div className={`catalogue-apps-board${dim ? " catalogue-apps-board--dim" : ""}`} role="img" aria-label="Sample board">{cells}</div>;
}
const piece = (colour: "light" | "dark", key: number) => <span key={key} className={`catalogue-apps-piece catalogue-apps-piece--${colour}`} aria-hidden="true" />;

/* The sample game: Atlas 2 makes the odd moves, you the even ones. One spoken string per step. */
const STEPS = 43;
const mover = (step: number, opponent = "Atlas 2") => (step % 2 === 1 ? opponent : "You");
const stepSpoken = (step: number, opponent = "Atlas 2") => (step === 0 ? "Start position" : `Move ${step}, ${mover(step, opponent)}`);
const hasWords = (step: number) => step % 2 === 1 && (step < 10 || step > 30);
const STRIP_WORDS = Array.from({ length: STEPS }, (_, index) => hasWords(index + 1));
const withToken = (words: string, token: string): ReactNode => {
  const at = words.indexOf(token);
  return at < 0 ? words : <>{words.slice(0, at)}<NamedToken>{token}</NamedToken>{words.slice(at + token.length)}</>;
};

/* Welcome and sign-in: the kit compositions. */
type WelcomeProps = { readonly offline?: boolean; readonly fitted?: boolean };
const welcome = defineScreen<WelcomeProps>({
  id: "welcome", name: "Welcome, signed out", group: "entry",
  render: ({ offline = false, fitted = false }) => <WelcomeScreen gameName={GAME} offline={offline} surface={<SampleBoard dim={offline} />} surfaceRatio={fitted ? 1 : undefined} facts={{ primary: "Move 6", secondary: "Atlas 2", date: SAMPLE_DATES.recent }} />,
});

type SignInProps = { readonly providers: readonly SignInProviderId[]; readonly email?: string; readonly error?: "email" | "too-many" | "provider" | null; readonly busy?: boolean };
const signIn = defineScreen<SignInProps>({
  id: "sign-in", name: "Sign-in methods", group: "sign-in",
  render: ({ providers, email = "", error = null, busy = false }) => <SignInMethodsScreen providers={providers} email={email} error={error} busy={busy} failedProvider="Google" />,
});

type CodeProps = { readonly mode: "email" | "authenticator"; readonly code: string; readonly error?: boolean | "too-many"; readonly resendIn?: number };
const signInCode = defineScreen<CodeProps>({
  id: "sign-in-code", name: "Sign-in code", group: "sign-in",
  render: ({ mode, code, error = false, resendIn = 0 }) => <SignInCodeScreen mode={mode} code={code} error={error} resendIn={resendIn} email="you@example.com" />,
});

type SetupProps = { readonly handle: string; readonly visibility: AppVisibility | null; readonly visibilityError?: boolean; readonly handleError?: string | null; readonly extras?: { readonly bio: string; readonly location: string } };
const setup = defineScreen<SetupProps>({
  id: "setup", name: "New account setup", group: "sign-in",
  render: ({ extras, ...props }) => (
    <AccountSetupScreen
      {...props}
      extra={extras ? (
        <>
          <TextField label={SIGN_IN_COPY.bioLabel} value={extras.bio} onChange={noop} optional multiline />
          <TextField label={SIGN_IN_COPY.locationLabel} value={extras.location} onChange={noop} optional />
        </>
      ) : undefined}
    />
  ),
});

/* Home */
type HomeProps = { readonly resume?: { readonly model: AppModel; readonly outcome: AppGameOutcome; readonly detail: string }; readonly offline?: boolean; readonly empty?: boolean; readonly replace?: boolean };
const home = defineScreen<HomeProps>({
  id: "home", name: "First signed-in screen", group: "home",
  render: ({ resume, offline = false, empty = false, replace = false }) => {
    const confirm = replaceGameConfirm("Atlas 2", stepText("move", 6));
    return (
      <AppShell
        ribbon={offline ? <OfflineRibbon action={<AppButton variant="link" onPress={noop}>{CONNECTION_ACTIONS.retry}</AppButton>}>{CONNECTION_LINES.offline}</OfflineRibbon> : undefined}
        top={<TopBar title="eSlams Chess" />}
        tabs={tabs("play")}
        footer={<div className="app-footer-stack"><AppButton disabled={offline} onPress={noop}>{playLabel(GAME)}</AppButton></div>}
        overlay={replace ? <ConfirmDialog inline open question={confirm.question} confirmLabel={confirm.confirmLabel} cancelLabel={confirm.cancelLabel} destructive onConfirm={noop} onCancel={noop} /> : undefined}
      >
        <SampleBoard dim={offline} />
        {resume ? (
          <RuledList label="Your game">
            <GameSummaryRow opponent={resume.model} outcome={resume.outcome} detail={resume.detail} date={SAMPLE_DATES.today} onPress={noop} />
          </RuledList>
        ) : null}
        {empty ? <EmptyLine>No games yet.</EmptyLine> : null}
      </AppShell>
    );
  },
});

/* Opponents */
type OpponentsProps = { readonly models: readonly { readonly model: AppModel; readonly record?: AppRecord }[]; readonly selected?: string; readonly error?: string; readonly draws?: boolean };
const opponents = defineScreen<OpponentsProps>({
  id: "opponents", name: "Opponent list", group: "opponents",
  render: ({ models, selected, error, draws }) => (
    <AppShell top={<TopBar title="Opponent" back={{ label: "Back", onBack: noop }} />}>
      {error ? <ErrorLine action={<AppButton variant="link" onPress={noop}>{CONNECTION_ACTIONS.retry}</AppButton>}>{error}</ErrorLine> : null}
      {!error && !models.length ? <EmptyLine>No models to play right now.</EmptyLine> : null}
      {models.length ? (
        <>
          <SectionHeader id="played">Played</SectionHeader>
          <RuledList labelledBy="played">
            {models.map(({ model, record }) => <OpponentRow key={model.id} model={model} record={record} draws={draws} selected={model.id === selected} onPress={noop} />)}
          </RuledList>
        </>
      ) : null}
    </AppShell>
  ),
});

/* Model page */
type ModelProps = { readonly model: AppModel; readonly record: AppRecord | null; readonly draws?: boolean };
const modelPage = defineScreen<ModelProps>({
  id: "model", name: "Model page", group: "model",
  render: ({ model, record, draws }) => (
    <AppShell top={<TopBar title="Opponent" back={{ label: "Back to opponents", onBack: noop }} />}>
      <ModelHeader model={model} record={record} draws={draws} action={<AppButton onPress={noop}>{playLabel(GAME)}</AppButton>} />
      <SectionHeader>Your games</SectionHeader>
      {record && record.won + record.lost + (record.drawn ?? 0) > 0 ? (
        <RuledList>
          <GameSummaryRow opponent={model} outcome="won" detail="Move 43" date={SAMPLE_DATES.recent} onPress={noop} />
          <GameSummaryRow opponent={model} outcome="lost" detail="Move 18" date={SAMPLE_DATES.older} onPress={noop} />
        </RuledList>
      ) : <EmptyLine>No games yet.</EmptyLine>}
    </AppShell>
  ),
});

/* Waking: the kit composition. */
type WakingProps = { readonly phase: "waking" | "joined" | "failed"; readonly seconds?: number; readonly serverLine?: string; readonly hasLastGame?: boolean };
const waking = defineScreen<WakingProps>({
  id: "waking", name: "Starting a game", group: "waking",
  render: ({ phase, seconds, serverLine, hasLastGame = false }) => (
    <WakingScreen phase={phase} opponentName="Atlas 2" subtitle="You move second" seconds={seconds} serverLine={serverLine} hasLastGame={hasLastGame}
      surface={<SampleBoard dim />}
      players={<RuledList label="Players"><RuledRow lead={<span className="app-row__label">First</span>}><span className="app-row__title">Atlas 2</span></RuledRow><RuledRow lead={<span className="app-row__label">Second</span>}><span className="app-row__title">You</span></RuledRow></RuledList>} />
  ),
});

/* Play: the small-screen pattern. AppShell fit, PlayArea fit, status in the footer, confirm bars in the footer. */
type PlayProps = {
  readonly moment: "turn" | "thinking" | "wait-30" | "wait-120" | "check" | "chosen" | "sending" | "resign" | "menu";
  readonly flipped?: boolean; readonly seconds?: number; readonly far?: AppModel;
};
const play = defineScreen<PlayProps>({
  id: "play", name: "Game in progress (small-screen pattern)", group: "play",
  render: ({ moment, flipped = false, seconds = 0, far = SAMPLE_MODELS.atlas }) => {
    const farName = far.name || "Unknown model";
    const personTurn = moment !== "thinking" && moment !== "wait-30" && moment !== "wait-120" && moment !== "sending";
    const status: Record<PlayProps["moment"], ReactNode> = {
      turn: <StatusLine primary="Your move." secondary={`${farName} moved. Move 6.`} />,
      thinking: <StatusLine who={farName} primary="is thinking." secondary={<WaitIndicator seconds={seconds} />} />,
      "wait-30": <StatusLine primary="Still thinking." secondary={<WaitIndicator seconds={seconds} />} />,
      "wait-120": <StatusLine primary="Two minutes, no move." secondary={<WaitIndicator seconds={seconds} />} />,
      check: <StatusLine primary="Check." secondary={`${farName} moved. Move 6.`} tone="alert" />,
      chosen: <StatusLine primary="Your move." secondary="Move 6." />,
      sending: <StatusLine primary={sendingLine("move")} secondary="Move 6." />,
      resign: <StatusLine primary="Your move." />,
      menu: <StatusLine primary="Your move." />,
    };
    const icons = <div className="catalogue-apps-icons"><IconButton icon="previous" label="Back one move" onPress={noop} /><IconButton icon="next" label="Forward one move" disabled /><IconButton icon="list" label="Moves" onPress={noop} /><span className="catalogue-apps-grow" /><IconButton icon="flip" label="Flip the board" pressed={flipped} onPress={noop} /><IconButton icon="menu" label="Game menu" onPress={noop} /></div>;
    const footer = moment === "wait-30" ? <WaitChoice compact stage="keep-or-leave" onKeepWaiting={noop} onLeave={noop} />
      : moment === "wait-120" ? <WaitChoice compact stage="keep-or-claim" onKeepWaiting={noop} onLeave={noop} onClaim={noop} />
        : moment === "chosen" ? <ActionRow compact><AppButton variant="secondary" onPress={noop}>Cancel</AppButton><AppButton onPress={noop}>Place it</AppButton></ActionRow>
          : icons;
    return (
      <AppShell
        fit
        footerStatus={status[moment]}
        footer={footer}
        overlay={moment === "resign"
          ? <ConfirmDialog inline open question={RESIGN_CONFIRM.question} confirmLabel={RESIGN_CONFIRM.confirmLabel} cancelLabel={RESIGN_CONFIRM.cancelLabel} destructive onConfirm={noop} onCancel={noop} />
          : moment === "menu" ? <AppSheet inline open onClose={noop} title="Game"><RuledList><RuledRow onPress={noop}>How chess works here</RuledRow><RuledRow onPress={noop}>Leave for now</RuledRow><RuledRow onPress={noop} tone="danger">Resign</RuledRow><RuledRow onPress={noop}>Close</RuledRow></RuledList></AppSheet> : undefined}
      >
        <PlayArea
          fit
          flipped={flipped}
          board={<SampleBoard />}
          far={{ name: farName, toMove: !personTurn, fact: "First", detail: <CapturedTray colour="light" items={[piece("light", 1)]} label="Captured: one piece" /> }}
          near={{ name: "You", toMove: personTurn, fact: "Second", detail: <CapturedTray colour="dark" items={[piece("dark", 1)]} label="Captured: one piece" /> }}
        />
      </AppShell>
    );
  },
});

/* Connection and session states, on the small-screen play layout. */
type ConnectionProps = { readonly state: ConnectionState; readonly serverLine?: string };
const connection = defineScreen<ConnectionProps>({
  id: "connection", name: "Offline, reconnecting, signed out, changed elsewhere, unconfirmed", group: "play",
  render: ({ state, serverLine }) => (
    <AppShell fit footerStatus={<ConnectionStatus state={state} secondary={serverLine} />} footer={<ConnectionAction state={state} onRetry={noop} onSignIn={noop} onSendAgain={noop} />}>
      <PlayArea fit board={<SampleBoard dim={state === "offline" || state === "signed-out"} />} far={{ name: "Atlas 2", fact: "First" }} near={{ name: "You", toMove: true, fact: "Second" }} />
    </AppShell>
  ),
});

/* Result */
type ResultProps = { readonly outcome: ResultOutcome; readonly sentence: string; readonly ending: string; readonly copied?: string | null; readonly saving?: boolean; readonly ask?: boolean };
const result = defineScreen<ResultProps>({
  id: "result", name: "Result", group: "result",
  render: ({ outcome, sentence, ending, copied = null, saving = false, ask = false }) => (
    <AppShell top={<TopBar title="Atlas 2" subtitle="You moved second" back={{ label: "Back to play", onBack: noop }} />} tabs={tabs("play")} overlay={ask ? <NotificationAskSheet inline /> : undefined}>
      <ResultBlock
        outcome={outcome} sentence={sentence} ending={ending}
        primary={{ label: playLabel(GAME), onPress: noop }}
        secondary={saving ? undefined : { label: READ_REPLAY_LABEL, onPress: noop }}
        copies={[{ format: "PGN", label: "Copy the game as PGN", onCopy: noop }]}
        copiedFormat={copied}
      >
        <SampleBoard />
        {saving ? <EmptyLine>{REPLAY_NOT_READY_LINE}</EmptyLine> : null}
      </ResultBlock>
    </AppShell>
  ),
});

/* Replay: the small-screen pattern. Fitted board, compact step header, fitted words with the "more" cue, compact footer. */
type ReplayProps = { readonly index: number; readonly words?: string; readonly view?: "board" | "moves"; readonly sheet?: boolean; readonly playing?: boolean };
const replay = defineScreen<ReplayProps>({
  id: "replay", name: "Replay (small-screen pattern)", group: "replay",
  render: ({ index, words, view = "board", sheet = false, playing = false }) => {
    const kind = index === 0 ? "start" : index % 2 === 0 ? "person" : words ? "words" : "none";
    return (
      <AppShell
        fit
        top={<TopBar title="Atlas 2" subtitle={SAMPLE_DATES.recent.label} back={{ label: "Back to your games", onBack: noop }} />}
        footer={(
          <ReplayFooter
            strip={<PositionStrip count={STEPS} index={index} words={STRIP_WORDS} onSeek={noop} label="Move in the game" valueText={(at) => stepSpoken(at)} />}
            controls={<ReplayControls compact onFirst={noop} onPrevious={noop} onNext={noop} onLast={noop} onTogglePlay={noop} playing={playing} atStart={index === 0} atEnd={index === STEPS} />}
            view={<ViewSwitch label="View" value={view} onChange={noop} options={[{ value: "board", label: "Board" }, { value: "moves", label: "Moves" }]} />}
            share={<IconButton icon="share" label={REPLAY_SHARE_LABEL} onPress={noop} />}
          />
        )}
        overlay={sheet ? <AppSheet inline open onClose={noop} title={REPLAY_SHEET_TITLE}><RuledList><RuledRow onPress={noop}>Share an image of this game</RuledRow></RuledList><CopyActions copies={[{ format: "PGN", label: "Copy the game as PGN", onCopy: noop }]} /><RuledList><RuledRow onPress={noop}>Close</RuledRow></RuledList></AppSheet> : undefined}
      >
        {view === "moves" ? (
          <NotationList label="Moves" emptyLine="No moves yet." columns="3.5em 1fr" maxRows={40}
            items={Array.from({ length: STEPS }, (_, row) => row + 1)} getKey={String}
            renderRow={(step) => <><NotationCell kind="number">{step}</NotationCell><NotationCell current={step === index} hasWords={hasWords(step)} onSelect={noop} label={stepSpoken(step)}>{mover(step)}</NotationCell></>}
          />
        ) : (
          <>
            <FitSurface><SampleBoard /></FitSurface>
            <ReplayStepHeader label={index === 0 ? "Start" : `Move ${index}`} who={index === 0 ? "" : mover(index)} position={`${index} of ${STEPS}`} />
            <ReasoningPanel fit kind={kind} speaker="Atlas 2" words={words ? withToken(words, "d3") : undefined} onMore={words && words.length > 120 ? noop : undefined}
              action={kind === "none" ? <AppButton variant="link" onPress={noop}>Go to the next move with words</AppButton> : undefined} />
          </>
        )}
      </AppShell>
    );
  },
});
/* Games list */
type GamesProps = { readonly rows: readonly { readonly model: AppModel; readonly outcome: AppGameOutcome; readonly detail: string; readonly offline?: boolean }[]; readonly offline?: boolean };
const games = defineScreen<GamesProps>({
  id: "games", name: "Past games", group: "games",
  render: ({ rows, offline = false }) => (
    <AppShell ribbon={offline ? <OfflineRibbon>{CONNECTION_LINES.offline}</OfflineRibbon> : undefined} top={<TopBar title="Games" />} tabs={tabs("games")}>
      {rows.length ? (
        <RuledList label="Your games">
          {rows.map((row, index) => <GameSummaryRow key={index} opponent={row.model} outcome={row.outcome} detail={row.detail} date={index ? SAMPLE_DATES.older : SAMPLE_DATES.recent} offline={row.offline} onPress={noop} />)}
        </RuledList>
      ) : <EmptyLine>No games yet.</EmptyLine>}
    </AppShell>
  ),
});

/* Settings */
type SettingsProps = { readonly view: "list" | "appearance" | "account"; readonly notifications: NotificationsState };
const settings = defineScreen<SettingsProps>({
  id: "settings", name: "Settings", group: "settings",
  render: ({ view, notifications }) => (
    <AppShell top={view === "list" ? <TopBar title="Settings" subtitle="brisk-bishop-204" /> : <TopBar title={view === "appearance" ? "Appearance" : "Account"} back={{ label: "Back to settings", onBack: noop }} />} tabs={tabs("settings")}>
      {view === "list" ? (
        <RuledList>
          <SettingsRow label="Appearance" value="Match my phone" onPress={noop} />
          <SoundSwitch checked={false} onChange={noop} />
          <SwitchRow label="Haptics" checked onChange={noop} />
          <SwitchRow label="Board coordinates" checked onChange={noop} />
          <SettingsRow label="Notifications" value={notifications === "on" ? "On" : notifications === "off" ? "Off" : "Not asked yet"} onPress={noop} />
          <SettingsRow label="Who can see your games" value="Everyone" onPress={noop} />
          <SettingsRow label="How chess works here" onPress={noop} />
          <SettingsRow label="Account" value="you@example.com" onPress={noop} />
          <SettingsRow label="About, terms and privacy" onPress={noop} />
          <DeleteRequestLink href="#delete-request" />
          <SignOutRow onSignOut={noop} />
        </RuledList>
      ) : null}
      {view === "appearance" ? <ThemePicker value="system" onChange={noop} /> : null}
      {view === "account" ? (
        <>
          <AccountDetails details={[{ label: "Handle", value: "brisk-bishop-204", action: <AppButton variant="link" onPress={noop}>Change</AppButton> }, { label: "Email", value: "a.very.long.address.for.testing@example-domain-for-the-catalogue.co.uk", action: <AppButton variant="link" onPress={noop}>Change</AppButton> }]} />
          <AccountDetails title="Ways you sign in" details={[{ label: "Email code", value: "On" }, { label: "Google", value: "Linked", action: <AppButton variant="link" onPress={noop}>Unlink</AppButton> }, { label: "GitHub", value: "Not linked", action: <AppButton variant="link" onPress={noop}>Link</AppButton> }]} />
        </>
      ) : null}
    </AppShell>
  ),
});

/* Notifications: the kit composition. */
type NotificationsProps = { readonly state: NotificationsState; readonly items?: boolean };
const notifications = defineScreen<NotificationsProps>({
  id: "notifications", name: "Notifications", group: "settings",
  render: ({ state, items = false }) => (
    <NotificationsScreen state={state} tabs={tabs("settings")} items={items ? [{ line: "Atlas 2 moved. Your move.", date: SAMPLE_DATES.today }, { line: "Your replay against Lyra is ready.", date: SAMPLE_DATES.recent }] : []} />
  ),
});

/* Rules: shared term labels, the game's own lines. */
const rules = defineScreen<Record<string, never>>({
  id: "rules", name: "Rules page", group: "rules",
  render: () => (
    <AppShell top={<TopBar title="How chess works here" back={{ label: "Back to settings", onBack: noop }} />}>
      <RulesList rules={[
        { term: RULE_TERMS.game, line: "Standard chess." },
        { term: RULE_TERMS.moveLimit, line: "A game is drawn at 240 half-moves." },
        { term: RULE_TERMS.resigning, line: SHARED_RULE_LINES.resigning },
        { term: RULE_TERMS.longWaits, line: "After two minutes without a move from the model you may claim the win." },
        { term: RULE_TERMS.closing, line: "A game with no move from you for seven days is closed." },
        { term: RULE_TERMS.oneGame, line: SHARED_RULE_LINES.oneGame },
        { term: RULE_TERMS.reasoning, line: SHARED_RULE_LINES.reasoning },
      ]} />
    </AppShell>
  ),
});

/* Share image: the kit composition. Win, loss, draw, public or not, handle and the app's name. */
type ShareProps = { readonly outcome: "won" | "lost" | "drawn"; readonly quote?: boolean; readonly isPublic?: boolean };
const share = defineScreen<ShareProps>({
  id: "share", name: "Share image", group: "share",
  render: ({ outcome, quote = true, isPublic = true }) => (
    <ShareScreen gameName={GAME} outcome={outcome} sentence={shareSentence(outcome, "brisk-bishop-204", "Atlas 2")} detail="Move 43." date={SAMPLE_DATES.recent}
      surface={<SampleBoard />} quote={quote ? { words: SAMPLE_WORDS.short, speaker: "Atlas 2" } : null} handle="brisk-bishop-204" isPublic={isPublic} />
  ),
});

/* Parts added for the game agents: search, view switch, compact buttons, slots, uncounted records, no draws, confirm body. */
type PartsProps = { readonly part: "search" | "search-empty" | "switch" | "menu" | "bars" | "notation" | "uncounted" | "no-draws" | "name" | "share" | "confirm-body" | "ended" };
const SEARCH_MODELS = [SAMPLE_MODELS.atlas, SAMPLE_MODELS.lyra, SAMPLE_MODELS.orion];
const parts = defineScreen<PartsProps>({
  id: "parts", name: "Search, view switch, dense controls and slots", group: "games",
  render: ({ part }) => (
    <AppShell
      top={<TopBar title={part.startsWith("search") ? "Opponent" : "Parts"} back={{ label: "Back", onBack: noop }} />}
      tabs={part === "switch" ? tabs("games") : undefined}
      overlay={part === "confirm-body" ? <ConfirmDialog inline open question="Pass?" body={<SampleBoard />} confirmLabel="Pass" cancelLabel="Keep playing" onConfirm={noop} onCancel={noop} /> : undefined}
    >
      {part === "search" ? (
        <>
          <div className="app-stack"><SearchField label="Find a model" value="atl" onChange={noop} /></div>
          <RuledList>{SEARCH_MODELS.slice(0, 1).map((model) => <OpponentRow key={model.id} model={model} record={SAMPLE_RECORDS.some} onPress={noop} />)}</RuledList>
        </>
      ) : null}
      {part === "search-empty" ? <div className="app-stack"><SearchField label="Find a model" hideLabel value="Lyra Long Context Preview Edition 2026 Experimental" onChange={noop} emptyLine="No models match." /></div> : null}
      {part === "switch" ? (
        <div className="app-stack">
          <ViewSwitch label="View" value="board" onChange={noop} options={[{ value: "board", label: "Board" }, { value: "moves", label: "Moves" }]} />
          <ViewSwitch label="View" value="record" onChange={noop} options={[{ value: "list", label: "List" }, { value: "tape", label: "Tape" }, { value: "record", label: "Record" }]} />
        </div>
      ) : null}
      {part === "menu" ? (
        <div className="app-stack">
          <div className="catalogue-apps-dense">
            <AppButton size="compact" variant="secondary" onPress={noop}>Fold</AppButton>
            <AppButton size="compact" variant="secondary" onPress={noop}>Check</AppButton>
            <AppButton size="compact" variant="secondary" onPress={noop}>Call</AppButton>
            <AppButton size="compact" onPress={noop}>Raise by 4</AppButton>
          </div>
          <ActionRow><AppButton size="compact" variant="secondary" onPress={noop}>3</AppButton><AppButton size="compact" variant="secondary" onPress={noop}>5</AppButton><AppButton size="compact" onPress={noop}>9</AppButton><AppButton size="compact" variant="secondary" disabled onPress={noop}>15</AppButton></ActionRow>
        </div>
      ) : null}
      {part === "bars" ? (
        <>
          <NameBar name="Atlas 2" fact="Paper" toMove end="4 to 3" />
          <NameBar name="Lyra Long Context Preview Edition 2026 Experimental" fact="Player 2" end="18" detail={<CapturedTray size="sm" colour="dark" items={Array.from({ length: 15 }, (_, index) => piece("dark", index))} label="Captured: fifteen dark pieces" />} />
          <NameBar name="You" fact="Second" detail={<CapturedTray colour="light" items={Array.from({ length: 15 }, (_, index) => piece("light", index))} label="Captured: fifteen light pieces" />} />
        </>
      ) : null}
      {part === "notation" ? (
        <NotationList label="Streets" emptyLine="No hands yet." columns="3.5em 1fr 1fr" items={["Pre-flop", "Flop"]} getKey={String}
          renderRow={(street, index) => index === 0
            ? <><NotationCell kind="number">1</NotationCell><NotationCell span={2} className="catalogue-apps-street" label="Pre-flop, Atlas 2 raises by 4">{street}: raise by 4</NotationCell></>
            : <><NotationCell kind="number">2</NotationCell><NotationCell label="Flop, you check" current>Check</NotationCell><NotationCell label="Flop, Atlas 2 bets 2" hasWords>Bet 2</NotationCell></>} />
      ) : null}
      {part === "uncounted" ? (
        <>
          <ModelHeader model={SAMPLE_MODELS.atlas} showRecord={false} action={<AppButton onPress={noop}>{playLabel("Hold'em")}</AppButton>} />
          <RuledList>{SEARCH_MODELS.map((model) => <OpponentRow key={model.id} model={model} showRecord={false} onPress={noop} />)}</RuledList>
        </>
      ) : null}
      {part === "no-draws" ? (
        <>
          <ModelHeader model={SAMPLE_MODELS.atlas} record={SAMPLE_RECORDS_NO_DRAWS.some} action={<AppButton onPress={noop}>{playLabel("Go")}</AppButton>} />
          <RuledList>
            <OpponentRow model={SAMPLE_MODELS.lyra} record={SAMPLE_RECORDS_NO_DRAWS.many} onPress={noop} />
            <OpponentRow model={SAMPLE_MODELS.orion} record={SAMPLE_RECORDS.some} draws={false} onPress={noop} />
            <OpponentRow model={SAMPLE_MODELS.vega} record={SAMPLE_RECORDS_NO_DRAWS.none} onPress={noop} />
          </RuledList>
        </>
      ) : null}
      {part === "name" ? (
        <div className="app-stack">
          <DisplayNameStep label="Your handle" value="brisk-bishop-204" onChange={noop} onShuffle={noop} onSubmit={noop} showSubmit={false} />
          <AppButton onPress={noop}>{playLabel("Hold'em")}</AppButton>
        </div>
      ) : null}
      {part === "share" ? (
        <div className="app-stack">
          <ShareImageFrame gameName="eSlams Hold'em" outcome="won" sentence="brisk-bishop-204 won the hand." players="Hand 6" date={SAMPLE_DATES.recent} board={<SampleBoard />}
            detail={<><span>brisk-bishop-204 20</span><span>Atlas 2 14</span><span>Lyra 17</span><span>Orion 9</span></>} />
        </div>
      ) : null}
      {part === "ended" ? (
        <ResultBlock outcome="no-result" sentence={ENDED_BY_YOU} ending="Ended by you, move 12." primary={{ label: playLabel(GAME), onPress: noop }} headingLevel={2} />
      ) : null}
    </AppShell>
  ),
});

export const kitScreens: ScreenRegistry = [welcome, signIn, signInCode, setup, home, opponents, modelPage, waking, play, connection, result, replay, games, settings, notifications, rules, share, parts];

const m = SAMPLE_MODELS;
/** Sample server text for the failed start: the server's own line is shown verbatim. */
const SAMPLE_SERVER_LINE = "session_start_failed: no answer within 60s";
export const kitFixtures: FixtureSet = [
  screenFixtures(welcome, [
    { id: "welcome", label: "Welcome", props: {} },
    { id: "offline", label: "Welcome, offline", props: { offline: true } },
    { id: "fitted", label: "Surface shrinks to fit (surfaceRatio)", props: { fitted: true } },
  ]),
  screenFixtures(signIn, [
    { id: "ios", label: "iPhone: Apple offered", props: { providers: ["apple", "google", "github"], email: "" } },
    { id: "android", label: "Android", props: { providers: ["google", "github"], email: "you@example.com", busy: true } },
    { id: "email-error", label: "Email, error", props: { providers: ["google", "github"], email: "you@example", error: "email" } },
    { id: "too-many", label: "Too many tries", props: { providers: ["google", "github"], email: "you@example.com", error: "too-many" } },
    { id: "provider-failed", label: "Provider did not finish", props: { providers: ["apple", "google", "github"], email: "", error: "provider" } },
  ]),
  screenFixtures(signInCode, [
    { id: "email", label: "Email code, half typed, resend counting down", props: { mode: "email", code: "482", resendIn: 42 } },
    { id: "email-error", label: "Email code, wrong", props: { mode: "email", code: "482913", error: true } },
    { id: "authenticator", label: "Authenticator code", props: { mode: "authenticator", code: "" } },
    { id: "authenticator-error", label: "Authenticator code, wrong", props: { mode: "authenticator", code: "123456", error: true } },
    { id: "too-many", label: "Too many tries", props: { mode: "email", code: "", error: "too-many" } },
  ]),
  screenFixtures(setup, [
    { id: "setup", label: "Handle, visibility not chosen", props: { handle: "brisk-bishop-204", visibility: null } },
    { id: "visibility-error", label: "Tried to go on without choosing", props: { handle: "brisk-bishop-204", visibility: null, visibilityError: true } },
    { id: "handle-taken", label: "Handle taken, long handle", props: { handle: "a-very-long-handle-for-testing-the-field-2026", visibility: "only-you", handleError: "That handle is taken." } },
    { id: "extras", label: "Bio and location (TextField)", props: { handle: "brisk-bishop-204", visibility: "everyone", extras: { bio: "Plays the Sicilian.", location: "Leeds" } } },
  ]),
  screenFixtures(home, [
    { id: "resume", label: "Your move in a game", props: { resume: { model: m.atlas, outcome: "your-move", detail: "Move 6" } } },
    { id: "resume-long", label: "Long opponent name", props: { resume: { model: m.lyra, outcome: "their-move", detail: "Move 7" } } },
    { id: "replace", label: "Another game is open: confirm", props: { replace: true, resume: { model: m.atlas, outcome: "your-move", detail: "Move 6" } } },
    { id: "empty", label: "No games", props: { empty: true } },
    { id: "offline", label: "Offline", props: { offline: true, resume: { model: m.atlas, outcome: "your-move", detail: "Move 6" } } },
  ]),
  screenFixtures(opponents, [
    { id: "list", label: "Every row state", props: { selected: m.atlas.id, models: [{ model: m.atlas, record: SAMPLE_RECORDS.some }, { model: m.lyra, record: SAMPLE_RECORDS.many }, { model: m.orion }, { model: m.nova, record: SAMPLE_RECORDS.some }, { model: m.vega, record: SAMPLE_RECORDS.some }, { model: m.unnamed }] } },
    { id: "no-draws", label: "A game that cannot draw", props: { draws: false, models: [{ model: m.atlas, record: SAMPLE_RECORDS_NO_DRAWS.some }, { model: m.lyra, record: SAMPLE_RECORDS_NO_DRAWS.many }, { model: m.orion }] } },
    { id: "empty", label: "Empty", props: { models: [] } },
    { id: "error", label: "Error", props: { models: [], error: "The list did not load." } },
  ]),
  screenFixtures(modelPage, [
    { id: "played", label: "With a record", props: { model: m.atlas, record: SAMPLE_RECORDS.some } },
    { id: "no-draws", label: "With a record, no draws", props: { model: m.atlas, record: SAMPLE_RECORDS_NO_DRAWS.some } },
    { id: "never", label: "Never played, no maker", props: { model: m.orion, record: null } },
    { id: "retired", label: "Retired", props: { model: m.vega, record: SAMPLE_RECORDS.some } },
    { id: "long", label: "Long name, large counts", props: { model: m.lyra, record: SAMPLE_RECORDS.many } },
  ]),
  screenFixtures(waking, [
    { id: "waking", label: "Setting up", props: { phase: "waking", seconds: 9 } },
    { id: "joined", label: "Joined", props: { phase: "joined" } },
    { id: "failed", label: "Would not start, last game to read", props: { phase: "failed", hasLastGame: true } },
    { id: "failed-server", label: "Would not start, sample server text", props: { phase: "failed", serverLine: SAMPLE_SERVER_LINE } },
  ]),
  screenFixtures(play, [
    { id: "turn", label: "Your move", props: { moment: "turn" } },
    { id: "flipped", label: "Flipped: name bars move", props: { moment: "turn", flipped: true } },
    { id: "thinking", label: "Model thinking", props: { moment: "thinking", seconds: 14 } },
    { id: "wait-30", label: "Long wait", props: { moment: "wait-30", seconds: 47 } },
    { id: "wait-120", label: "Claim available", props: { moment: "wait-120", seconds: 121 } },
    { id: "check", label: "Check", props: { moment: "check" } },
    { id: "chosen", label: "Confirm bar in the footer", props: { moment: "chosen" } },
    { id: "sending", label: "Sending", props: { moment: "sending" } },
    { id: "resign", label: "Resign confirm", props: { moment: "resign" } },
    { id: "menu", label: "Game menu", props: { moment: "menu" } },
    { id: "long-name", label: "Long opponent name", props: { moment: "thinking", seconds: 3, far: m.lyra } },
  ]),
  screenFixtures(connection, [
    { id: "offline", label: "Offline", props: { state: "offline" } },
    { id: "reconnecting", label: "Reconnecting", props: { state: "reconnecting" } },
    { id: "signed-out", label: "Signed out", props: { state: "signed-out" } },
    { id: "changed", label: "Changed on another device", props: { state: "changed" } },
    { id: "unconfirmed", label: "Last move not confirmed", props: { state: "unconfirmed" } },
  ]),
  screenFixtures(result, [
    { id: "won", label: "Won", props: { outcome: "won", sentence: "You won. Somewhere, a datacenter is embarrassed.", ending: "Move 43." } },
    { id: "lost", label: "Lost, copied", props: { outcome: "lost", sentence: "Atlas 2 won.", ending: "Move 29.", copied: "PGN" } },
    { id: "drawn", label: "Drawn", props: { outcome: "drawn", sentence: "A draw.", ending: "Move 61." } },
    { id: "no-result", label: "No result, replay not ready", props: { outcome: "no-result", sentence: "No result.", ending: "Model unavailable, move 4.", saving: true } },
    { id: "ask", label: "Notification ask", props: { outcome: "won", sentence: "You won. Somewhere, a datacenter is embarrassed.", ending: "Move 43.", ask: true } },
  ]),
  screenFixtures(replay, [
    { id: "words", label: "Long words: two lines and the more cue", props: { index: 33, words: SAMPLE_WORDS.long } },
    { id: "short-words", label: "Short words", props: { index: 5, words: SAMPLE_WORDS.short } },
    { id: "none", label: "No words", props: { index: 21 } },
    { id: "person", label: "Your move", props: { index: 22 } },
    { id: "start", label: "Start", props: { index: 0 } },
    { id: "playing", label: "Playing", props: { index: 33, words: SAMPLE_WORDS.long, playing: true } },
    { id: "moves", label: "Moves view", props: { index: 12, view: "moves" } },
    { id: "sheet", label: "Share and copy sheet", props: { index: 33, words: SAMPLE_WORDS.short, sheet: true } },
  ]),
  screenFixtures(games, [
    { id: "list", label: "Games, one offline", props: { rows: [{ model: m.atlas, outcome: "won", detail: "Move 43" }, { model: m.lyra, outcome: "drawn", detail: "Move 61" }, { model: m.vega, outcome: "lost", detail: "Move 18", offline: true }, { model: m.orion, outcome: "no-result", detail: "Move 4" }] } },
    { id: "empty", label: "Empty", props: { rows: [] } },
  ]),
  screenFixtures(settings, [
    { id: "list", label: "Settings, notifications not asked", props: { view: "list", notifications: "not-asked" } },
    { id: "appearance", label: "Theme picker", props: { view: "appearance", notifications: "on" } },
    { id: "account", label: "Account details, long email", props: { view: "account", notifications: "on" } },
  ]),
  screenFixtures(notifications, [
    { id: "not-asked", label: "Not asked yet", props: { state: "not-asked" } },
    { id: "on", label: "On, recent lines", props: { state: "on", items: true } },
    { id: "on-empty", label: "On, nothing yet", props: { state: "on" } },
    { id: "off", label: "Off on the phone", props: { state: "off" } },
  ]),
  screenFixtures(rules, [{ id: "rules", label: "Rules only", props: {} }]),
  screenFixtures(parts, [
    { id: "search", label: "Search with text", props: { part: "search" } },
    { id: "search-empty", label: "Search, nothing matches, label spoken only", props: { part: "search-empty" } },
    { id: "switch", label: "View switch, two and three", props: { part: "switch" } },
    { id: "menu", label: "Compact buttons in a dense menu", props: { part: "menu" } },
    { id: "bars", label: "Name bar end slot, wrapping trays", props: { part: "bars" } },
    { id: "notation", label: "Spanning cell, spoken labels without selection", props: { part: "notation" } },
    { id: "uncounted", label: "Results not counted", props: { part: "uncounted" } },
    { id: "no-draws", label: "Records without draws", props: { part: "no-draws" } },
    { id: "name", label: "Handle without its own submit", props: { part: "name" } },
    { id: "share", label: "Share image with a detail slot", props: { part: "share" } },
    { id: "confirm-body", label: "Confirm with a body slot", props: { part: "confirm-body" } },
    { id: "ended", label: "You ended it", props: { part: "ended" } },
  ]),
  screenFixtures(share, [
    { id: "won", label: "Won, public, with words", props: { outcome: "won" } },
    { id: "lost", label: "Lost, no words", props: { outcome: "lost", quote: false } },
    { id: "drawn", label: "Drawn", props: { outcome: "drawn" } },
    { id: "not-public", label: "Not public: no replay line", props: { outcome: "won", isPublic: false } },
  ]),
];
