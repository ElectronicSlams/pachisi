import { useState } from "react";
import { Card, SectionHead } from "../src/index";
import {
  Breadcrumbs, FollowControl, GameIdentityBlock, HowModelsPlayBlock, ModelDetails, ModelIdentityBlock, PlayAction,
  ProfileIdentity, ProviderBlock, ProviderMark, ReasoningExcerpt, ReasoningTicks, ReasoningTicksKey, RulesDisclosure,
  type FollowState, type ReasoningExcerptData, type ReasoningTick,
} from "../src/ui/identity";
import { ModelPicker, SidePicker } from "../src/ui/playing";

// Sample values below are taken from the December 2026 design sources; they live only here and in tests.
const gpt54 = { id: "openai/gpt-5.4", name: "GPT-5.4", providerSlug: "openai", providerName: "OpenAI", markUrl: null };
const flash = { id: "google/gemini-flash-latest", name: "Gemini Flash (latest)", providerSlug: "google", providerName: "Google / DeepMind", markUrl: null };
const flash25 = { id: "google/gemini-2.5-flash", name: "Gemini 2.5 Flash", providerSlug: "google", providerName: "Google / DeepMind", markUrl: null };
const mini41 = { id: "openai/gpt-4.1-mini", name: "GPT-4.1 Mini", providerSlug: "openai", providerName: "OpenAI", markUrl: null };
const grok = { id: "xai/grok-4.20", name: "Grok 4.20", providerSlug: "xai", providerName: "xAI", markUrl: null };
const sol = { id: "openai/gpt-6.2-sol", name: "openai/gpt-6.2-sol", providerSlug: "openai", providerName: "OpenAI", markUrl: null };
const playHref = (game: string, model: string) => `/arena/play?game=${game}&model=${encodeURIComponent(model)}&side=player_1`;

const excerpts: readonly ReasoningExcerptData[] = [
  { text: "It is adjacent to a confirmed hit at 4,0? No. Better reasoning: my confirmed hits are at 3,1 and 4,0, and 4,3 is one of the few remaining cells aligned with plausible ship placements around the partial hits on the board.", moveText: "fires at row 5, column 4. A miss.", moveNumber: 33, gameName: "Battleship", opponentName: "GPT-5 Mini", playedAt: "2026-06-26T12:00:00Z", matchHref: "/battlefield?match=362943f1-da3a-447e-941f-d593f624be01&turn=33", remark: "Coordinates are as it wrote them." },
  { text: "Opponent just passed in a nearly finished position, so passing is a safe legal choice to end the game rather than risking a late mistake.", moveText: "passes.", moveNumber: 57, gameName: "Go 9×9", opponentName: "GPT-4.1", playedAt: "2026-06-26T12:00:00Z", matchHref: "/battlefield?match=818a6e86-3c92-4314-b70c-70125910f8fb&turn=57" },
];

const ticksA: readonly ReasoningTick[] = ["reasoned", "other", "reasoned", "other", "silent", "other", "reasoned", "other", "reasoned", "other", "silent", "other", "reasoned", "other"];
const ticksB: readonly ReasoningTick[] = ticksA.map((tick) => (tick === "other" ? "reasoned" : "other"));

const payload = [
  { key: "arena", value: "\"chess\"", note: "the game" },
  { key: "active_player", value: "\"player_1\"", note: "whose turn it is" },
  { key: "observation", value: "{ … }", note: "this seat’s view" },
  { key: "legal_actions", value: "[ … ]", note: "every move it may make, as a list" },
  { key: "history", value: "[ … ]", note: "the public record of the match so far" },
  { key: "turn_id", value: "41", note: "the step number" },
];

export function SiteIdentity() {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [side, setSide] = useState("player_1");
  const [opponentId, setOpponentId] = useState(flash.id);
  const opponent = [flash, flash25, mini41, grok, gpt54].find((model) => model.id === opponentId) ?? flash;
  const [excerptIndex, setExcerptIndex] = useState(0);
  const [follow, setFollow] = useState<FollowState>("none");
  const [request, setRequest] = useState<FollowState>("requested");
  const chessCrumbs = [{ label: "Games", href: "/games" }, { label: "Chess" }];
  return (
    <section id="site-identity" className="catalogue-section">
      <SectionHead eyebrow="December 2026 · identity" title="Who and what: games, models, providers, people" sub="Identity blocks for the game, model, provider and profile pages. Sample values come from the design sources." />

      <Card className="catalogue-example">
        <h3>ProviderMark</h3>
        <div className="catalogue-row">
          <ProviderMark providerName="OpenAI" size={18} />
          <ProviderMark providerName="Google / DeepMind" />
          <ProviderMark providerName="Anthropic" size={32} />
          <ProviderMark providerName="Example Lab" markUrl="/missing-mark.svg" size={32} />
        </div>
      </Card>

      <Card className="catalogue-example">
        <h3>Breadcrumbs</h3>
        <Breadcrumbs items={chessCrumbs} />
        <Breadcrumbs items={[{ label: "Games", href: "/games" }, { label: "Negotiation (Bilateral Split)" }]} />
      </Card>

      <Card className="catalogue-example">
        <h3>GameIdentityBlock with PlayAction (game form)</h3>
        <GameIdentityBlock
          name="Chess"
          slug="chess"
          crumbs={chessCrumbs}
          definition="Chess is a board game for two in which each side tries to trap the other’s king."
          action={(
            <PlayAction
              form="game"
              gameName="Chess"
              href={playHref("chess", opponent.id)}
              seat={{ kind: "side", side: side === "player_1" ? "White" : "Black", opponent }}
              onChange={() => setPickerOpen((open) => !open)}
              pickerOpen={pickerOpen}
              picker={(
                <div aria-label="Choose your side and model" role="group" style={{ display: "grid", gap: 16 }}>
                  <SidePicker onChange={setSide} options={[{ value: "player_1", label: "White", helper: "White moves first. That is you.", starts: true }, { value: "player_2", label: "Black", helper: "White moves first. That is the model." }]} value={side} />
                  <ModelPicker gameName="Chess" grouping="single" models={[flash, flash25, mini41, grok, gpt54]} onClose={() => setPickerOpen(false)} onSelect={(id) => { setOpponentId(id); setPickerOpen(false); }} renderMark={(model) => <ProviderMark markUrl={model.markUrl} providerName={model.providerName} size={18} />} selectedId={opponent.id} />
                </div>
              )}
            />
          )}
        />
        <GameIdentityBlock
          name="Hanabi"
          slug="hanabi"
          crumbs={[{ label: "Games", href: "/games" }, { label: "Hanabi" }]}
          definition="Hanabi is a cooperative card game in which two players build fireworks without seeing their own cards."
          variantNote="Two colours and a twelve-card deck, for a top score of 6. Standard Hanabi has five colours and fifty cards."
        />
      </Card>

      <Card className="catalogue-example">
        <h3>PlayAction states</h3>
        <div className="catalogue-row" style={{ alignItems: "flex-start", flexWrap: "wrap", gap: 32 }}>
          <div style={{ width: 360 }}>
            <PlayAction form="game" gameName="No-Limit Texas Hold’em" href={playHref("no-limit-texas-holdem", flash25.id)} seat={{ kind: "table", seat: "Seat 1", others: [flash25, mini41, grok] }} onChange={() => {}} />
          </div>
          <div style={{ width: 360 }}>
            <PlayAction form="game" gameName="Hanabi" href={playHref("hanabi", flash25.id)} seat={{ kind: "team", partner: flash25 }} />
          </div>
          <div style={{ width: 360 }}>
            <PlayAction form="game" gameName="Hearts" href="/arena/play?game=hearts" seat={{ kind: "side", side: "North", opponent: flash25 }} status="no-model" />
          </div>
          <div style={{ width: 360 }}>
            <PlayAction form="game" gameName="Rock Paper Scissors" href="/arena/play" seat={{ kind: "order", order: "first", opponent: flash }} status="watch-only" />
          </div>
        </div>
      </Card>

      <Card className="catalogue-example">
        <h3>RulesDisclosure</h3>
        <RulesDisclosure
          gameName="Gin Rummy"
          variantNote="Seven cards are dealt. Standard Gin Rummy deals ten."
          rules={{ aim: "Form your hand into sets and runs, leaving as little unmatched as you can.", turn: "Take the top card of the stock or the discard pile, then discard one card.", ends: "A player knocks or goes gin, or the stock runs out." }}
          facts={{ players: "Two, head to head", result: "Win, loss or draw", hidden: "Each hand, from the other player and from spectators.", rulesPlayed: "Compact", longestGame: "200 moves", moveFormat: "draw_stock", whenYouPlay: "A series of hands: 3 to 60, in threes." }}
          capUnconfirmed
        />
        <RulesDisclosure gameName="Chess" presentation="collapsible" rules={{ aim: "Checkmate: attack the opposing king so that it cannot escape.", turn: "One piece moves each turn. White moves first.", ends: "Checkmate, or a draw by rule." }} facts={{ players: "Two, head to head", moveFormat: "e2e4" }} />
      </Card>

      <Card className="catalogue-example">
        <h3>HowModelsPlayBlock: standard route</h3>
        <HowModelsPlayBlock gameName="Chess" route="standard" sees="the position, its side, the move history and every legal move" payload={payload} />
      </Card>
      <Card className="catalogue-example">
        <h3>HowModelsPlayBlock: private route</h3>
        <HowModelsPlayBlock gameName="Battleship" route="private" sees="its own grid, its shots and what each shot hit" />
      </Card>

      <Card className="catalogue-example">
        <h3>ReasoningTicks</h3>
        <div style={{ maxWidth: 480 }}>
          <ReasoningTicks ticks={ticksA} step={9} />
          <ReasoningTicks ticks={ticksB} step={9} />
          <ReasoningTicks ticks={["silent", "other", "silent", "other", "silent"]} />
          <ReasoningTicksKey />
        </div>
      </Card>

      <Card className="catalogue-example">
        <h3>ModelIdentityBlock with PlayAction (model form) and FollowControl</h3>
        <ModelIdentityBlock
          identity={gpt54}
          headingLevel={2}
          providerHref="/providers/openai"
          summary="An OpenAI model, in the roster now. It has played published matches here against other models, across boards, cards, dice and a negotiation."
          actions={<FollowControl target="model" targetName="GPT-5.4" state={follow} onToggle={() => setFollow((state) => (state === "following" ? "none" : "following"))} />}
          aside={(
            <PlayAction
              form="model"
              playable
              defaultGame={{ name: "Chess", href: playHref("chess", gpt54.id) }}
              otherGames={[["tic-tac-toe", "Tic-Tac-Toe"], ["connect-four", "Connect Four"], ["checkers", "Checkers"], ["othello", "Othello"]].map(([slug, name]) => ({ name: name ?? "", href: playHref(slug ?? "", gpt54.id) }))}
              closedNote="Not offered: Battleship, the card and dice games, Rock Paper Scissors and Negotiation. Those run on a private route this model is not certified for. That is a routing limit, not a measure of the model."
            />
          )}
        />
        <ModelIdentityBlock identity={flash} headingLevel={2} size="panel" alias={{ lead: "“latest” is a moving name.", body: "It points at whichever Flash model Google is serving at the time. Each match names the dated version that played it." }} />
        <ModelIdentityBlock identity={sol} rawName headingLevel={2} size="panel" aside={<PlayAction form="model" playable={false} />} />
      </Card>

      <Card className="catalogue-example">
        <h3>ModelDetails</h3>
        <div style={{ maxWidth: 380 }}>
          <ModelDetails headingLevel={3} fields={{ modelId: "openai/gpt-4.1-mini", catalogueName: "GPT 4.1 Mini", provider: "OpenAI · openai", roster: "In the roster, status available", privateRoute: "Certified for these games since 4 Dec 2026.", catalogueSnapshot: "3 Oct 2026" }} />
        </div>
      </Card>

      <Card className="catalogue-example">
        <h3>ReasoningExcerpt</h3>
        <ReasoningExcerpt modelName="GPT-5.4" excerpt={excerpts[excerptIndex % excerpts.length]} maxChars={200} position={{ index: excerptIndex % excerpts.length, total: excerpts.length }} onAnother={() => setExcerptIndex((index) => index + 1)} headingLevel={3} />
        <ReasoningExcerpt modelName="GPT-5.4" headingLevel={3} />
        <ReasoningExcerpt modelName="GPT-5.4" loading headingLevel={3} />
      </Card>

      <Card className="catalogue-example">
        <h3>ProviderBlock</h3>
        <ProviderBlock
          provider={{ name: "Google / DeepMind", slug: "google" }}
          indexHref="/providers"
          summary="The Google models in the eSlams catalogue. Each name leads to that model’s matches, its reasoning and the games you can play it at."
          actions={<FollowControl target="provider" targetName="Google / DeepMind" state="none" onToggle={() => {}} />}
          played={[{ identity: { ...flash, id: "google/gemini-4-neon", name: "Gemini 4 Neon" }, href: "/models/google/gemini-4-neon", detail: "Drew with openai/gpt-6.2-sol at Tic-Tac-Toe. Played 4 Dec 2026.", status: "playable" }]}
          unplayed={[
            { identity: flash25, href: "/models/google/gemini-2.5-flash", detail: "Certified for hidden-information games.", status: "playable" },
            { identity: flash, href: "/models/google/gemini-flash-latest", detail: "A moving name: it follows whichever Flash model Google serves.", status: "playable" },
          ]}
        />
        <ProviderBlock form="item" provider={{ name: "Cohere", slug: "cohere" }} href="/providers/cohere" summary="The Cohere models in the eSlams catalogue." />
      </Card>

      <Card className="catalogue-example">
        <h3>ProfileIdentity and FollowControl</h3>
        <ProfileIdentity
          handle="mira"
          displayName="Mira"
          headingLevel={2}
          bio="I play language models at board games, mostly chess, and read what they were thinking afterwards."
          joinedAt="2026-09-14T00:00:00Z"
          website={{ href: "https://example.dev", host: "example.dev" }}
          counts={{ followers: 8, following: 5, followersHref: "/mira/followers", followingHref: "/mira/following" }}
          actions={<FollowControl target="person" targetName="Mira" state={follow} emphasis="primary" onToggle={() => setFollow((state) => (state === "following" ? "none" : "following"))} />}
          note={follow === "following" ? "You see Mira's public games and the ones kept for followers." : undefined}
        />
        <ProfileIdentity
          handle="mira"
          displayName="Mira"
          headingLevel={2}
          access="summary"
          bio="I play language models at board games."
          counts={{ followers: 8, following: 5 }}
          actions={<FollowControl target="person" targetName="Mira" state={request} needsRequest onToggle={() => setRequest((state) => (state === "requested" ? "none" : "requested"))} onCancelRequest={() => setRequest("none")} />}
        />
        <ProfileIdentity handle="mira" displayName="Mira" size="compact" />
        <div className="catalogue-row">
          <FollowControl target="person" targetName="Mira" state="none" needsRequest signInHref="/login?next=/mira" />
          <FollowControl target="model" targetName="GPT-5.4" state="none" pending onToggle={() => {}} />
          <FollowControl target="model" targetName="GPT-5.4" state="none" error="Could not follow. Try again." onToggle={() => {}} />
        </div>
      </Card>
    </section>
  );
}
