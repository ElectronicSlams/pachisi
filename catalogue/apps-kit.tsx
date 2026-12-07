/* The single-game app kit: every component in its states, the six themes' tokens, and the kit wall. */
import { useState, type ReactNode } from "react";
import { SectionHead } from "../src/index";
import {
  AppButton, AppShell, AppTheme, ActionRow, CapturedTray, CodeEntry, ConfirmDialog, CopyActions, EmptyLine, ErrorLine,
  GameSummaryRow, IconButton, ModelHeader, ModelIdentity, NameBar, NotationCell, NotationList, OfflineRibbon, OpponentRow,
  PlayArea, PositionStrip, ProviderButton, ReasoningPanel, ReplayControls, ReplayStepHeader, ResultBlock, RuledList, RuledRow,
  SearchField, SectionHeader, ShareImageFrame, StatusLine, ViewSwitch, DisplayNameStep, TabBar, ThemePicker, Toast, TopBar, VisibilityChoice, WaitChoice, WaitIndicator, WakingState,
  copiedLine, replaceGameConfirm, stepText, RESIGN_CONFIRM, WAKING_COPY, APP_THEMES, APP_THEME_LABELS, type AppThemeChoice, type AppThemeName,
} from "../src/apps/kit/index";
import { AppsWall } from "./apps-frame";
import { kitFixtures, kitScreens, SampleBoard } from "./apps-fixtures/kit";
import { SAMPLE_DATES, SAMPLE_MODELS, SAMPLE_RECORDS, SAMPLE_WORDS } from "./apps-fixtures/types";

const noop = () => {};
const piece = (colour: "light" | "dark", key: number) => <span key={key} className={`catalogue-apps-piece catalogue-apps-piece--${colour}`} aria-hidden="true" />;
const TOKENS = [
  "paper", "paper-2", "ink", "ink-2", "rule", "accent", "on-accent", "mark", "square-light", "square-dark", "last-move", "last-move-line",
  "check", "on-check", "piece-light", "piece-light-line", "piece-dark", "piece-dark-line", "captured-light-ground", "captured-dark-ground",
] as const;

function Panel({ title, theme, scale, width = 320, children }: { readonly title: string; readonly theme: AppThemeName; readonly scale: number; readonly width?: number; readonly children: ReactNode }) {
  return (
    <div className="catalogue-apps-panel">
      <h4>{title}</h4>
      <div className="catalogue-apps-panel__body" style={{ width, ["--app-text-scale" as string]: String(scale) }}>
        <AppTheme theme={theme}><AppShell bodyElement="div">{children}</AppShell></AppTheme>
      </div>
    </div>
  );
}

function State({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return <div className="catalogue-apps-state"><span className="catalogue-apps-state__label">{label}</span>{children}</div>;
}

export function AppsKit() {
  const [theme, setTheme] = useState<AppThemeName>("classic-light");
  const [scale, setScale] = useState(1);
  const [picked, setPicked] = useState<AppThemeChoice>("system");
  const [code, setCode] = useState("");
  const [step, setStep] = useState(12);
  const [confirming, setConfirming] = useState(false);
  const [query, setQuery] = useState("atl");
  const [view, setView] = useState<"board" | "moves">("board");
  const [view3, setView3] = useState<"list" | "tape" | "record">("list");
  const matches = Object.values(SAMPLE_MODELS).filter((model) => model.name?.toLowerCase().includes(query.trim().toLowerCase()));
  const words = Array.from({ length: 43 }, (_, index) => index % 3 === 1);
  const p = { theme, scale };
  return (
    <section className="catalogue-section" id="apps-kit">
      <SectionHead eyebrow="Apps · Kit" title="Single-game app kit" sub="Shared parts of the Chess, Rock Paper Scissors, Hold'em and Go apps. Presentational only. Contract: docs/apps.md." />
      <div className="catalogue-apps-controls">
        <label>Theme<select className="input" value={theme} onChange={(event) => setTheme(event.target.value as AppThemeName)}>{APP_THEMES.map((name) => <option key={name} value={name}>{APP_THEME_LABELS[name]}</option>)}</select></label>
        <label>Text<select className="input" value={scale} onChange={(event) => setScale(Number(event.target.value))}><option value={1}>100%</option><option value={1.5}>150%</option><option value={2}>200%</option></select></label>
      </div>

      <h3 className="catalogue-apps-h3">Tokens per theme</h3>
      <div className="catalogue-apps-tokens" role="table" aria-label="App tokens per theme">
        <div role="row" className="catalogue-apps-tokens__row"><span role="columnheader">Token</span>{APP_THEMES.map((name) => <span role="columnheader" key={name}>{APP_THEME_LABELS[name]}</span>)}</div>
        {TOKENS.map((token) => (
          <div role="row" key={token} className="catalogue-apps-tokens__row">
            <code role="rowheader">--app-{token}</code>
            {APP_THEMES.map((name) => <span role="cell" key={name} className={`app-theme-${name} catalogue-apps-tokens__cell`}><i style={{ background: `var(--app-${token})` }} /></span>)}
          </div>
        ))}
      </div>

      <h3 className="catalogue-apps-h3">Captured pieces on every theme's paper</h3>
      <div className="catalogue-apps-grid">
        {APP_THEMES.map((name) => (
          <Panel key={name} title={APP_THEME_LABELS[name]} theme={name} scale={scale} width={260}>
            <NameBar name="You" fact="White" detail={<CapturedTray colour="dark" items={[piece("dark", 1), piece("dark", 2), piece("dark", 3)]} label="Captured: three dark pieces" figure="+3" />} />
            <NameBar name="Atlas 2" fact="Black" detail={<CapturedTray colour="light" items={[piece("light", 1), piece("light", 2)]} label="Captured: two light pieces" />} />
            <SampleBoard />
          </Panel>
        ))}
      </div>

      <h3 className="catalogue-apps-h3">Components</h3>
      <div className="catalogue-apps-grid">
        <Panel title="Shell: top bar, tab bar" {...p}>
          <State label="root"><TopBar title="Games" /></State>
          <State label="with back, subtitle and actions"><TopBar title="You against Lyra Long Context Preview Edition 2026 Experimental" subtitle="15 Nov 2026" back={{ label: "Back to your games", onBack: noop }} actions={<><IconButton icon="share" label="Share" onPress={noop} /><IconButton icon="list" label="Show the whole score" pressed onPress={noop} /></>} /></State>
          <State label="tab bar"><TabBar label="Main" current="games" items={[{ id: "play", label: "Play" }, { id: "games", label: "Games" }, { id: "settings", label: "Settings" }]} /></State>
        </Panel>
        <Panel title="Buttons" {...p}>
          <div className="catalogue-apps-stack">
            <AppButton onPress={noop}>Play Chess</AppButton>
            <AppButton variant="secondary" onPress={noop}>Read the replay</AppButton>
            <AppButton busy onPress={noop}>Play Rock Paper Scissors</AppButton>
            <AppButton disabled onPress={noop}>Play Hold'em</AppButton>
            <AppButton variant="link" onPress={noop}>{WAKING_COPY.readLastGame}</AppButton>
            <ActionRow><AppButton variant="secondary" size="sm" grow onPress={noop}>Keep waiting</AppButton><AppButton size="sm" grow onPress={noop}>Claim the win</AppButton></ActionRow>
          </div>
        </Panel>
        <Panel title="Compact buttons (dense menus)" {...p}>
          <State label="action grid"><div className="catalogue-apps-stack"><div className="catalogue-apps-dense"><AppButton size="compact" variant="secondary" onPress={noop}>Fold</AppButton><AppButton size="compact" variant="secondary" onPress={noop}>Call</AppButton><AppButton size="compact" variant="secondary" onPress={noop}>Check</AppButton><AppButton size="compact" onPress={noop}>Raise by 4</AppButton></div></div></State>
          <State label="number row, one disabled"><ActionRow><AppButton size="compact" variant="secondary" onPress={noop}>3</AppButton><AppButton size="compact" variant="secondary" onPress={noop}>5</AppButton><AppButton size="compact" onPress={noop}>9</AppButton><AppButton size="compact" variant="secondary" disabled onPress={noop}>15</AppButton></ActionRow></State>
        </Panel>
        <Panel title="Search field and view switch" {...p}>
          <State label="search: type to filter, clear control while there is text"><div className="catalogue-apps-stack"><SearchField label="Find a model" value={query} onChange={setQuery} emptyLine={query.trim() && !matches.length ? "No models match." : null} /></div>
            {query.trim() && matches.length ? <RuledList>{matches.map((model) => <OpponentRow key={model.id} model={model} onPress={noop} />)}</RuledList> : null}
          </State>
          <State label="search: empty, label spoken only"><div className="catalogue-apps-stack"><SearchField label="Find a model" hideLabel value="" onChange={noop} /></div></State>
          <State label="search: nothing matches"><div className="catalogue-apps-stack"><SearchField label="Find a model" value="zzz" onChange={noop} emptyLine="No models match." /></div></State>
          <State label="view switch, two (arrow keys move)"><div className="catalogue-apps-stack"><ViewSwitch label="View" value={view} onChange={setView} options={[{ value: "board", label: "Board" }, { value: "moves", label: "Moves" }]} /></div></State>
          <State label="view switch, three"><div className="catalogue-apps-stack"><ViewSwitch label="View" value={view3} onChange={setView3} options={[{ value: "list", label: "List" }, { value: "tape", label: "Tape" }, { value: "record", label: "Record" }]} /></div></State>
        </Panel>
        <Panel title="Ruled rows, section header, one-line states" {...p}>
          <SectionHeader>Section</SectionHeader>
          <RuledList>
            <RuledRow>Static row</RuledRow>
            <RuledRow onPress={noop} trailing="Value">Pressable row with a value</RuledRow>
            <RuledRow onPress={noop} current>Current row</RuledRow>
            <RuledRow onPress={noop} unavailable trailing="Retired"><span className="app-row__title">Unavailable row</span></RuledRow>
            <RuledRow onPress={noop} tone="danger">Resign</RuledRow>
            <RuledRow onPress={noop} disabled trailing="Offline">Disabled row</RuledRow>
            <RuledRow trailing="A long value that wraps under">A long label that keeps going so it must wrap onto a second line at 320</RuledRow>
          </RuledList>
          <EmptyLine>No games yet.</EmptyLine>
          <ErrorLine action={<AppButton variant="link" onPress={noop}>Try again</AppButton>}>The list did not load.</ErrorLine>
        </Panel>
        <Panel title="Game summary rows" {...p}>
          <RuledList>
            <GameSummaryRow opponent={SAMPLE_MODELS.atlas} outcome="your-move" detail="Move 12" side="White" date={SAMPLE_DATES.today} onPress={noop} />
            <GameSummaryRow opponent={SAMPLE_MODELS.atlas} outcome="their-move" detail="Round 9 of 12" date={SAMPLE_DATES.today} onPress={noop} />
            <GameSummaryRow opponent={SAMPLE_MODELS.lyra} outcome="won" detail="Checkmate, move 43" side="Black" date={SAMPLE_DATES.recent} onPress={noop} />
            <GameSummaryRow opponent={SAMPLE_MODELS.orion} outcome="lost" detail="Hand 6 of 6" date={SAMPLE_DATES.older} onPress={noop} />
            <GameSummaryRow opponent={SAMPLE_MODELS.vega} outcome="drawn" detail="Two passes, move 180" date={SAMPLE_DATES.older} onPress={noop} />
            <GameSummaryRow opponent={SAMPLE_MODELS.nova} outcome="no-result" date={SAMPLE_DATES.older} offline onPress={noop} />
          </RuledList>
        </Panel>
        <Panel title="Model identity" {...p}>
          <State label="identity, stacked and inline"><div className="catalogue-apps-stack"><ModelIdentity model={SAMPLE_MODELS.atlas} /><ModelIdentity model={SAMPLE_MODELS.orion} layout="inline" /></div></State>
          <State label="opponent rows: ready, never played, no maker, unavailable, retired, no name">
            <RuledList>
              <OpponentRow model={SAMPLE_MODELS.atlas} record={SAMPLE_RECORDS.some} selected onPress={noop} />
              <OpponentRow model={SAMPLE_MODELS.lyra} onPress={noop} />
              <OpponentRow model={SAMPLE_MODELS.orion} record={SAMPLE_RECORDS.none} onPress={noop} />
              <OpponentRow model={SAMPLE_MODELS.nova} record={SAMPLE_RECORDS.some} onPress={noop} />
              <OpponentRow model={SAMPLE_MODELS.vega} record={SAMPLE_RECORDS.some} onPress={noop} />
              <OpponentRow model={SAMPLE_MODELS.unnamed} onPress={noop} />
            </RuledList>
          </State>
          <State label="model header, record"><ModelHeader model={SAMPLE_MODELS.atlas} record={SAMPLE_RECORDS.many} action={<AppButton onPress={noop}>Play Go</AppButton>} headingLevel={2} /></State>
          <State label="results not counted: no record line"><RuledList><OpponentRow model={SAMPLE_MODELS.atlas} showRecord={false} onPress={noop} /><OpponentRow model={SAMPLE_MODELS.orion} showRecord={false} onPress={noop} /></RuledList></State>
          <State label="model header, results not counted"><ModelHeader model={SAMPLE_MODELS.lyra} showRecord={false} action={<AppButton onPress={noop}>Play Hold'em</AppButton>} headingLevel={2} /></State>
          <State label="model header, never played, retired"><ModelHeader model={SAMPLE_MODELS.vega} record={null} action={<AppButton onPress={noop}>Play Go</AppButton>} headingLevel={2} /></State>
        </Panel>
        <Panel title="Name bars and play area" {...p}>
          <State label="normal">
            <PlayArea board={<SampleBoard />} far={{ name: "Atlas 2", toMove: true, fact: "Black" }} near={{ name: "You", fact: "White" }} />
          </State>
          <State label="flipped: the bars move with the board">
            <PlayArea flipped board={<SampleBoard />} far={{ name: "Atlas 2", fact: "Black" }} near={{ name: "You", toMove: true, fact: "White" }} />
          </State>
          <State label="folded, long name"><NameBar name="Lyra Long Context Preview Edition 2026 Experimental" out fact="12 chips" /></State>
          <State label="end slot: a score"><NameBar name="Atlas 2" fact="Paper" toMove end="4 to 3" /></State>
          <State label="end slot, long name, small tray that wraps"><NameBar name="Lyra Long Context Preview Edition 2026 Experimental" fact="Black" end="+12" detail={<CapturedTray size="sm" colour="light" items={Array.from({ length: 15 }, (_, index) => piece("light", index))} label="Captured: fifteen light pieces" />} /></State>
          <State label="tray that wraps, default size"><NameBar name="You" fact="White" detail={<CapturedTray colour="dark" items={Array.from({ length: 15 }, (_, index) => piece("dark", index))} label="Captured: fifteen dark pieces" figure="+39" />} /></State>
        </Panel>
        <Panel title="Status, waiting, claim" {...p}>
          <StatusLine primary="Your move." secondary="Atlas 2 moved. Move 6." />
          <StatusLine primary="Check." secondary="Atlas 2 moved. Move 6." tone="alert" />
          <StatusLine primary="Lyra Long Context Preview Edition 2026 Experimental is thinking." secondary={<WaitIndicator seconds={14} />} />
          <State label="keep or leave"><WaitChoice stage="keep-or-leave" onKeepWaiting={noop} onLeave={noop} /></State>
          <State label="keep or claim"><WaitChoice stage="keep-or-claim" onKeepWaiting={noop} onLeave={noop} onClaim={noop} /></State>
          <State label="no claim in this game"><WaitChoice stage="keep-or-claim" claimAvailable={false} onKeepWaiting={noop} onLeave={noop} onClaim={noop} /></State>
        </Panel>
        <Panel title="Waking and offline" {...p}>
          <OfflineRibbon action={<AppButton variant="link" onPress={noop}>Try again</AppButton>}>No connection.</OfflineRibbon>
          <WakingState phase="waking" title={WAKING_COPY.waking} seconds={23} />
          <WakingState phase="failed" title={WAKING_COPY.failed} serverLine="session_start_failed: no answer within 60s" actions={<><AppButton onPress={noop}>{WAKING_COPY.retry}</AppButton><AppButton variant="secondary" onPress={noop}>{WAKING_COPY.readLastGame}</AppButton></>} />
        </Panel>
        <Panel title="Result and copy" {...p}>
          <ResultBlock outcome="won" sentence="You won. Somewhere, a datacenter is embarrassed." ending="Checkmate, move 43." primary={{ label: "Play Chess", onPress: noop }} secondary={{ label: "Read the replay", onPress: noop }} headingLevel={2} />
          <CopyActions copies={[{ format: "PGN", label: "Copy the game as PGN", onCopy: noop }, { format: "SGF", label: "Copy the game as SGF", onCopy: noop }]} />
          <div className="catalogue-apps-toast-host"><Toast>{copiedLine("PGN")}</Toast></div>
        </Panel>
        <Panel title="Share image: detail slot" {...p}>
          <div className="catalogue-apps-stack">
            <ShareImageFrame gameName="eSlams Hold'em" outcome="won" sentence="brisk-bishop-204 won the hand." players="Hand 6" date={SAMPLE_DATES.recent} board={<SampleBoard />} detail={<><span>brisk-bishop-204 20</span><span>Atlas 2 14</span><span>Lyra 17</span><span>Orion 9</span></>} />
          </div>
        </Panel>
        <Panel title="Replay" {...p}>
          <ReplayStepHeader label="Move 21" who="Atlas 2" position="21 of 43" />
          <ReasoningPanel kind="words" speaker="Atlas 2" words={SAMPLE_WORDS.long} />
          <ReasoningPanel kind="none" action={<AppButton variant="link" onPress={noop}>Go to the next move with words</AppButton>} />
          <ReasoningPanel kind="none" unit="round" />
          <ReasoningPanel kind="person" />
          <PositionStrip count={43} index={step} words={words} onSeek={setStep} valueText={(at) => `Move ${at}`} />
          <ReplayControls onFirst={() => setStep(0)} onPrevious={() => setStep(Math.max(0, step - 1))} onNext={() => setStep(Math.min(43, step + 1))} onLast={() => setStep(43)} onTogglePlay={noop} atStart={step === 0} atEnd={step === 43} />
        </Panel>
        <Panel title="Notation: chess pairs, Go points, rounds, streets" {...p}>
          <State label="empty"><NotationList label="Moves" emptyLine="No moves yet." columns="3.5em 1fr 1fr" items={[]} getKey={String} renderRow={() => null} /></State>
          <State label="240 half-moves, scrolls">
            <NotationList label="Moves" emptyLine="No moves yet." columns="3.5em 1fr 1fr" maxRows={6} items={Array.from({ length: 120 }, (_, row) => row)} getKey={String}
              renderRow={(row) => <><NotationCell kind="number">{row + 1}</NotationCell><NotationCell current={row === 119} hasWords={row % 4 === 0} onSelect={noop} label={`Move ${row + 1}, You`}>Kg2</NotationCell><NotationCell pending={row === 119} onSelect={noop} label={`Move ${row + 1}, Atlas 2`}>{row === 119 ? "" : "Qxe7+"}</NotationCell></>} />
          </State>
          <State label="Go: number and point">
            <NotationList label="Moves" emptyLine="No moves yet." columns="3.5em 1fr" items={["D4", "Pass", "F3"]} getKey={(item, index) => `${item}${index}`}
              renderRow={(point, index) => <><NotationCell kind="number">{index + 1}</NotationCell><NotationCell current={index === 2} hasWords={index === 0}>{point}</NotationCell></>} />
          </State>
          <State label="Rock Paper Scissors: rounds">
            <NotationList label="Rounds" emptyLine="No rounds yet." columns="3em 1fr 1fr 4em" items={[["Rock", "Paper", "0 to 1"], ["Scissors", "Paper", "1 to 1"]]} getKey={(_, index) => String(index)}
              renderRow={(round, index) => <><NotationCell kind="number">{index + 1}</NotationCell><NotationCell>{round[0]}</NotationCell><NotationCell hasWords>{round[1]}</NotationCell><NotationCell>{round[2]}</NotationCell></>} />
          </State>
          <State label="spanning cell, className, spoken labels without selection">
            <NotationList label="Streets" emptyLine="No hands yet." columns="3.5em 1fr 1fr" items={["Pre-flop", "Flop"]} getKey={String}
              renderRow={(street, index) => index === 0
                ? <><NotationCell kind="number">1</NotationCell><NotationCell span={2} className="catalogue-apps-street" label="Pre-flop, Atlas 2 raises by 4">{street}: raise by 4</NotationCell></>
                : <><NotationCell kind="number">2</NotationCell><NotationCell label="Flop, you check" current>Check</NotationCell><NotationCell label="Flop, Atlas 2 bets 2" hasWords>Bet 2</NotationCell></>} />
          </State>
          <State label="Hold'em: streets">
            <NotationList label="Streets" emptyLine="No hands yet." columns="5em 1fr" items={[["Pre-flop", "Atlas 2 raises by 4"], ["Flop", "You check. Atlas 2 bets 2."]]} getKey={(item) => item[0]}
              renderRow={(street) => <><NotationCell kind="number">{street[0]}</NotationCell><NotationCell hasWords>{street[1]}</NotationCell></>} />
          </State>
        </Panel>
        <Panel title="Sign-in parts" {...p}>
          <div className="catalogue-apps-stack">
            <ProviderButton provider="google" label="Continue with Google" onPress={noop} />
            <ProviderButton provider="github" label="Continue with GitHub" onPress={noop} busy />
            <CodeEntry label="Code from your email" value={code} onChange={setCode} />
            <CodeEntry label="Code from your authenticator app" value="123456" onChange={noop} error="That code did not work." />
            <VisibilityChoice value={null} onChange={noop} error="Choose who can see your games." />
            <DisplayNameStep label="Your name" value="brisk-bishop-204" onChange={noop} onShuffle={noop} onSubmit={noop} showSubmit={false} />
          </div>
        </Panel>
        <Panel title="Settings parts" {...p}>
          <ThemePicker value={picked} onChange={setPicked} />
        </Panel>
        <Panel title="Confirm dialog" {...p}>
          <div className="catalogue-apps-stack">
            <AppButton variant="secondary" onPress={() => setConfirming(true)}>Open as a modal</AppButton>
            <div className="catalogue-apps-dialog-host">
              <ConfirmDialog inline open {...replaceGameConfirm("Atlas 2", stepText("move", 7))} destructive onConfirm={noop} onCancel={noop} />
            </div>
            <ConfirmDialog open={confirming} {...RESIGN_CONFIRM} destructive onConfirm={() => setConfirming(false)} onCancel={() => setConfirming(false)} />
          </div>
        </Panel>
      </div>

      <h3 className="catalogue-apps-h3">Kit sample screens</h3>
      <AppsWall id="apps-kit" title="Kit sample screens" screens={kitScreens} fixtures={kitFixtures} />
    </section>
  );
}
