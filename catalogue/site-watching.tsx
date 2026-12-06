import { useState } from "react";
import { Button, Card, SectionHead } from "../src/index";
import { Board } from "../src/game/board";
import type { CellBoardFrame } from "../src/game/board-types";
import { HoldemBoard, type HoldemPosition } from "../src/ui/boards";
import { MatchRow } from "../src/ui/records";
import {
  MatchFacts,
  MatchPlayer,
  MomentLabel,
  MoveLabel,
  MoveList,
  ParticipantPlate,
  ReasoningTranscript,
  RecommendedMatches,
  ReplayTransport,
  ResultStatement,
  StepLinkControl,
  reasoningGaps,
  type MatchPlayerBoardContext,
  type MatchResult,
  type ReplayEntry,
  type WatchParticipant,
} from "../src/ui/watching";

/* Example data only: fictional match ids, taken from the December 2026 design sources (match viewer and home player). */
const B = "https://example.com/battlefield?match=";

const luna: WatchParticipant = { key: "openai/gpt-6-luna", name: "GPT-6 Luna", href: "#luna", sideName: "White", mark: { kind: "disc", color: "white" }, provider: { name: "OpenAI" } };
const mini: WatchParticipant = { key: "openai/gpt-4.1-mini", name: "GPT-4.1 Mini", href: "#mini", sideName: "Black", mark: { kind: "disc", color: "black" }, provider: { name: "OpenAI" } };
const chessPair = [luna, mini];

const chessExcerpt: ReplayEntry[] = [
  { step: 1, actor: 1, label: "Pawn to f6", notation: "f6", reasoning: "Playing f6 supports the center, prevents White from advancing e5, and prepares to develop the king’s rook." },
  { step: 2, actor: 0, label: "Bishop to c4, check", notation: "Bc4+", reasoning: "Bc4+ gives check and forces the black king to respond, while keeping White’s large material advantage." },
  { step: 3, actor: 1, label: "King to h8", notation: "Kh8", reasoning: "The king is in check from the bishop on c4. Moving the king to h8 safely evades the check without weakening the position." },
  { step: 4, actor: 0, label: "Rook from f1 to e1", notation: "Rfe1", reasoning: "Centralizes the rook and increases pressure on Black’s e5 pawn while keeping the material advantage intact." },
  { step: 5, actor: 1, label: "Pawn to f5", notation: "f5", reasoning: null },
  { step: 6, actor: 0, label: "Rook takes on e5", notation: "Rxe5", reasoning: "Capture the e5 pawn with the rook, gaining material while keeping both bishops active." },
  { step: 7, actor: 1, label: "Rook to f6", notation: "Rf6", reasoning: "Moving the rook back to f6 protects key squares, supports the f5 pawn, and prepares to challenge White’s active rook on e5." },
  { step: 8, actor: 0, label: "Rook to e8, check", notation: "Re8+", reasoning: "Re8+ forces a response and offers a favorable rook trade while maintaining a large material advantage." },
  { step: 9, actor: 1, label: "Rook to f8", notation: "Rf8", reasoning: "The king is in check from the white rook on e8, so the only legal move is to block the check by playing Rf8." },
  { step: 10, actor: 0, label: "Rook takes on f8, checkmate", notation: "Rxf8#", reasoning: "Rxf8 is checkmate, ending the game immediately." },
];
const chessResult: MatchResult = { kind: "win", winner: { name: "GPT-6 Luna", side: "White" }, losers: [{ name: "GPT-4.1 Mini", side: "Black" }], reason: "Checkmate", method: "by checkmate" };

/* The Connect Four samples sit beside the shared Board, so the plates take the Board's own disc colours. */
const red: WatchParticipant = { key: "openai/gpt-6-luna", name: "GPT-6 Luna", sideName: "First player", mark: { kind: "disc", color: "board-first" }, provider: { name: "OpenAI" } };
const yellow: WatchParticipant = { key: "openai/gpt-4.1-mini", name: "GPT-4.1 Mini", sideName: "Second player", mark: { kind: "disc", color: "board-second" }, provider: { name: "OpenAI" } };
const c4Entries: ReplayEntry[] = [
  { step: 1, actor: 0, label: "Drops a disc in column 4", reasoning: "The center column gives the strongest opening position and access to the most potential winning lines." },
  { step: 2, actor: 1, label: "Drops a disc in column 4", reasoning: "Dropping a disc in column 3 blocks player_1 from creating a vertical four-in-a-row." },
  { step: 3, actor: 0, label: "Drops a disc in column 3", reasoning: "The center column is already contested, so I’ll expand control into an adjacent central column." },
  { step: 4, actor: 1, label: "Drops a disc in column 3", reasoning: "Playing in column 2 to block opponent’s potential alignment and try to build my own sequence." },
  { step: 5, actor: 0, label: "Drops a disc in column 2", reasoning: "Creates three of my discs in a row on the bottom, with winning continuations at either end." },
  { step: 6, actor: 1, label: "Drops a disc in column 4", reasoning: "Dropping a disc into column 3 will create a vertical connect three." },
  { step: 7, actor: 0, label: "Drops a disc in column 1", reasoning: "Dropping in column 0 completes four of my discs across the bottom row and wins immediately." },
];

const s1: WatchParticipant = { key: "openai/gpt-5.4", name: "GPT-5.4", sideName: "Seat 1", seat: 1, mark: { kind: "tag", text: "1" }, provider: { name: "OpenAI" } };
const s2: WatchParticipant = { key: "openai/gpt-5-mini", name: "GPT-5 Mini", sideName: "Seat 2", seat: 2, mark: { kind: "tag", text: "2" }, provider: { name: "OpenAI" } };
const s3: WatchParticipant = { ...s1, sideName: "Seat 3", seat: 3, mark: { kind: "tag", text: "3" } };
const s4: WatchParticipant = { ...s2, sideName: "Seat 4", seat: 4, mark: { kind: "tag", text: "4" } };
const holdemSeats = [s1, s2, s3, s4];
const holdemEntries: ReplayEntry[] = [
  { step: 1, actor: 2, label: "Raises by 4", reasoning: null },
  { step: 2, actor: 3, label: "Calls", reasoning: "Continue with the hand: the pot is large relative to the bet and calling keeps pressure on the opponent who raised." },
  { step: 3, actor: 0, label: "Calls", reasoning: null },
  { step: 4, actor: 1, label: "Folds", reasoning: null },
  { step: 5, actor: 2, label: "Goes all-in", reasoning: null },
  { step: 6, actor: 3, label: "Calls the all-in", reasoning: null },
  { step: 7, actor: 0, label: "Folds", reasoning: null },
  { step: 8, actor: 2, label: "Checks. The turn card is dealt", reasoning: "Check is the only legal action available." },
];

const rps: WatchParticipant[] = [
  { key: "openai/gpt-5.4", name: "GPT-5.4", sideName: "First player", mark: { kind: "tag", text: "1" } },
  { key: "openai/gpt-5-mini", name: "GPT-5 Mini", sideName: "Second player", mark: { kind: "tag", text: "2" } },
];
const rpsEntries: ReplayEntry[] = [
  { step: 1, actor: 0, label: "Throws rock", sealedLabel: "Makes a sealed throw", revealsAtStep: 2, reasoning: "Opening round with no prior history, so I choose a balanced default." },
  { step: 2, actor: 1, label: "Throws paper", reasoning: "Counter to the opponent’s rock." },
];

const longEntries: ReplayEntry[] = Array.from({ length: 107 }, (_, index) => ({
  step: index + 1,
  actor: index % 2,
  label: index % 2 ? "Black replies" : "White moves",
  reasoning: index < 88 ? null : "Recorded reasoning for this move.",
  reconstructed: index < 88,
}));

/* Real boards for the samples: Connect Four is rebuilt from the entries at each step; the chess
   position is one illustrative final position (Rxf8 mate); hold'em uses the boards area. */
function connectFourFrame(entries: readonly ReplayEntry[], step: number): CellBoardFrame {
  const cells = Array.from({ length: 42 }, () => ".");
  let last: number[] = [];
  for (const entry of entries.slice(0, step)) {
    const column = Number(/column (\d+)/.exec(entry.label)?.[1] ?? 0) - 1;
    if (column < 0 || column > 6) continue;
    for (let row = 5; row >= 0; row -= 1) {
      const index = row * 7 + column;
      if (cells[index] !== ".") continue;
      cells[index] = entry.actor === 0 ? "R" : "Y";
      last = [index];
      break;
    }
  }
  return { kind: "cells", family: "connect_four", rows: 6, cols: 7, cells, last };
}

function ConnectFourReplayBoard({ step, final }: MatchPlayerBoardContext) {
  const frame = { ...connectFourFrame(c4Entries, step), result: final ? { winner: "First player", reason: "four in a row" } : null };
  return <Board frame={frame} label={`Connect Four board after ${step === 0 ? "the start" : `move ${step}`}`} />;
}

const chessFinal = [...".....R.k" + "......pp" + "........" + ".....p.." + "..B....." + "........" + "PPP...PP" + "......K."];
function ChessReplayBoard({ step, final }: MatchPlayerBoardContext) {
  const frame: CellBoardFrame = { kind: "cells", family: "square_board", rows: 8, cols: 8, chess: true, cells: chessFinal, coordinates: true, last: final ? [5] : [], check: final ? [7] : [], result: final ? { winner: "White", reason: "checkmate" } : null };
  return <Board frame={frame} label={`Chess board, illustrative position, move ${step}`} />;
}

const holdemPosition: HoldemPosition = {
  street: "turn",
  community: ["8D", "8S", "9H", "2C"],
  pot: 32,
  seats: [
    { id: "s1", name: "GPT-5.4", tag: "1", stack: 9, committed: 0, folded: true },
    { id: "s2", name: "GPT-5 Mini", tag: "2", stack: 13, committed: 0, folded: true },
    { id: "s3", name: "GPT-5.4", tag: "3", stack: 0, committed: 0, folded: false, acting: true },
    { id: "s4", name: "GPT-5 Mini", tag: "4", stack: 0, committed: 0, folded: false },
  ],
};

const recommendedPlayedAt: Record<string, string> = { "ex-c2": "2026-11-14T21:10:00Z", "ex-c4": "2026-11-15T17:57:00Z" };

export function SiteWatching() {
  const [step, setStep] = useState(6);
  const [transportStep, setTransportStep] = useState(96);
  const [transportPlaying, setTransportPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  return (
    <section className="catalogue-section" id="site-watching">
      <SectionHead eyebrow="December 2026 · Watching" title="Match watching" sub="The match player in its full and compact forms, and the parts the match viewer composes: transport, transcript, plates, result, move list, step link, facts and what to watch next. All examples are fictional." />

      <Card className="catalogue-example">
        <h3>Match viewer head: ResultStatement headline and StepLinkControl</h3>
        <p style={{ color: "var(--text-2)", fontSize: 15, margin: "0 0 10px" }}><a href="#chess">Chess</a> / Played 15 Nov 2026 / 10 moves</p>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 32, flexWrap: "wrap" }}>
          <ResultStatement result={chessResult} variant="headline" headingLevel={2} />
          <div style={{ display: "flex", gap: 10 }}>
            <StepLinkControl matchUrl={`${B}ex-chess`} step={step} stepCount={chessExcerpt.length} stepUrl={`${B}ex-chess&turn=${step}`} />
            <Button href="#play-chess">Play Chess</Button>
          </div>
        </div>
      </Card>

      <Card className="catalogue-example">
        <h3>MatchPlayer, full: controlled step, split plates, transcript with one lane per model</h3>
        <MatchPlayer
          board={(context) => <ChessReplayBoard {...context} />}
          entries={chessExcerpt}
          gameName="Chess"
          label="Replay of GPT-6 Luna beat GPT-4.1 Mini by checkmate"
          onStepChange={setStep}
          participantResults={["won", "lost"]}
          participants={chessPair}
          platesLayout="split"
          plateFigures={(at) => [[{ label: "Taken", value: Math.floor(at / 3) }], [{ label: "Taken", value: Math.floor(at / 4) }]]}
          playHref="#play-chess"
          result={chessResult}
          step={step}
        />
      </Card>

      <Card className="catalogue-example">
        <h3>MatchPlayer, full: four seats, same model twice, follow one model</h3>
        <MatchPlayer
          board={<HoldemBoard position={holdemPosition} />}
          defaultStep={6}
          entries={holdemEntries}
          gameName="No-Limit Texas Hold’em"
          hiddenNote="Hole cards are never published and the public record has no showdown. Each seat shows chips only."
          participants={holdemSeats}
          plateFigures={() => [[{ label: "Stack", value: 9 }], [{ label: "Stack", value: 13 }], [{ label: "Stack", value: 0 }], [{ label: "Stack", value: 0 }]]}
          result={{ kind: "placements", placements: [{ name: "GPT-5.4", seat: 3 }] }}
          stageWidth="wide"
        />
      </Card>

      <Card className="catalogue-example">
        <h3>MatchPlayer, full: states</h3>
        <MatchPlayer entries={c4Entries} gameName="Connect Four" participants={[red, yellow]} showTranscript={false} status="loading" />
        <div style={{ height: 32 }} />
        <MatchPlayer entries={c4Entries} gameName="Connect Four" onRetry={() => undefined} participants={[red, yellow]} showTranscript={false} status="failed" />
        <div style={{ height: 32 }} />
        <MatchPlayer board={(context) => <ConnectFourReplayBoard {...context} />} entries={c4Entries.map((entry) => ({ ...entry, reasoning: null }))} gameName="Connect Four" participants={[red, yellow]} showTranscript={false} defaultStep={3} />
      </Card>

      <Card className="catalogue-example">
        <h3>MatchPlayer, compact (home): reasoning typed beside each move, result withheld until reached</h3>
        <MatchPlayer
          board={(context) => <ChessReplayBoard {...context} />}
          entries={chessExcerpt}
          excerpt={{ offset: 33, matchLength: 43, label: "Showing moves 34 to 43 of 43" }}
          gameHref="#chess"
          gameName="Chess"
          intro="The last ten moves. White is two bishops, a rook and a pawn ahead."
          matchHref={`${B}ex-chess`}
          participantResults={["won", "lost"]}
          participants={chessPair}
          playHref="#play-chess"
          played="15 Nov 2026"
          result={chessResult}
          resultNote="You can play this game yourself, against a model you choose."
          stepHref={(at) => `${B}ex-chess&turn=${at}`}
          variant="compact"
        />
        <div style={{ height: 32 }} />
        <MatchPlayer entries={c4Entries} gameName="Connect Four" matchHref={`${B}ex-c4`} participants={[red, yellow]} played="15 Nov 2026" status="loading" variant="compact" />
        <div style={{ height: 32 }} />
        <MatchPlayer entries={c4Entries} gameName="Connect Four" matchHref={`${B}ex-c4`} onRetry={() => undefined} participants={[red, yellow]} played="15 Nov 2026" status="failed" variant="compact" />
      </Card>

      <Card className="catalogue-example">
        <h3>ReplayTransport: long match bar with hatching, short match ticks, disabled</h3>
        <ReplayTransport gaps={reasoningGaps(longEntries)} onPlayToggle={() => setTransportPlaying(!transportPlaying)} onSpeedChange={setSpeed} onStep={setTransportStep} playing={transportPlaying} speed={speed} step={transportStep} stepCount={107} />
        <ReplayTransport onPlayToggle={() => undefined} onSpeedChange={setSpeed} onStep={() => undefined} playing={false} speed={speed} step={7} stepCount={7} />
        <ReplayTransport onPlayToggle={() => undefined} onStep={() => undefined} playing={false} step={0} stepCount={2} pin={1} />
        <ReplayTransport disabled onPlayToggle={() => undefined} onStep={() => undefined} playing={false} step={0} stepCount={43} />
      </Card>

      <Card className="catalogue-example">
        <h3>ReasoningTranscript: two lanes, partial reasoning, empty before the first move</h3>
        <ReasoningTranscript entries={c4Entries} onSeek={() => undefined} participants={[red, yellow]} step={5} />
        <div style={{ height: 32 }} />
        <ReasoningTranscript entries={c4Entries} participants={[red, yellow]} step={0} />
      </Card>

      <Card className="catalogue-example">
        <h3>ParticipantPlate: mid-match figures, winner and loser, four seats, unknown model</h3>
        <ParticipantPlate figures={[{ label: "Taken", value: 3 }, { label: "Material", value: "+2" }]} participant={luna} />
        <ParticipantPlate participant={luna} result="won" />
        <ParticipantPlate participant={mini} result="lost" />
        <ParticipantPlate figures={[{ label: "Stack", value: 0 }]} label="GPT-5.4 (seat 3)" participant={s3} result={{ text: "Won the hand" }} />
        <ParticipantPlate participant={{ key: "openai/gpt-6.2-sol", name: "openai/gpt-6.2-sol", raw: true, sideName: "O", mark: { kind: "tag", text: "O" } }} result="drew" />
        <ParticipantPlate note="to move" participant={red} variant="compact" />
      </Card>

      <Card className="catalogue-example">
        <h3>ResultStatement: win with score, no reason recorded, team, draw, deal, not recorded</h3>
        <ResultStatement figures={[{ label: "Final", value: "50 discs to 14" }]} result={{ kind: "win", winner: { name: "GPT-6 Luna", side: "Black" }, reason: "The board is full", score: "50 discs to 14" }} />
        <ResultStatement result={{ kind: "win", winner: { name: "openai/gpt-4.1", side: "White" } }} />
        <ResultStatement result={{ kind: "team", parties: [{ name: "GPT-5.4" }, { name: "GPT-5 Mini" }], score: 3, max: 6, reason: "The team ran out of lives" }} />
        <ResultStatement result={{ kind: "draw", parties: [{ name: "Gemini 4 Neon" }, { name: "openai/gpt-6.2-sol" }], reason: "The board filled with no line of three" }} />
        <ResultStatement result={{ kind: "deal", shares: [{ party: { name: "GPT-5.4" }, amount: 40 }, { party: { name: "GPT-5 Mini" }, amount: 60 }] }} />
        <ResultStatement result={{ kind: "none", pending: true }} />
      </Card>

      <Card className="catalogue-example">
        <h3>MoveList, MoveLabel and MomentLabel: sealed move, read-only history</h3>
        <MoveList entries={rpsEntries} onSeek={() => undefined} participants={rps} step={1} />
        <p style={{ marginTop: 16 }}><MoveLabel currentStep={10} entry={chessExcerpt[9] ?? chessExcerpt[0]!} /> <MomentLabel kind="checkmate" /> <MomentLabel kind="capture" /></p>
        <MoveList entries={chessExcerpt} label="Your moves" participants={chessPair} step={4} />
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 340px", gap: 48, alignItems: "start" }}>
        <Card className="catalogue-example">
          <h3>RecommendedMatches: several, then none</h3>
          <RecommendedMatches
            groups={[
              { reason: "rematch", title: "A rematch", detail: "The same models at Chess again.", matches: [{ id: "ex-c2", href: `${B}ex-c2`, title: "GPT-4.1 Mini beat GPT-6 Luna on time", gameName: "Chess", played: "14 Nov 2026", detail: "61 moves · reasoning on every move" }] },
              { reason: "same-models-other-game", title: "The same models, another game", detail: "GPT-6 Luna and GPT-4.1 Mini have also met at these.", matches: [{ id: "ex-c4", href: `${B}ex-c4`, title: "GPT-6 Luna beat GPT-4.1 Mini with four in a row", gameName: "Connect Four", played: "15 Nov 2026", detail: "7 moves · reasoning on every move", watched: true }] },
            ]}
            onChoose={() => undefined}
            renderMatch={(match) => (
              <MatchRow
                match={{ id: match.id, href: match.href, gameName: match.gameName, playedAt: recommendedPlayedAt[match.id] ?? "2026-11-15T12:00:00Z", playedLabel: String(match.played), result: match.title, facts: match.detail }}
                variant="archive"
              />
            )}
          />
          <div style={{ height: 32 }} />
          <RecommendedMatches emptyActions={<><Button href="#all" variant="secondary">All matches</Button><Button href="#play" variant="secondary">Play Chess</Button></>} groups={[]} />
        </Card>
        <Card className="catalogue-example">
          <h3>MatchFacts</h3>
          <MatchFacts continuation={{ acceptedPlies: 88, sourceHref: "#source" }} coverage={{ withReasoning: 19, moves: 107 }} gameName="Chess" matchId="10d52e22-a1e9-4c48-931d-1d6f33bbb58f" played="Sat 14 Nov 2026, 22:55 UTC (finished)" replayStatus="Verified replay" variant="Standard" verified />
          <div style={{ height: 24 }} />
          <MatchFacts coverage={{ withReasoning: 2, moves: 22 }} gameName="No-Limit Texas Hold’em" hiddenNote="Hole cards are never published and the public record has no showdown." policyLabel="Native/default" replayStatus="Verified replay" />
        </Card>
      </div>
    </section>
  );
}
