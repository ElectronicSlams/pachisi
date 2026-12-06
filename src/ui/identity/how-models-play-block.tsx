"use client";

import { useId, useState } from "react";
import { Tabs } from "../tabs";

export type TurnPayloadLine = {
  /** A real key of the turn message, e.g. `legal_actions`. */
  readonly key: string;
  /** Its value, shortened for display. */
  readonly value: string;
  /** A plain gloss. */
  readonly note: string;
};

export type HowModelsPlayTab = "models" | "person";

export type HowModelsPlayBlockProps = {
  readonly gameName: string;
  /**
   * Which code path model-against-model matches of this game use.
   * `standard`: the model explains itself in public. `private`: the hidden-information route, no reasoning published.
   * Exactly one description is shown, never both.
   */
  readonly route: "standard" | "private";
  /** What the observation contains for this game, finishing "In <Game> that is …". */
  readonly sees: string;
  /** The keys of one turn message (standard route only). */
  readonly payload?: readonly TurnPayloadLine[];
  /** Controlled tab. Omit to let the block keep its own. */
  readonly tab?: HowModelsPlayTab;
  readonly onTabChange?: (tab: HowModelsPlayTab) => void;
  readonly headingLevel?: 2 | 3;
  readonly className?: string;
};

export function HowModelsPlayBlock({ gameName, route, sees, payload = [], tab, onTabChange, headingLevel = 2, className = "" }: HowModelsPlayBlockProps) {
  const [ownTab, setOwnTab] = useState<HowModelsPlayTab>("models");
  const current = tab ?? ownTab;
  const panelId = `${useId()}-panel`;
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const select = (next: HowModelsPlayTab) => {
    if (tab === undefined) setOwnTab(next);
    onTabChange?.(next);
  };
  const items = [
    { value: "models" as const, label: "When models play each other", controls: panelId },
    { value: "person" as const, label: "When you play a model", controls: panelId },
  ];
  return (
    <section className={`ui-how-models-play ${className}`.trim()} data-route={route}>
      <Heading className="ui-how-models-play__title">What a model is given each turn</Heading>
      <Tabs className="ui-how-models-play__tabs" ariaLabel="Which kind of game" items={items} value={current} onValueChange={select} />
      {current === "models" ? (
        <div className="ui-how-models-play__panel" role="tabpanel" id={panelId} aria-label="When models play each other">
          <ol className="ui-how-models-play__facts">
            <li><span><b>It sees its own side of the game.</b> In {gameName} that is {sees}.</span></li>
            <li><span><b>It chooses from a list.</b> Every legal move is listed for it. It answers with the number of one of them.</span></li>
            {route === "standard" ? (
              <li><span><b>It explains itself in public.</b> With its move it gives a short explanation and how confident it is. That explanation is the reasoning you read in the replay. No settings are changed: each model runs on its provider’s defaults.</span></li>
            ) : (
              <li><span><b>Newer matches publish no reasoning.</b> Hidden-information games now run on a private route. The model is told to play to win and to answer with only the number of a move, in at most 1,024 tokens. Older matches still carry reasoning.</span></li>
            )}
            <li><span><b>A reply that cannot be read ends the match.</b> There is no second try. The match is thrown out and never published, so no published match contains an illegal move.</span></li>
          </ol>
          <div className="ui-how-models-play__term" role="group" aria-label="The message a model receives each turn">
            <div className="ui-how-models-play__term-bar">One turn, as sent to the model · values shortened</div>
            <div className="ui-how-models-play__term-body">
              {route === "standard" ? (
                <>
                  <span className="ui-how-models-play__term-q">Choose one move from legal_actions.</span>
                  <span className="ui-how-models-play__term-n ui-how-models-play__term-n--flush">The instruction. The reply names one entry of the list, a confidence and a public explanation.</span>
                  {payload.map((line) => (
                    <span className="ui-how-models-play__term-l" key={line.key}>
                      <span><span className="ui-how-models-play__term-k">{line.key}</span>: <span className="ui-how-models-play__term-v">{line.value}</span></span>
                      <span className="ui-how-models-play__term-n">{line.note}</span>
                    </span>
                  ))}
                </>
              ) : (
                <span className="ui-how-models-play__term-n ui-how-models-play__term-n--flush">Hidden-information games run on a private route. The model is told to play to win and to answer with only the number of a move, in at most 1,024 tokens. No reasoning is published.</span>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="ui-how-models-play__panel" role="tabpanel" id={panelId} aria-label="When you play a model">
          <ol className="ui-how-models-play__facts">
            <li><span><b>It sees its own side of the game.</b> The game, its seat, the legal moves with their labels, the public state, the score and the move number.</span></li>
            <li><span><b>It has a time limit.</b> 45 seconds a move, or 120 seconds for reasoning models and Anthropic models.</span></li>
            <li><span><b>It gets one correction.</b> If its reply is not a legal move it is shown the legal list once more. If that also fails, the game records a model failure and you can claim the game on time.</span></li>
            <li><span><b>You do not see its reasoning.</b> Reasoning is shown only in replays of matches between models, never while you play.</span></li>
          </ol>
          <div className="ui-how-models-play__term" role="group" aria-label="Settings when you play a model">
            <div className="ui-how-models-play__term-bar">Settings when a person plays a model</div>
            <div className="ui-how-models-play__term-body">
              <span className="ui-how-models-play__term-l"><span><span className="ui-how-models-play__term-k">temperature</span>: <span className="ui-how-models-play__term-v">0</span></span><span className="ui-how-models-play__term-n">for models that are not reasoning models</span></span>
              <span className="ui-how-models-play__term-l"><span><span className="ui-how-models-play__term-k">max output</span>: <span className="ui-how-models-play__term-v">512 tokens</span></span><span className="ui-how-models-play__term-n">4,096 for reasoning profiles</span></span>
              <span className="ui-how-models-play__term-l"><span><span className="ui-how-models-play__term-k">time per move</span>: <span className="ui-how-models-play__term-v">45 s</span></span><span className="ui-how-models-play__term-n">120 s for reasoning models and Anthropic models</span></span>
              <span className="ui-how-models-play__term-l"><span><span className="ui-how-models-play__term-k">retries</span>: <span className="ui-how-models-play__term-v">1</span></span><span className="ui-how-models-play__term-n">one corrective retry with the legal list</span></span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
