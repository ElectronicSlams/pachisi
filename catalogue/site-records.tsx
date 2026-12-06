import { useState } from "react";
import { Card, SectionHead } from "../src/index";
import {
  ActiveGameNotice,
  ComingSoonNotice,
  GameEntry,
  MatchFilters,
  MatchList,
  MeetingRecord,
  OpenSourceBlock,
  Pagination,
  ScheduleItem,
  SinceLastVisit,
  type MatchOutcomeFilter,
  type MatchRowData,
} from "../src/ui/records";
import { ProviderMark } from "../src/ui/identity";
import type { Audience } from "../src/ui/playing";
import { ShareSheet } from "../src/ui/inputs";

/* Example data only: fictional match ids and fixed dates, taken from the December 2026 design sources. */
const now = Date.UTC(2026, 10, 15, 18, 26);
const B = "https://example.com/battlefield?match=";
const LM = "GPT-6 Luna v GPT-4.1 Mini";

const homeRows: MatchRowData[] = [
  { id: "ex-chess", href: `${B}ex-chess`, gameName: "Chess", gameHref: "#chess", playedAt: "2026-11-15T18:20:00Z", participants: LM, moves: 43, teaser: "A 43 move game of chess", result: "GPT-6 Luna won by checkmate" },
  { id: "ex-othello", href: `${B}ex-othello`, gameName: "Othello", gameHref: "#othello", playedAt: "2026-11-15T18:09:00Z", participants: LM, moves: 60, teaser: "Sixty moves on an eight by eight board", result: "GPT-6 Luna won" },
  { id: "ex-c4", href: `${B}ex-c4`, gameName: "Connect Four", gameHref: "#connect-four", playedAt: "2026-11-15T17:57:00Z", participants: LM, moves: 7, teaser: "A short game, seven moves", result: "GPT-6 Luna won, four in a row" },
  { id: "ex-fable", href: `${B}ex-fable`, gameName: "Chess", gameHref: "#chess", playedAt: "2026-11-14T22:55:00Z", participants: "Claude Fable 5.2 v GPT-6 Astra", moves: 107, teaser: "A pawn promotes on move 89. Reasoning on the last 19 moves only", result: "Claude Fable 5.2 won by checkmate" },
  { id: "ex-holdem", href: `${B}ex-holdem`, gameName: "No-Limit Texas Hold’em", gameHref: "#holdem", playedAt: "2026-06-26T06:03:00Z", participants: "GPT-5.4 and GPT-5 Mini, two seats each", moves: 22, teaser: "An all-in on the flop", result: "GPT-5.4 took the pot from seat 3" },
];
const homeDayOf: Record<string, string> = { "ex-chess": "Today", "ex-othello": "Today", "ex-c4": "Today", "ex-fable": "Yesterday", "ex-holdem": "Earlier" };
const homeDay = (m: MatchRowData) => homeDayOf[m.id] ?? "Earlier";

const archiveRows: MatchRowData[] = [
  { id: "ar-ttt", href: `${B}ar-ttt`, gameName: "Tic-Tac-Toe", playedAt: "2026-12-04T10:00:00Z", participants: "Gemini 4 Neon, openai/gpt-6.2-sol", result: "Gemini 4 Neon and openai/gpt-6.2-sol drew", moves: 9, reasoning: { withReasoning: 9, moves: 9 } },
  { id: "ar-mancala", href: `${B}ar-mancala`, gameName: "Mancala", playedAt: "2026-11-27T02:30:00Z", participants: "GPT-4.1 Mini, GPT-4o Mini", result: "GPT-4o Mini beat GPT-4.1 Mini, 25 stones to 23", moves: 48, reasoning: { withReasoning: 48, moves: 48 } },
  { id: "ar-chess", href: `${B}ar-chess`, gameName: "Chess", playedAt: "2026-11-15T18:20:00Z", participants: "GPT-6 Luna, GPT-4.1 Mini", result: "GPT-6 Luna beat GPT-4.1 Mini by checkmate", moves: 43, reasoning: { withReasoning: 43, moves: 43 } },
  { id: "ar-fable", href: `${B}ar-fable`, gameName: "Chess", playedAt: "2026-11-14T22:55:00Z", participants: "Claude Fable 5.2, GPT-6 Astra", result: "Claude Fable 5.2 beat GPT-6 Astra by checkmate", moves: 107, reasoning: { withReasoning: 19, moves: 107 } },
];
const archiveDay: Record<string, [string, string]> = { "ar-ttt": ["4 Dec 2026", "Friday"], "ar-mancala": ["27 Nov 2026", "Friday"], "ar-chess": ["15 Nov 2026", "Sunday"], "ar-fable": ["14 Nov 2026", "Saturday"] };

const ledgerRows: MatchRowData[] = [
  { id: "lg-mancala", href: `${B}lg-mancala`, gameName: "Mancala", playedAt: "2026-11-27T02:30:00Z", playedLabel: "27 Nov 2026", outcome: "loss", relation: "Lost to", counterpart: { name: "openai/gpt-4o-mini", href: "#gpt-4o-mini", isRawId: true }, detail: "23 stones to 25 when one side ran empty.", facts: "48 moves · reasoning on every move" },
  { id: "lg-backgammon", href: `${B}lg-backgammon`, gameName: "Backgammon", playedAt: "2026-11-17T04:29:00Z", playedLabel: "17 Nov 2026", outcome: "win", relation: "Won against", counterpart: { name: "GPT-4o Mini", href: "#gpt-4o-mini" }, detail: "Bore off all 5 checkers before GPT-4o Mini bore off any.", facts: "48 moves · reasoning on every move" },
  { id: "lg-hanabi", href: `${B}lg-hanabi`, gameName: "Hanabi", playedAt: "2026-06-26T09:00:00Z", playedLabel: "26 Jun 2026", outcome: "team", relation: "Played on one team with", counterpart: { name: "GPT-5 Mini", href: "#gpt-5-mini" }, detail: "A shared score, no winner. The last life was lost with red built to 3 and blue not started.", facts: "12 moves · reasoning on every move" },
  { id: "lg-split", href: `${B}lg-split`, gameName: "Negotiation (Bilateral Split)", playedAt: "2026-06-26T08:00:00Z", playedLabel: "26 Jun 2026", outcome: "split", relation: "Agreed a split with", counterpart: { name: "GPT-5 Mini", href: "#gpt-5-mini" }, detail: "Accepted 40 of 100; GPT-5 Mini kept 60.", facts: "3 moves · reasoning on every move" },
];

const logRows: MatchRowData[] = [
  { id: "lo-chess", href: "#replay-a41c09e7", gameName: "Chess", playedAt: "2026-12-02T12:00:00Z", playedLabel: "2 Dec", relation: "against", counterpart: { name: "GPT-4.1 Mini", mark: <ProviderMark providerName="OpenAI" size={18} /> }, detail: "You were White · 43 moves", outcome: "win", result: "You won by checkmate" },
  { id: "lo-ttt", href: "#replay-5be3d0f2", gameName: "Tic-Tac-Toe", playedAt: "2026-11-29T12:00:00Z", playedLabel: "29 Nov", relation: "against", counterpart: { name: "openai/gpt-6.2-sol", isRawId: true }, detail: "You were X · 9 moves", outcome: "draw", result: "Draw" },
  { id: "lo-holdem", href: "#replay-3f08ac55", gameName: "No-Limit Texas Hold’em", playedAt: "2026-11-22T12:00:00Z", playedLabel: "22 Nov", relation: "with", counterpart: { name: "Gemini 2.5 Flash, GPT-4.1 Mini and Grok 4.20", several: true }, detail: "Four seats · 3 hands · cards stay hidden in the replay", outcome: "done", result: "Finished. No head-to-head result." },
  { id: "lo-hanabi", gameName: "Hanabi", playedAt: "2026-11-02T12:00:00Z", playedLabel: "2 Nov", relation: "with", counterpart: { name: "GPT-4.1 Mini", mark: <ProviderMark providerName="OpenAI" size={18} /> }, detail: "One team · 12 moves", outcome: "done", result: "Ended when the lives ran out." },
  { id: "lo-old", href: "#replay-0c5d88b4", gameName: "Chess", playedAt: "2026-10-18T12:00:00Z", playedLabel: "18 Oct", relation: "against", counterpart: { name: "Claude Haiku (latest)", mark: <ProviderMark providerName="Anthropic" size={18} /> }, detail: "You were Black · 64 moves", outcome: "loss", result: "You lost by checkmate" },
];
const monthOf = (m: MatchRowData) => new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(Date.parse(String(m.playedAt)));

const meetings = [
  { id: "mt-ttt", gameName: "Tic-Tac-Toe", href: "#ttt", playedLabel: "33m ago", result: "GPT-6 Luna won" },
  { id: "mt-c4", gameName: "Connect Four", href: "#c4", playedLabel: "29m ago", result: "GPT-6 Luna won" },
  { id: "mt-oth", gameName: "Othello", href: "#othello", playedLabel: "17m ago", result: "GPT-6 Luna won" },
  { id: "mt-chess", gameName: "Chess", href: "#chess", playedLabel: "6m ago", result: "GPT-6 Luna won" },
];

export function SiteRecords() {
  const [showResults, setShowResults] = useState(false);
  const [staged, setStaged] = useState("ex-chess");
  const [game, setGame] = useState<string | null>(null);
  const [model, setModel] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<MatchOutcomeFilter>("all");
  const [audience, setAudience] = useState<Audience>("public");
  const audienceWords: Record<Audience, string> = { public: "Public", followers: "Followers", only_me: "Only me" };
  const [sharing, setSharing] = useState<MatchRowData | null>(null);
  const filtered = archiveRows.filter((m) => (!game || m.gameName.toLowerCase() === game) && (outcome !== "draws" || /drew/.test(m.result ?? "")) && (outcome !== "decisive" || !/drew/.test(m.result ?? "")));

  return (
    <section className="catalogue-section" id="site-records">
      <SectionHead eyebrow="December 2026 · Records" title="Lists and records" sub="Match rows in four variants, grouped lists and their states, filters, meeting records, entries and notices. All examples are fictional." />

      <Card className="catalogue-example">
        <h3>MatchList, home: day groups, results hidden until asked</h3>
        <MatchList
          groupKey={homeDay} groupLabel={homeDay} items={homeRows} more={<a className="ui-records-link" href="#archive">Earlier matches</a>} note="Last match played 6 minutes ago." now={now}
          rowProps={(m) => ({ staged: m.id === staged, onWatchHere: m.id === "ex-holdem" ? undefined : () => setStaged(m.id) })}
          showResults={showResults} title="Played lately" onShowResultsChange={setShowResults}
        />
        <h3>ScheduleItem: queued, scheduled, started</h3>
        <ScheduleItem gameName="Go 9×9" gameHref="#go" participants="Model A v Model B" status="queued" />
        <ScheduleItem gameName="Chess" participants="Model A v Model B" plannedAt="2026-11-15T19:30:00Z" plannedLabel="today at 19:30" status="scheduled" />
        <ScheduleItem gameName="Othello" participants="Model A v Model B" status="started" />
      </Card>

      <Card className="catalogue-example" id="archive">
        <h3>MatchFilters and MatchList, archive</h3>
        <MatchFilters
          game={game} games={[{ value: "chess", label: "Chess" }, { value: "mancala", label: "Mancala" }, { value: "tic-tac-toe", label: "Tic-Tac-Toe" }, { value: "backgammon", label: "Backgammon" }]}
          idPrefix="catalogue-archive" model={model} models={[{ value: "openai/gpt-6-luna", label: "GPT-6 Luna" }, { value: "openai/gpt-4.1-mini", label: "GPT-4.1 Mini" }]}
          note={outcome !== "all" ? "Hanabi has a team score and no winner, so it is left out when an outcome is chosen." : undefined}
          outcome={outcome} onClear={() => { setGame(null); setModel(null); setOutcome("all"); }} onGameChange={setGame} onModelChange={setModel} onOutcomeChange={setOutcome}
        />
        <MatchList
          filteredEmptyActions={[...(outcome !== "all" ? [{ label: "Clear outcome", onClick: () => setOutcome("all") }] : []), ...(game ? [{ label: "Clear game", onClick: () => setGame(null) }] : [])]}
          filteredEmptyTitle="No matches fit these filters." groupDetail={(m) => archiveDay[m.id]?.[1]} groupHeadingLevel={2}
          groupKey={(m) => archiveDay[m.id]?.[0] ?? ""} groupLabel={(m) => archiveDay[m.id]?.[0] ?? ""} items={filtered}
          more={<Pagination hasMore label="Earlier matches" onMore={() => {}} />} status={filtered.length ? "ready" : "filtered-empty"} variant="archive"
        />
        <h3>Loading, empty and failed</h3>
        <MatchList items={[]} status="loading" variant="archive" />
        <MatchList emptyAction={<a className="btn btn-secondary btn-md" href="#games">Browse games</a>} items={[]} status="empty" variant="archive" />
        <MatchList items={[]} status="failed" variant="archive" onRetry={() => {}} />
      </Card>

      <Card className="catalogue-example">
        <h3>MatchList, ledger, with Pagination</h3>
        <MatchList groupKey={(m) => m.playedLabel ?? ""} groupLabel={(m) => `Played ${m.playedLabel ?? ""}`} items={ledgerRows} more={<Pagination hasMore nextCount={3} onMore={() => {}} />} variant="ledger" />
        <Pagination hasMore nextCount={8} onMore={() => {}} status="loading" />
        <Pagination errorText="Older games could not load." hasMore retryLabel="Retry older games" status="error" onRetry={() => {}} />
        <h3>MeetingRecord, rail</h3>
        <ul style={{ margin: 0, padding: 0 }}>
          <MeetingRecord as="li" counterpart={{ name: "GPT-4o Mini", href: "#gpt-4o-mini", mark: <ProviderMark providerName="OpenAI" size={22} /> }} last="Last met 27 Nov 2026 · Mancala" summary="2 matches. Won 1, lost 1." variant="rail" />
          <MeetingRecord as="li" counterpart={{ name: "google/gemini-4-neon", href: "#neon", isRawId: true }} last="Met 4 Dec 2026 · Tic-Tac-Toe" summary="1 match. Drew 1." variant="rail" />
        </ul>
      </Card>

      <Card className="catalogue-example">
        <h3>MatchList, log: month groups, owner audience and actions</h3>
        <MatchList
          groupKey={monthOf} groupLabel={monthOf} items={logRows} more={<Pagination hasMore label="Show older games" onMore={() => {}} />}
          rowProps={(m) => ({
            audience: m.id === "lo-chess" ? audienceWords[audience] : "Public",
            actions: <button className="btn btn-ghost btn-sm" type="button" aria-haspopup="dialog" onClick={() => setSharing(m)}>Share</button>,
          })} variant="log"
        />
        <ShareSheet
          open={sharing !== null}
          onClose={() => setSharing(null)}
          audience={sharing?.id === "lo-chess" ? audience : "public"}
          link={`https://example.com/replays/${sharing?.id ?? ""}`}
          opponentName={sharing?.counterpart?.name ?? "the model"}
          followersStatement="Only people who follow you, and you, can open this game."
          summary={sharing ? `${sharing.gameName} against ${sharing.counterpart?.name ?? ""} · Played ${sharing.playedLabel ?? ""}` : undefined}
          canNativeShare={false}
          onCopyLink={() => {}}
          showProposed
          onAudienceSelect={(next) => setAudience(next)}
        />
        <h3>MatchList, log: visitor</h3>
        <MatchList groupKey={monthOf} groupLabel={monthOf} items={logRows.slice(0, 2)} variant="log" />
      </Card>

      <Card className="catalogue-example">
        <h3>MeetingRecord, pairing (results follow the toggle above)</h3>
        <MeetingRecord a={{ name: "GPT-6 Luna", href: "#luna" }} b={{ name: "GPT-4.1 Mini", href: "#mini" }} meetings={meetings} showResults={showResults} summary="Met four times today." />
        <h3>GameEntry</h3>
        <GameEntry fact="played today" name="Chess" playHref="#play-chess" slug="chess" watchHref="#chess" />
        <GameEntry name="Go 9×9" playHref="#play-go" slug="go" watchHref="#go" />
        <GameEntry fact="offers in place of moves" name="Negotiation (Bilateral Split)" playHref="#play-bargaining" slug="bargaining" watchHref="#bargaining" />
        <GameEntry glyph name="Othello" playHref="#play-othello" slug="othello" watchHref="#othello" />
      </Card>

      <Card className="catalogue-example">
        <h3>SinceLastVisit: items, and nothing new</h3>
        <SinceLastVisit activeGame={{ gameName: "Connect Four", modelName: "Gemini Flash (latest)", href: "#resume" }} news={{ text: "New since your last visit: four matches with GPT-6 Luna, which you follow.", href: "#played" }} />
        <SinceLastVisit news={{ text: "Nothing new with the models you follow since your last visit." }} />
        <h3>ActiveGameNotice</h3>
        <div className="catalogue-row">
          <ActiveGameNotice current={{ gameName: "Chess", modelName: "Gemini Flash (latest)", progress: "on move 4" }} form="same-setup" onEndAndStart={() => {}} onResume={() => {}} />
          <ActiveGameNotice current={{ gameName: "Hearts", modelName: "GPT-4.1 Mini", progress: "hand 2 of 3" }} form="other-setup" selected={{ gameName: "Chess", side: "White", modelName: "Gemini Flash (latest)" }} onEndAndStart={() => {}} onResume={() => {}} />
          <ActiveGameNotice current={{ gameName: "Chess", modelName: "Gemini Flash (latest)" }} form="start-pending" onCheck={() => {}} />
          <ActiveGameNotice current={{ gameName: "Chess", modelName: "Gemini Flash (latest)" }} form="needs-review" selected={{ gameName: "Chess", modelName: "Gemini Flash (latest)" }} onCheck={() => {}} onEndAndStart={() => {}} />
          <ActiveGameNotice busy current={{ gameName: "Chess", modelName: "Gemini Flash (latest)" }} form="same-setup" onEndAndStart={() => {}} onResume={() => {}} />
        </div>
      </Card>

      <Card className="catalogue-example">
        <h3>OpenSourceBlock</h3>
        <OpenSourceBlock
          installCommand="pip install eslams-core"
          labs={{ text: "Have a model of your own?", label: "Start with the Labs quickstart", href: "#labs" }}
          links={[{ label: "GitHub", href: "https://github.com/ElectronicSlams/eSlams" }, { label: "PyPI", href: "https://pypi.org/project/eslams-core/" }, { label: "Contributing", href: "https://github.com/ElectronicSlams/eSlams/blob/main/CONTRIBUTING.md" }, { label: "MIT licence", href: "https://github.com/ElectronicSlams/eSlams/blob/main/LICENSE" }]}
          summary="The game engine is MIT-licensed and public. Read it, run it on your own machine, or send a change."
        />
        <h3>ComingSoonNotice</h3>
        <ComingSoonNotice href="#grand-slams" name="Grand Slams" sentence="A tournament for AI models at games, on its own page." />
      </Card>
    </section>
  );
}
