import type { ReactNode } from "react";
import type { PlateFigure } from "./types";

/** A participant as the result names them. */
export type ResultParty = {
  readonly name: string;
  /** The game's side word ("White", "Red"). */
  readonly side?: string;
  /** 1-based seat, used when there are more than two seats. */
  readonly seat?: number;
};

/**
 * The recorded result. Every word of the sentence comes from these fields: the component holds
 * no per-game text. `reason` is plain wording mapped by the host from the record ("Checkmate",
 * "Four in a row"); leave it out when the record does not give one.
 */
export type MatchResult =
  | {
      readonly kind: "win";
      readonly winner: ResultParty;
      /** The other participants. One loser gives "A beat B". */
      readonly losers?: readonly ResultParty[];
      readonly reason?: string;
      /** How the headline says it ended ("by checkmate", "with four in a row"). */
      readonly method?: string;
      /** Final score in words ("50 discs to 14"). */
      readonly score?: string;
    }
  | { readonly kind: "draw"; readonly parties: readonly ResultParty[]; readonly reason?: string; readonly score?: string }
  | { readonly kind: "team"; readonly parties: readonly ResultParty[]; readonly score: number | null; readonly max?: number; readonly reason?: string }
  | { readonly kind: "placements"; readonly placements: readonly ResultParty[]; readonly reason?: string }
  | { readonly kind: "deal"; readonly shares: readonly { readonly party: ResultParty; readonly amount: string | number }[]; readonly reason?: string }
  | { readonly kind: "none"; readonly parties?: readonly ResultParty[]; readonly reason?: string; readonly pending?: boolean };

function list(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function sentence(text: string): string {
  const trimmed = text.trim().replace(/[.\s]+$/u, "");
  return trimmed ? `${trimmed}.` : "";
}

function partyWithSeat(party: ResultParty): string {
  return party.seat != null ? `${party.name}, in seat ${party.seat},` : party.name;
}

/**
 * Builds the result sentence. "headline" is the page title form ("A beat B by checkmate");
 * "statement" is the full sentence shown under the final move ("Checkmate. A won as White.").
 */
export function resultSentence(result: MatchResult, form: "headline" | "statement" = "statement"): string {
  const lead = result.reason ? `${sentence(result.reason)} ` : "";
  switch (result.kind) {
    case "win": {
      const losers = result.losers ?? [];
      if (form === "headline") {
        const base = losers.length === 1
          ? `${result.winner.name} beat ${losers[0]?.name ?? ""}`
          : `${result.winner.name} won${result.winner.seat != null ? ` from seat ${result.winner.seat}` : ""}`;
        return `${base}${result.method ? ` ${result.method}` : ""}${result.score ? `, ${result.score}` : ""}`;
      }
      const as = result.winner.side ? ` as ${result.winner.side}` : "";
      const score = result.score ? `, ${result.score}` : "";
      if (!result.reason) return `${partyWithSeat(result.winner)} is recorded as the winner${result.winner.side ? `, playing ${result.winner.side}` : ""}${score}. The record gives no reason for the end.`;
      return `${lead}${result.winner.name} won${as}${score}.`;
    }
    case "draw": {
      const names = list(result.parties.map((party) => party.name));
      if (form === "headline") return `${names} drew${result.score ? `, ${result.score}` : ""}`;
      return `${lead}A draw${names ? ` between ${names}` : ""}${result.score ? `, ${result.score}` : ""}. Neither side won.`;
    }
    case "team": {
      const names = list(result.parties.map((party) => party.name));
      const score = result.score == null ? null : `${result.score}${result.max != null ? ` of ${result.max}` : ""}`;
      if (form === "headline") return score == null ? `${names} played together: team score not yet recorded` : `${names} scored ${score} together`;
      if (score == null) return `${lead}Team score not yet recorded. There is no winner or loser: the score is shared.`;
      return `${lead}Team score ${score}. There is no winner or loser: the score is shared.`;
    }
    case "placements": {
      const first = result.placements[0];
      if (!first) return form === "headline" ? "No placements recorded" : `${lead}No placements recorded.`;
      if (form === "headline") return `${first.name} won${first.seat != null ? ` from seat ${first.seat}` : ""}`;
      const who = partyWithSeat(first);
      const rest = result.placements.slice(1).map((party, index) => `${party.name}${party.seat != null ? ` (seat ${party.seat})` : ""} placed ${ordinal(index + 2)}`);
      return `${lead}${who} is recorded as the winner.${rest.length ? ` ${sentence(list(rest))}` : ""}`;
    }
    case "deal": {
      const names = list(result.shares.map((share) => share.party.name));
      const split = result.shares.map((share) => String(share.amount)).join(" to ");
      if (form === "headline") return `${names} agreed a split of ${split}`;
      return `${lead}The offer was accepted: ${list(result.shares.map((share) => `${share.amount} to ${share.party.name}`))}.`;
    }
    case "none": {
      const names = (result.parties ?? []).map((party) => party.name).join(" v ");
      if (form === "headline") return `${names ? `${names}: ` : ""}${result.pending ? "result not yet recorded" : "no winner recorded"}`;
      if (result.pending) return `${lead}No winner recorded yet. The result has not been published.`;
      return `${lead}No winner recorded.`;
    }
  }
}

function ordinal(n: number): string {
  const words = ["first", "second", "third", "fourth", "fifth", "sixth"];
  return words[n - 1] ?? `${n}th`;
}

export type ResultStatementProps = {
  readonly result: MatchResult;
  /** "statement" is the block under the final move; "headline" is the page title; "inline" is a bare sentence for rows. */
  readonly variant?: "statement" | "headline" | "inline";
  /** Heading level for the headline form. */
  readonly headingLevel?: 1 | 2 | 3;
  /** Small line above the statement. Defaults to "Final result", or "Result" while pending. */
  readonly kicker?: string;
  /** Final figures shown under the statement ("Final 50 discs to 14"). */
  readonly figures?: readonly PlateFigure[];
  /** Follow-on actions under the statement (watch again, play the game). */
  readonly children?: ReactNode;
  readonly className?: string;
};

/** The result in words: who, how it ended, and the final figure where one exists. Text first; colour never carries it alone. */
export function ResultStatement({ result, variant = "statement", headingLevel = 1, kicker, figures, children, className = "" }: ResultStatementProps) {
  if (variant === "headline") {
    const Heading = headingLevel === 1 ? "h1" : headingLevel === 2 ? "h2" : "h3";
    return <Heading className={`ui-result-statement ui-result-statement--headline ${className}`.trim()} data-kind={result.kind}>{resultSentence(result, "headline")}</Heading>;
  }
  if (variant === "inline") {
    return <span className={`ui-result-statement ui-result-statement--inline ${className}`.trim()} data-kind={result.kind}>{resultSentence(result, "statement")}</span>;
  }
  const pending = result.kind === "none" && result.pending === true;
  return (
    <div className={`ui-result-statement ${className}`.trim()} data-kind={result.kind}>
      <div className="ui-result-statement__kicker">{kicker ?? (pending ? "Result" : "Final result")}</div>
      <p className="ui-result-statement__text">{resultSentence(result, "statement")}</p>
      {figures && figures.length && !pending ? (
        <div className="ui-result-statement__figures">
          {figures.map((figure) => <span key={figure.label}>{figure.label} <b>{figure.value}</b></span>)}
        </div>
      ) : null}
      {children ? <div className="ui-result-statement__next">{children}</div> : null}
    </div>
  );
}
