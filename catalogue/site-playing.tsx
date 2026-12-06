import { useState } from "react";
import type { ReactNode } from "react";
import { Callout, Card, SectionHead } from "../src/index";
import {
  ActionPanel, ActiveGameConflict, AudienceControl, GamePicker, ModelPicker, PlayResultPanel, PlaySetup,
  PrivateInventory, SeatAssignment, SeriesLengthControl, SeriesScore, SidePicker, TurnStatus,
} from "../src/ui/playing";
import type { Audience, InventoryItem, PlayModel, PlayResult, Seat, TurnMoment } from "../src/ui/playing";
import { ProviderMark } from "../src/ui/identity";

// Sample roster names from the play page design sources (4 Dec 2026 roster). Catalogue only.
const gemini: PlayModel = { id: "google/gemini-flash-latest", name: "Gemini Flash (latest)", providerSlug: "google", providerName: "Google / DeepMind", markUrl: null };
const roster: PlayModel[] = [
  { id: "openai/gpt-6-luna", name: "GPT-6 Luna", providerSlug: "openai", providerName: "OpenAI", markUrl: null },
  { id: "openai/gpt-4.1-mini", name: "GPT-4.1 Mini", providerSlug: "openai", providerName: "OpenAI", markUrl: null },
  { id: "anthropic/claude-fable-5.2", name: "Claude Fable 5.2", providerSlug: "anthropic", providerName: "Anthropic", markUrl: null },
  { id: "anthropic/claude-opus-5.5", name: "Claude Opus 5.5", providerSlug: "anthropic", providerName: "Anthropic", markUrl: null },
  gemini,
  { id: "google/gemini-2.5-pro", name: "Gemini 2.5 Pro", providerSlug: "google", providerName: "Google / DeepMind", markUrl: null },
  { id: "qwen/qwen3-30b-a3b-instruct-2507", name: "Qwen3 30B A3B Instruct 2507", providerSlug: "qwen", providerName: "Alibaba / Qwen", markUrl: null },
  { id: "deepseek/deepseek-v4-flash-latest", name: "DeepSeek V4 Flash (latest)", providerSlug: "deepseek", providerName: "DeepSeek", markUrl: null },
];
const mini = roster[1] as PlayModel;
const grok: PlayModel = { id: "xai/grok-4.20", name: "Grok 4.20", providerSlug: "xai", providerName: "xAI", markUrl: null };
const flash25: PlayModel = { id: "google/gemini-2.5-flash", name: "Gemini 2.5 Flash", providerSlug: "google", providerName: "Google / DeepMind", markUrl: null };
const hiddenLine = "Hearts keeps hands hidden, so it runs only with models cleared for private play. The rest of the roster plays the open boards.";
const noop = () => {};
/** Sample wording only; the real followers sentence comes from the privacy review. */
const sampleFollowersStatement = "Only people who follow you, and you, can open this game.";
const mark = (model: PlayModel) => <ProviderMark markUrl={model.markUrl} providerName={model.providerName} size={18} />;

function Example({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return <Card className="catalogue-example"><h3>{title}</h3>{children}</Card>;
}

function State({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}><span className="mono" style={{ fontSize: 12, color: "var(--text-3)" }}>{label}</span>{children}</div>;
}

const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 32, alignItems: "start" } as const;
/* PlaySetup's sentence is set at display size; give it the width the play page gives it. */
const wideGrid = { ...grid, gridTemplateColumns: "repeat(auto-fit, minmax(560px, 1fr))" } as const;

export function SitePlaying() {
  const [side, setSide] = useState("player_1");
  const [picker, setPicker] = useState<"side" | "model" | null>(null);
  const [model, setModel] = useState<PlayModel>(gemini);
  const [audience, setAudience] = useState<Audience>("public");
  const [hands, setHands] = useState(3);
  const [selectedCard, setSelectedCard] = useState("7c");
  const youWhite = side === "player_1";
  const cards: InventoryItem[] = [
    { id: "3c", name: "3 of clubs", rank: "3", suit: "clubs", playable: true },
    { id: "7c", name: "7 of clubs", rank: "7", suit: "clubs", playable: true },
    { id: "qc", name: "Queen of clubs", rank: "Q", suit: "clubs", playable: true },
    { id: "9d", name: "9 of diamonds", rank: "9", suit: "diamonds", playable: false, reason: "clubs were led" },
    { id: "js", name: "Jack of spades", rank: "J", suit: "spades", playable: false, reason: "clubs were led" },
    { id: "ah", name: "Ace of hearts", rank: "A", suit: "hearts", playable: false, reason: "clubs were led" },
  ];
  const hand: InventoryItem[] = cards.map((card) => ({ ...card, selected: card.id === selectedCard }));
  const seats: Seat[] = [
    { seatId: "player_1", label: "Seat 1", participant: { kind: "person" }, note: "acts first when the table opens" },
    { seatId: "player_2", label: "Seat 2", participant: { kind: "model", model: grok } },
    { seatId: "player_3", label: "Seat 3", participant: { kind: "model", model: grok } },
    { seatId: "player_4", label: "Seat 4", participant: { kind: "model", model: mini } },
  ];
  const moments: [TurnMoment, string, number | undefined][] = [["person", "person", undefined], ["model-0", "model-0", 4], ["model-10s", "model-10s", 14], ["model-30s", "model-30s", 41], ["model-120s", "model-120s · claim", 120]];
  const results: PlayResult[] = ["win", "loss", "draw", "resigned", "timeout-award", "abandoned", "model-unavailable", "team", "table-win", "table-loss"];
  return (
    <section className="catalogue-section" id="site-playing">
      <SectionHead eyebrow="December 2026 · Playing" sub="The play page as one decision: a setup sentence, pickers in place, the turn, the result. Sample names are illustrative; no component shows model reasoning." title="Playing components" />
      <Example title="PlaySetup">
        <div style={wideGrid}>
          <State label="ready · signed in">
            <PlaySetup
              audience={audience}
              audienceSettingsHref="/settings/profile"
              firstMove={youWhite ? "Yours. White opens." : `${model.name} opens as White. You reply.`}
              gameName="Chess"
              headingLevel={2}
              model={model}
              onOpenModel={() => setPicker(picker === "model" ? null : "model")}
              onOpenSide={() => setPicker(picker === "side" ? null : "side")}
              onStart={noop}
              openPicker={picker}
              picker={picker === "side"
                ? <SidePicker onChange={(next) => { setSide(next); setPicker(null); }} options={[{ value: "player_1", label: "White", helper: "White moves first. That is you.", starts: true }, { value: "player_2", label: "Black", helper: "White moves first. That is the model." }]} value={side} />
                : <ModelPicker gameName="Chess" models={roster} onClose={() => setPicker(null)} onSelect={(id) => { setModel(roster.find((entry) => entry.id === id) ?? gemini); setPicker(null); }} pinned={{ label: "In the match on this page", ids: ["openai/gpt-6-luna", "openai/gpt-4.1-mini"] }} renderMark={mark} selectedId={model.id} explanation="Most of the roster plays Chess. Type a model or lab name to narrow the list." />}
              renderMark={mark}
              sideLabel={youWhite ? "White" : "Black"}
              signedIn
            />
          </State>
          <State label="signed out · hidden-information game">
            <PlaySetup audience="public" renderMark={mark} firstMove="You lead the first hand." gameName="Hearts" headingLevel={2} model={mini} onStart={noop} sideLabel="Seat 1" signedIn={false} whyThisModel="Hearts keeps hands hidden, so it runs only with models cleared for private play." extraFacts={[{ term: "Length", detail: "3 hands" }]} />
          </State>
          <State label="loading roster · checking · failed start">
            <PlaySetup audience="followers" firstMove="Yours. White opens." gameName="Chess" headingLevel={2} model={null} onStart={noop} sideLabel="White" signedIn status="loading-roster" />
            <PlaySetup audience="only_me" firstMove="Yours. White opens." gameName="Chess" headingLevel={2} model={gemini} onStart={noop} sideLabel="White" signedIn status="checking" />
            <PlaySetup audience="public" error="Your sign-in expired. Sign in again to start a game." firstMove="Yours. White opens." gameName="Chess" headingLevel={2} model={gemini} notice={<Callout tone="warning" title="Claude Fable 5.2 can't be played at Hearts.">Hearts keeps hands hidden, so it runs only with models cleared for private play. GPT-4.1 Mini is set instead.</Callout>} onStart={noop} sideLabel="White" signedIn />
          </State>
        </div>
      </Example>
      <Example title="ModelPicker">
        <div style={grid}>
          <State label="long · grouped by lab"><ModelPicker renderMark={mark} gameName="Chess" models={roster} onSelect={noop} selectedId={gemini.id} pinned={{ label: "In the match on this page", ids: ["openai/gpt-6-luna"] }} /></State>
          <State label="short · hidden-information game"><ModelPicker explanation={hiddenLine} gameName="Hearts" grouping="single" models={[flash25, mini, grok]} onSelect={noop} selectedId={mini.id} /></State>
          <State label="none · loading · error">
            <ModelPicker explanation="Liar's Dice keeps hands hidden, so it runs only with models cleared for private play." gameName="Liar's Dice" models={[]} onChooseGame={noop} onSelect={noop} />
            <ModelPicker gameName="Chess" models={[]} onSelect={noop} status="loading" />
            <ModelPicker gameName="Chess" models={[]} onRetry={noop} onSelect={noop} status="error" />
          </State>
        </div>
      </Example>
      <Example title="GamePicker, SidePicker, SeriesLengthControl">
        <div style={grid}>
          <State label="GamePicker · picker">
            <GamePicker games={[
              { slug: "chess", name: "Chess", available: true },
              { slug: "connect-four", name: "Connect Four", available: true },
              { slug: "hearts", name: "Hearts", available: false, reason: "Gemini Flash (latest) can't play this one. You will pick another model." },
              { slug: "holdem", name: "No-Limit Texas Hold'em", available: false, reason: "Gemini Flash (latest) can't play this one. You will pick three models." },
            ]} note="Your model comes with you where it can play. The list scrolls on." onSelect={noop} selected="chess" />
          </State>
          <State label="GamePicker · list">
            <GamePicker form="list" games={[{ slug: "chess", name: "Chess", available: true, href: "/games/chess" }, { slug: "hearts", name: "Hearts", available: false, reason: "Not cleared for private play." }]} />
          </State>
          <State label="SidePicker · two sides, order only, four seats, simultaneous">
            <SidePicker onChange={setSide} options={[{ value: "player_1", label: "White", helper: "White moves first. That is you.", starts: true }, { value: "player_2", label: "Black", helper: "White moves first. That is the model." }]} value={side} />
            <SidePicker label="Who leads" onChange={noop} options={[{ value: "player_1", label: "You lead" }, { value: "player_2", label: "GPT-4.1 Mini leads" }]} value="player_1" />
            <SidePicker label="Your seat" onChange={noop} options={["1", "2", "3", "4"].map((n) => ({ value: `player_${n}`, label: `Seat ${n}`, helper: `Seat ${n} acts ${n === "1" ? "first" : "in turn"} when the table opens.` }))} value="player_1" />
            <SidePicker onChange={noop} options={[]} value={null} />
          </State>
          <State label="SeriesLengthControl · interactive, max, disabled">
            <SeriesLengthControl onChange={setHands} unit="hand" value={hands} />
            <SeriesLengthControl onChange={noop} unit="round" value={60} />
            <SeriesLengthControl disabled onChange={noop} unit="round" value={12} />
          </State>
        </div>
      </Example>
      <Example title="SeatAssignment">
        <div style={grid}>
          <State label="Hold'em · same model in two seats"><SeatAssignment onChange={noop} onShuffle={noop} renderMark={mark} seats={seats} /></State>
          <State label="shuffle unavailable"><SeatAssignment canShuffle={false} onChange={noop} onShuffle={noop} seats={seats} /></State>
        </div>
      </Example>
      <Example title="TurnStatus">
        <div style={grid}>
          {moments.map(([moment, label, elapsed]) => (
            <State key={label} label={label}><TurnStatus elapsedSeconds={elapsed} modelName="Gemini Flash (latest)" moment={moment} onClaim={noop} onKeepWaiting={noop} onLeave={noop} sentMove="Pawn to c3" youSide="White" /></State>
          ))}
          <State label="model-120s · no claim (table of four)"><TurnStatus claimAllowed={false} elapsedSeconds={120} modelName="Grok 4.20" moment="model-120s" onLeave={noop} onResign={noop} /></State>
          <State label="seat · partner · gone">
            <TurnStatus elapsedSeconds={6} modelName="GPT-4.1 Mini" moment="seat" seatLabel="Seat 3" />
            <TurnStatus elapsedSeconds={5} modelName="Grok 4.20" moment="partner" />
            <TurnStatus modelName="Gemini Flash (latest)" moment="gone" onBackToSetup={noop} />
          </State>
        </div>
      </Example>
      <Example title="SeriesScore, ActionPanel, PrivateInventory">
        <div style={grid}>
          <State label="SeriesScore · in progress, complete">
            <SeriesScore index={2} length={3} note="penalty points, fewer is better" scoreLabel="Score after hand 1" scores={[{ label: "You", value: 2 }, { label: "GPT-4.1 Mini", value: 4 }]} unit="hand" />
            <SeriesScore complete index={3} lastReveal="Round 3: your paper covers its rock." length={3} scoreLabel="Rounds won" scores={[{ label: "You", value: 2 }, { label: "Gemini 2.5 Flash", value: 1 }]} unit="round" />
          </State>
          <State label="ActionPanel · Hold'em, disabled">
            <ActionPanel actions={[{ id: "fold", label: "Fold" }, { id: "call", label: "Call 2", primary: true }, { id: "raise", label: "Raise to", needsAmount: true, min: 4, max: 17 }, { id: "allin", label: "All in, 17" }]} label="Your action. 2 to call." onAction={noop} />
            <ActionPanel actions={[{ id: "play", label: "Play card 3", primary: true, group: "With card 3" }, { id: "discard", label: "Discard card 3", group: "With card 3" }, { id: "red", label: "Red", group: "Or spend a clue" }, { id: "blue", label: "Blue", group: "Or spend a clue" }]} disabled disabledReason="Grok 4.20 is playing. Your turn is next." label="Your action" onAction={noop} />
          </State>
          <State label="PrivateInventory · hand, Hanabi, private value, empty">
            <PrivateInventory footnote="Dimmed cards cannot be played on this trick. Arrow keys move along the hand; Enter plays the card." items={hand} label="Your hand. Clubs were led, so only your clubs can be played." onSelect={setSelectedCard} privacyNote="Only you see these cards" selectable />
            <PrivateInventory items={[{ id: "c1", name: "Card 1: you know it is blue and a 2", faceDown: true, hint: "Blue · 2" }, { id: "c2", name: "Card 2: you know it is blue", faceDown: true, hint: "Blue" }, { id: "c3", name: "Card 3: no hints yet", faceDown: true, hint: "No hints" }]} onSelect={noop} privacyNote="You never see your own cards" selectable title="Your hand, face down to you" />
            <PrivateInventory items={[]} title="Your private value" value={<span><b>Anything under 30 is a loss for you.</b> Grok 4.20 has a private value too, and it is never shown.</span>} emptyText="Only the value above is yours." />
          </State>
        </div>
      </Example>
      <Example title="PlayResultPanel">
        <div style={grid}>
          {results.map((result, index) => (
            <State key={result} label={result}>
              <PlayResultPanel
                audience={(["public", "followers", "only_me"] as const)[index % 3] ?? "public"}
                focusOnMount={false}
                gameName={result === "team" ? "Hanabi" : result.startsWith("table") ? "No-Limit Texas Hold'em" : "Chess"}
                how={result === "win" ? "Checkmate on move 4, queen takes on f7." : result === "team" ? "The last life was lost on turn 12." : undefined}
                modelName={result === "team" ? "Grok 4.20" : "Gemini Flash (latest)"}
                onAgain={noop}
                onChangeGame={noop}
                onChangeModel={noop}
                onShare={noop}
                onSwitchSide={result === "win" ? noop : undefined}
                replayHref="/arena/replays/example"
                save={result === "loss" ? "pending" : result === "model-unavailable" ? "failed" : "saved"}
                score="3 of 6"
                result={result}
              />
            </State>
          ))}
        </div>
      </Example>
      <Example title="AudienceControl (proposed) and ActiveGameConflict">
        <div style={grid}>
          <State label="AudienceControl · proposed, saving, failed">
            <AudienceControl followersStatement={sampleFollowersStatement} onChange={setAudience} proposed value={audience} />
            <AudienceControl followersStatement={sampleFollowersStatement} onChange={noop} pendingValue="followers" proposed status="saving" value="public" />
            <AudienceControl followersStatement={sampleFollowersStatement} onChange={noop} proposed status="failed" value="public" />
          </State>
          <State label="ActiveGameConflict · same setup, other setup">
            <ActiveGameConflict current={{ gameName: "Chess", modelName: "Gemini Flash (latest)", progress: "move 4" }} form="same-setup" onEndAndStart={noop} onResume={noop} />
            <ActiveGameConflict current={{ gameName: "Hearts", modelName: "GPT-4.1 Mini", progress: "hand 2 of 3" }} form="other-setup" onEndAndStart={noop} onResume={noop} selected={{ gameName: "Chess", sideLabel: "White", modelName: "Gemini Flash (latest)" }} />
          </State>
          <State label="ActiveGameConflict · start pending, needs review">
            <ActiveGameConflict current={{ gameName: "Chess", modelName: "Gemini Flash (latest)" }} form="start-pending" onCheck={noop} />
            <ActiveGameConflict current={{ gameName: "Chess", modelName: "Gemini Flash (latest)" }} form="needs-review" onCheck={noop} onRelease={noop} />
          </State>
        </div>
      </Example>
    </section>
  );
}
