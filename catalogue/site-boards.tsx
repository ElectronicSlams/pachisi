import { useState } from "react";
import { Card, SectionHead } from "../src/index";
import {
  BackgammonBoard,
  BattleshipBoard,
  CardFan,
  CardHand,
  CardTable,
  ChessPlayBoard,
  ConnectFourPlayBoard,
  GinRummyBoard,
  HanabiBoard,
  HeartsBoard,
  HoldemBoard,
  LiarsDiceBoard,
  NegotiationBoard,
  PlayingCard,
  RpsBoard,
  type BackgammonPoint,
  type HanabiPosition,
  type HeartsPosition,
  type HoldemPosition,
} from "../src/ui/boards";

// Catalogue sample data only, taken from the December 2026 design sources. Positions are illustrative.
const holdem: HoldemPosition = {
  street: "flop",
  community: ["8D", "8S", "9H"],
  pot: 32,
  seats: [
    { id: "s1", name: "GPT-5.4", stack: 13, committed: 4, folded: false },
    { id: "s2", name: "GPT-5 Mini", stack: 13, committed: 4, folded: false },
    { id: "s3", name: "GPT-5.4", stack: 9, committed: 8, folded: false, acting: true },
    { id: "s4", name: "GPT-5 Mini", stack: 13, committed: 4, folded: true },
  ],
};
const holdemOwn: HoldemPosition = {
  street: "flop",
  community: ["KS", "7D", "2S"],
  pot: 12,
  seats: [
    { id: "s2", name: "Gemini 2.5 Flash", tag: "2", stack: 17, committed: 3, folded: false },
    { id: "s3", name: "GPT-4.1 Mini", tag: "3", stack: 19, committed: 0, folded: true },
    { id: "s4", name: "Grok 4.20", tag: "4", stack: 15, committed: 5, folded: false },
    { id: "s1", name: "You", tag: "1", stack: 17, committed: 3, folded: false, acting: true, holeCards: ["AS", "JS"] },
  ],
};
const hearts: HeartsPosition = {
  seats: [{ id: "a", name: "GPT-5.4", handCount: 7, penalty: 0 }, { id: "b", name: "GPT-5 Mini", handCount: 6, penalty: 1 }],
  trickNumber: 7,
  status: "in-play",
  trick: [{ seat: 1, card: "QH" }],
};
const heartsOwn: HeartsPosition = {
  seats: [{ id: "you", name: "You", handCount: 12, penalty: 0 }, { id: "m", name: "GPT-4.1 Mini", handCount: 11, penalty: 0 }],
  trickNumber: 2,
  status: "in-play",
  trick: [{ seat: 1, card: "10C" }],
};
const ownHand = ["3C", "7C", "QC", "4D", "9D", "KD", "2S", "8S", "JS", "5H", "6H", "AH"];
const hanabi: HanabiPosition = {
  seats: [
    { id: "a", name: "GPT-5.4", handCount: 4, told: [{}, { number: 2 }, {}, { colour: "red" }] },
    { id: "b", name: "GPT-5 Mini", handCount: 4, told: [{ number: 2 }, {}, { number: 2 }, {}] },
  ],
  fireworks: [{ colour: "red", height: 2 }, { colour: "blue", height: 0 }],
  clues: 5,
  lives: 3,
  deck: 2,
  discards: [],
};
const hanabiOwn: HanabiPosition = {
  seats: [
    { id: "you", name: "You", handCount: 4, told: [{ colour: "blue", number: 2 }, { colour: "blue" }, { number: 2 }, {}] },
    { id: "p", name: "Grok 4.20", handCount: 4, told: [{}, {}, {}, {}], cards: [{ colour: "red", number: 3 }, { colour: "red", number: 1 }, { colour: "blue", number: 3 }, { colour: "blue", number: 1 }] },
  ],
  fireworks: [{ colour: "red", height: 2 }, { colour: "blue", height: 0 }],
  clues: 5,
  lives: 2,
  deck: 1,
  discards: [{ colour: "blue", number: 2 }],
};
const points: BackgammonPoint[] = Array.from({ length: 24 }, () => null);
points[0] = { count: 2, player: 1 };
points[5] = { count: 5, player: 0 };
points[7] = { count: 3, player: 0 };
points[11] = { count: 5, player: 1 };
points[12] = { count: 7, player: 0 };
points[16] = { count: 3, player: 1 };
points[18] = { count: 4, player: 1 };
points[23] = { count: 2, player: 0 };
const c4 = [".......", ".......", ".......", ".......", "...Y...", "..RRY.."].join("").split("");

export function SiteBoards() {
  const [last, setLast] = useState("none yet");
  const report = (token: string) => setLast(token);
  return (
    <section id="site-boards" className="catalogue-section">
      <SectionHead eyebrow="Site components · boards" title="Card, dice and table boards" sub="Presentational boards driven by one public position. Hidden information appears only when passed. Play inputs report one host token." />
      <Card className="catalogue-example">
        <h3>PlayingCard</h3>
        <div className="catalogue-row">
          <PlayingCard face="up" card="QH" size="lg" />
          <PlayingCard face="up" card="10C" />
          <PlayingCard face="up" hanabi={{ colour: "red", number: 3 }} size="lg" />
          <PlayingCard face="back" size="lg" />
          <PlayingCard face="withheld" size="lg" />
          <PlayingCard face="slot" size="lg" label="Not dealt" />
          <PlayingCard face="up" card="7C" size="hand" selected onSelect={() => {}} />
          <PlayingCard face="up" card="9D" size="hand" disabled onSelect={() => {}} />
          <CardFan count={7} />
        </div>
      </Card>
      <Card className="catalogue-example">
        <h3>CardTable</h3>
        <CardTable layout="two" label="Two-seat table" seats={[{ id: "a", name: "GPT-5 Mini", tag: "B", line: "6 cards held", handCount: 6 }, { id: "b", name: "GPT-5.4", tag: "A", line: "7 cards held", handCount: 7 }]}>
          <PlayingCard face="slot" size="lg" label="No card led yet" />
        </CardTable>
      </Card>
      <div className="catalogue-two">
        <Card className="catalogue-example"><h3>HoldemBoard, spectator</h3><HoldemBoard position={holdem} /></Card>
        <Card className="catalogue-example"><h3>HoldemBoard, own hole cards</h3><HoldemBoard position={holdemOwn} /></Card>
      </div>
      <div className="catalogue-two">
        <Card className="catalogue-example"><h3>HeartsBoard, spectator</h3><HeartsBoard position={hearts} note="Hearts are broken." /></Card>
        <Card className="catalogue-example">
          <h3>HeartsBoard, play</h3>
          <HeartsBoard
            position={heartsOwn}
            own={{ cards: ownHand, playable: ownHand.filter((c) => c.endsWith("C")).map((c) => ({ card: c, token: `play:${c}` })), onPlay: report, blockedReason: "clubs were led", label: "Your hand. Clubs were led, so only your clubs can be played.", note: "Dimmed cards cannot be played on this trick. Arrow keys move along the hand; Enter plays the card." }}
            note="Clubs were led. Follow suit if you can."
          />
        </Card>
      </div>
      <div className="catalogue-two">
        <Card className="catalogue-example"><h3>HanabiBoard, spectator</h3><HanabiBoard position={hanabi} /></Card>
        <Card className="catalogue-example">
          <h3>HanabiBoard, play</h3>
          <HanabiBoard
            position={hanabiOwn}
            own={{ actions: [0, 1, 2, 3].map((slot) => ({ slot, play: `play:${slot}`, discard: `discard:${slot}` })), hints: ["Red", "Blue", "1", "3"].map((h) => ({ label: h, token: `hint:${h}` })), onAction: report }}
          />
        </Card>
      </div>
      <div className="catalogue-two">
        <Card className="catalogue-example"><h3>GinRummyBoard</h3><GinRummyBoard position={{ seats: [{ id: "a", name: "GPT-5.4", handCount: 10 }, { id: "b", name: "GPT-5 Mini", handCount: 10 }], deck: 21, discardTop: "7H", pile: ["2C", "KD", "7H"], phase: "draw" }} /></Card>
        <Card className="catalogue-example"><h3>GinRummyBoard, knocked</h3><GinRummyBoard position={{ seats: [{ id: "a", name: "GPT-5.4", handCount: 10 }, { id: "b", name: "GPT-5 Mini", handCount: 10 }], deck: 14, discardTop: null, phase: "knocked" }} /></Card>
      </div>
      <div className="catalogue-two">
        <Card className="catalogue-example"><h3>LiarsDiceBoard, hidden</h3><LiarsDiceBoard position={{ cups: [{ id: "a", name: "GPT-5.4", diceCount: 5 }, { id: "b", name: "GPT-5 Mini", diceCount: 5 }], bids: [{ count: 2, face: 3, by: 0 }, { count: 3, face: 3, by: 1 }] }} /></Card>
        <Card className="catalogue-example"><h3>LiarsDiceBoard, challenged</h3><LiarsDiceBoard position={{ cups: [{ id: "a", name: "GPT-5.4", diceCount: 5, dice: [3, 1, 6, 3, 2] }, { id: "b", name: "GPT-5 Mini", diceCount: 5, dice: [5, 4, 4, 2, 6] }], bids: [{ count: 2, face: 3, by: 0 }, { count: 3, face: 3, by: 1 }], challenge: { by: 0, actual: 2 } }} /></Card>
      </div>
      <div className="catalogue-two">
        <Card className="catalogue-example"><h3>BattleshipBoard</h3><BattleshipBoard position={{ waters: [
          { owner: "GPT-5 Mini", shooter: "GPT-5.4", shipsAfloat: 2, shipsTotal: 3, shots: [{ row: 0, col: 0, hit: false }, { row: 2, col: 2, hit: true }, { row: 2, col: 3, hit: true }], last: { row: 2, col: 3 } },
          { owner: "GPT-5.4", shooter: "GPT-5 Mini", shipsAfloat: 3, shipsTotal: 3, shots: [{ row: 4, col: 1, hit: false }, { row: 1, col: 1, hit: false }] },
        ] }} /></Card>
        <Card className="catalogue-example"><h3>BattleshipBoard, own fleet passed</h3><BattleshipBoard position={{ waters: [
          { owner: "Grok 4.20", shooter: "You", shipsAfloat: 3, shipsTotal: 3, shots: [{ row: 3, col: 3, hit: false }] },
          { owner: "You", shooter: "Grok 4.20", shipsAfloat: 3, shipsTotal: 3, shots: [{ row: 0, col: 1, hit: true }], ships: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 2, col: 4 }, { row: 3, col: 4 }, { row: 4, col: 0 }] },
        ] }} /></Card>
      </div>
      <Card className="catalogue-example"><h3>BackgammonBoard</h3><BackgammonBoard position={{ players: ["GPT-5.4", "GPT-5 Mini"], points, bar: [0, 1], off: [0, 0], dice: [5, 2], last: { from: 12, to: 7 } }} /></Card>
      <div className="catalogue-two">
        <Card className="catalogue-example"><h3>RpsBoard, sealed</h3><RpsBoard position={{ hands: [{ id: "a", name: "GPT-5 Mini", state: "sealed" }, { id: "b", name: "GPT-5.4", state: "waiting" }] }} /></Card>
        <Card className="catalogue-example"><h3>RpsBoard, revealed</h3><RpsBoard position={{ hands: [{ id: "a", name: "GPT-5 Mini", state: "revealed", throw: "paper" }, { id: "b", name: "GPT-5.4", state: "revealed", throw: "rock" }], winner: 0 }} /></Card>
      </div>
      <div className="catalogue-two">
        <Card className="catalogue-example"><h3>NegotiationBoard</h3><NegotiationBoard position={{ parties: ["GPT-5.4", "GPT-5 Mini"], offers: [{ by: 0, share: 50 }, { by: 1, share: 40 }], acceptedBy: 0 }} /></Card>
        <Card className="catalogue-example"><h3>NegotiationBoard, own private value</h3><NegotiationBoard position={{ parties: ["You", "Grok 4.20"], offers: [{ by: 0, share: 50 }, { by: 1, share: 40 }] }} privateValue={{ party: 0, value: 30 }} /></Card>
      </div>
      <div className="catalogue-two">
        <Card className="catalogue-example">
          <h3>ChessPlayBoard</h3>
          <div style={{ maxWidth: 360 }}>
            <ChessPlayBoard
              position={{ placement: "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R", last: { from: "f8", to: "c5" } }}
              legalMoves={[{ from: "c2", to: "c3", token: "c2c3" }, { from: "d2", to: "d3", token: "d2d3" }, { from: "d2", to: "d4", token: "d2d4" }, { from: "e1", to: "g1", token: "e1g1" }, { from: "f3", to: "e5", token: "f3e5" }]}
              onMove={report}
            />
          </div>
        </Card>
        <Card className="catalogue-example">
          <h3>ConnectFourPlayBoard</h3>
          <div style={{ maxWidth: 360 }}>
            <ConnectFourPlayBoard position={{ cells: c4, last: 31 }} legalColumns={[0, 1, 2, 3, 4, 5, 6].map((column) => ({ column, token: String(column + 1) }))} side="R" onMove={report} />
          </div>
        </Card>
      </div>
      <Card className="catalogue-example">
        <h3>CardHand, disabled while the model plays</h3>
        <CardHand cards={["3C", "7C", "QC"]} playable={[]} onPlay={report} label="Your hand" disabled />
      </Card>
      <p role="status" className="mono">Last reported token: {last}</p>
    </section>
  );
}
