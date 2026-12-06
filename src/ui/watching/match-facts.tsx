import type { ReactNode } from "react";
import { Anchor } from "../anchor";

export type MatchFactsProps = {
  readonly gameName: string;
  readonly variant?: string;
  /** When the match finished, already formatted by the host (or a StadiumDate node). */
  readonly played?: ReactNode;
  /** Reasoning coverage counted from the events, when known. */
  readonly coverage?: { readonly withReasoning: number; readonly moves: number };
  /** How reasoning was requested. Shown as "Not stated in this record" when absent. */
  readonly policyLabel?: string | null;
  /** Replay status in words ("Verified replay"). */
  readonly replayStatus?: string;
  /** Every step matches its recorded state hash. */
  readonly verified?: boolean;
  readonly matchId?: string;
  /** Chess continuation: the plies accepted from an earlier run, and that run's link. */
  readonly continuation?: { readonly acceptedPlies: number; readonly sourceHref?: string } | null;
  /** What this game never shows (hands, hole cards, reserves). */
  readonly hiddenNote?: string | null;
  readonly headingLevel?: 2 | 3;
  readonly className?: string;
};

function coverageText(coverage: NonNullable<MatchFactsProps["coverage"]>): string {
  const { withReasoning, moves } = coverage;
  if (moves > 0 && withReasoning >= moves) return `Recorded on every move (${moves} of ${moves})`;
  if (withReasoning === 0) return "None recorded for this match";
  return `Recorded on ${withReasoning} of ${moves} moves`;
}

/** What this record is and is not: variant, when it was played, reasoning held, how it was requested, replay status, id. */
export function MatchFacts({ gameName, variant, played, coverage, policyLabel, replayStatus, verified = false, matchId, continuation, hiddenNote, headingLevel = 2, className = "" }: MatchFactsProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const rows: { readonly key: string; readonly value: ReactNode; readonly mono?: boolean }[] = [];
  rows.push({ key: "Game and variant", value: variant ? `${gameName} · ${variant}` : gameName });
  if (played != null) rows.push({ key: "Played", value: played });
  if (coverage) rows.push({ key: "Reasoning", value: coverageText(coverage) });
  if (continuation) {
    rows.push({
      key: "Continuation",
      value: (
        <>
          Continued after {continuation.acceptedPlies} accepted plies (half-moves). Earlier moves are reconstructed; this run records only new calls.
          {continuation.sourceHref ? <> <Anchor className="ui-match-facts__link" href={continuation.sourceHref}>Open the source match</Anchor></> : null}
        </>
      ),
    });
  }
  rows.push({ key: "How reasoning was requested", value: policyLabel || "Not stated in this record" });
  if (replayStatus) rows.push({ key: "Replay", value: `${replayStatus}${verified ? ". Every step matches its recorded state hash." : ""}` });
  if (matchId) rows.push({ key: "Match id", value: matchId, mono: true });
  if (hiddenNote) rows.push({ key: "What is never shown", value: hiddenNote });
  return (
    <aside aria-label="About this record" className={`ui-match-facts ${className}`.trim()}>
      <Heading>About this record</Heading>
      <dl>
        {rows.map((row) => (
          <div key={row.key}>
            <dt>{row.key}</dt>
            <dd className={row.mono ? "mono" : undefined}>{row.value}</dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}
