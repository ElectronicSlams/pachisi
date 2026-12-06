import type { ReactNode } from "react";

export type GameRules = {
  readonly aim: string;
  readonly turn: string;
  readonly ends: string;
};

/** The facts ledger. Each field is optional; an absent field draws no line. */
export type GameFacts = {
  readonly players?: string;
  readonly result?: string;
  /** What is hidden and from whom. */
  readonly hidden?: string;
  readonly rulesPlayed?: string;
  readonly longestGame?: string;
  /** A move as a model writes it, shown in mono. */
  readonly moveFormat?: string;
  /** The series unit when a person plays. */
  readonly whenYouPlay?: string;
};

export type RulesDisclosureProps = {
  readonly gameName: string;
  readonly rules: GameRules;
  readonly facts?: GameFacts;
  /** Shown as "If you know the standard game" for variants only. */
  readonly variantNote?: string;
  /** Adds the footnote saying the longest-game figure is still being confirmed. */
  readonly capUnconfirmed?: boolean;
  /** `open` is the game page form; `collapsible` puts the same content in a native disclosure (play page). */
  readonly presentation?: "open" | "collapsible";
  readonly defaultOpen?: boolean;
  readonly headingLevel?: 2 | 3;
  readonly className?: string;
};

const FACT_LABELS: ReadonlyArray<readonly [keyof GameFacts, string]> = [
  ["players", "Players"],
  ["result", "Result"],
  ["hidden", "Hidden"],
  ["rulesPlayed", "Rules played"],
  ["longestGame", "Longest game"],
  ["moveFormat", "A move, as a model writes it"],
  ["whenYouPlay", "When you play"],
];

export function RulesDisclosure({ gameName, rules, facts = {}, variantNote, capUnconfirmed = false, presentation = "open", defaultOpen = false, headingLevel = 2, className = "" }: RulesDisclosureProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const SubHeading = headingLevel === 2 ? "h3" : "h4";
  const title = `How ${gameName} is played here`;
  const factRows = FACT_LABELS.filter(([key]) => Boolean(facts[key]));
  const body: ReactNode = (
    <div className="ui-rules__sheet">
      <div className="ui-rules__main">
        {presentation === "open" ? <Heading className="ui-rules__title">{title}</Heading> : null}
        {variantNote ? <p className="ui-rules__varnote"><b>If you know the standard game:</b> {variantNote}</p> : null}
        <dl className="ui-rules__list">
          <div className="ui-rules__rule"><dt>The aim</dt><dd>{rules.aim}</dd></div>
          <div className="ui-rules__rule"><dt>A turn</dt><dd>{rules.turn}</dd></div>
          <div className="ui-rules__rule"><dt>How it ends</dt><dd>{rules.ends}</dd></div>
        </dl>
      </div>
      {factRows.length > 0 || capUnconfirmed ? (
        <div className="ui-rules__side">
          <SubHeading className="sr-only">Facts</SubHeading>
          {factRows.length > 0 ? (
            <dl className="ui-rules__facts">
              {factRows.map(([key, label]) => (
                <div className="ui-rules__fact" key={key}>
                  <dt>{label}</dt>
                  <dd className={key === "moveFormat" ? "ui-rules__fv ui-rules__fv--mono mono" : "ui-rules__fv"}>{facts[key]}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {capUnconfirmed ? <p className="ui-rules__foot">The longest game is read from the engine’s source and is being confirmed against the release in production.</p> : null}
        </div>
      ) : null}
    </div>
  );
  if (presentation === "collapsible") {
    return (
      <details className={`ui-rules ui-rules--collapsible ${className}`.trim()} open={defaultOpen || undefined}>
        <summary className="ui-rules__summary">{title}</summary>
        {body}
      </details>
    );
  }
  return <section className={`ui-rules ${className}`.trim()}>{body}</section>;
}
