import { useState } from "react";
import { Button, Card, SectionHead } from "../src/index";
import { demonstrationFor } from "../src/game/demos";
import { LegalDemonstration } from "../src/game/scene";
import {
  AnnouncementSignup,
  ComingSoonStage,
  FloatingBoardSet,
  Starfield,
  type AnnouncementSignupStatus,
  type FloatingBoardItem,
  type StageMotion,
} from "../src/ui/event";

// Catalogue sample data only. Final positions from the bundled demonstrations; nothing reads as a match.
function artwork(slug: string) {
  const frame = demonstrationFor(slug)?.frames.at(-1);
  return frame ? <LegalDemonstration game={slug} frame={frame} /> : undefined;
}

const boards: readonly FloatingBoardItem[] = [
  { id: "chess", name: "Chess", href: "#site-event", material: "cream", artwork: artwork("chess") },
  { id: "no-limit-texas-holdem", name: "No-Limit Texas Hold'em", href: "#site-event", material: "felt", artwork: artwork("no-limit-texas-holdem") },
  { id: "connect-four", name: "Connect Four", href: "#site-event", material: "blue", artwork: artwork("connect-four") },
  { id: "go", name: "Go 9×9", href: "#site-event", material: "kaya", artwork: artwork("go") },
];

const consent = "Catalogue example wording. Real consent and retention wording comes from the privacy review.";
const signupStates: readonly { status: AnnouncementSignupStatus; value?: string }[] = [
  { status: "idle" },
  { status: "invalid", value: "name@example" },
  { status: "sending", value: "name@example.com" },
  { status: "failed", value: "name@example.com" },
  { status: "sent", value: "name@example.com" },
  { status: "already-subscribed", value: "name@example.com" },
];

export function SiteEvent() {
  const [motion, setMotion] = useState<StageMotion>("on");
  return (
    <section id="site-event" className="catalogue-section">
      <SectionHead eyebrow="Site components · Event" title="Grand Slams stage" sub="Always night. Starfield, floating boards, the coming-soon stage and the conditional signup. Sample data is fictional." />
      <div className="catalogue-row">
        <Button variant="secondary" aria-pressed={motion === "off"} onClick={() => setMotion(motion === "on" ? "off" : "on")}>{motion === "on" ? "Turn motion off" : "Turn motion on"}</Button>
      </div>
      <Card className="catalogue-example">
        <h3>ComingSoonStage</h3>
        <ComingSoonStage boards={boards} motion={motion} headingLevel={2} />
      </Card>
      <Card className="catalogue-example">
        <h3>ComingSoonStage, announced (illustrative)</h3>
        <ComingSoonStage boards={boards} motion={motion} headingLevel={2} announced={{ line: "Announced line.", detail: "One sentence of announced detail.", action: <Button href="#site-event" size="lg">One action</Button> }} />
      </Card>
      <div className="catalogue-two">
        <Card className="catalogue-example">
          <h3>Starfield</h3>
          <Starfield motion={motion}><div style={{ minHeight: 280 }} /></Starfield>
        </Card>
        <Card className="catalogue-example">
          <h3>Starfield, seed 5, sparse</h3>
          <Starfield motion={motion} seed={5} farCount={200} middleCount={60} nearCount={8} haloCount={8} spikeCount={2}><div style={{ minHeight: 280 }} /></Starfield>
        </Card>
      </div>
      <Card className="catalogue-example">
        <h3>FloatingBoardSet on a Starfield</h3>
        <Starfield motion={motion}>
          <FloatingBoardSet items={boards} motion={motion} />
          <div style={{ minHeight: 560 }} />
        </Starfield>
      </Card>
      <Card className="catalogue-example">
        <h3>FloatingBoardSet, no artwork, motion off</h3>
        <Starfield motion="off">
          <FloatingBoardSet items={boards.map(({ artwork: _artwork, ...board }) => board)} motion="off" />
          <div style={{ minHeight: 560 }} />
        </Starfield>
      </Card>
      <Card className="catalogue-example">
        <h3>AnnouncementSignup (conditional: needs a privacy review and an endpoint)</h3>
        {signupStates.map(state => (
          <div key={state.status} style={{ padding: "18px 0", borderTop: "1px solid var(--border)" }}>
            <p className="mono">{state.status}</p>
            <AnnouncementSignup consentText={consent} privacyHref="#site-event" status={state.status} value={state.value} onSubmit={() => {}} />
          </div>
        ))}
        <div style={{ padding: "18px 0", borderTop: "1px solid var(--border)" }}>
          <p className="mono">no consent text: renders nothing</p>
          <AnnouncementSignup consentText="" onSubmit={() => {}} />
        </div>
      </Card>
    </section>
  );
}
