"use client";

import type { MouseEvent, ReactNode } from "react";
import { Anchor } from "../anchor";

/** Real relations only; there is no popularity data, so nothing is trending or ranked. */
export type RecommendationReason =
  | "continuation-source"
  | "rematch"
  | "same-models-other-game"
  | "same-game-other-models"
  | "same-model"
  | "same-provider"
  | "followed"
  | "recent";

export type RecommendedMatch = {
  readonly id: string;
  readonly href: string;
  /** The result sentence or pairing ("GPT-6 Luna beat GPT-4.1 Mini by checkmate"). */
  readonly title: string;
  readonly gameName: string;
  /** When it was played, already formatted (or a StadiumDate node). */
  readonly played: ReactNode;
  /** Short facts on the right ("43 moves · reasoning on every move"). */
  readonly detail?: string;
  /** Watched in this browser. */
  readonly watched?: boolean;
};

export type RecommendationGroup = {
  readonly reason: RecommendationReason;
  /** The relation in words ("A rematch"). */
  readonly title: string;
  /** One line explaining the relation. */
  readonly detail: string;
  readonly matches: readonly RecommendedMatch[];
};

export type RecommendedMatchesProps = {
  readonly groups: readonly RecommendationGroup[];
  /** Loads a match in place. The link still works without it. */
  readonly onChoose?: (id: string) => void;
  /** Replaces the default row, for example with a records-area MatchRow. */
  readonly renderMatch?: (match: RecommendedMatch) => ReactNode;
  /** Shown when nothing is related. */
  readonly emptyText?: ReactNode;
  /** Actions in the empty state (all matches, play the game). */
  readonly emptyActions?: ReactNode;
  readonly maxGroups?: number;
  readonly maxPerGroup?: number;
  readonly headingLevel?: 2 | 3;
  readonly className?: string;
};

/** What to watch next, grouped by the real relation each match has to this one. No match appears twice. */
export function RecommendedMatches({ groups, onChoose, renderMatch, emptyText, emptyActions, maxGroups = 4, maxPerGroup = 3, headingLevel = 2, className = "" }: RecommendedMatchesProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const used = new Set<string>();
  const shown: { readonly group: RecommendationGroup; readonly matches: readonly RecommendedMatch[] }[] = [];
  for (const group of groups) {
    if (shown.length >= maxGroups) break;
    const matches = group.matches.filter((match) => !used.has(match.id)).slice(0, maxPerGroup);
    if (!matches.length) continue;
    for (const match of matches) used.add(match.id);
    shown.push({ group, matches });
  }
  const choose = (id: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (!onChoose || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    onChoose(id);
  };
  return (
    <section aria-label="Watch next" className={`ui-recommended-matches ${className}`.trim()}>
      <div className="ui-recommended-matches__head">
        <div>
          <Heading>Watch next</Heading>
          <p>{shown.length ? "Chosen by what they share with this match. Nothing here is ranked or counted by views." : "Chosen by what a match shares with this one."}</p>
        </div>
      </div>
      {shown.map(({ group, matches }) => (
        <div className="ui-recommended-matches__group" data-reason={group.reason} key={`${group.reason}-${group.title}`}>
          <div className="ui-recommended-matches__why"><b>{group.title}</b>{group.detail}</div>
          <div>
            {matches.map((match) => renderMatch ? <div key={match.id}>{renderMatch(match)}</div> : (
              <Anchor className="ui-recommended-matches__row" href={match.href} key={match.id} onClick={choose(match.id)}>
                <span className="ui-recommended-matches__title">{match.title}</span>
                <span className="ui-recommended-matches__meta"><span className="ui-recommended-matches__game">{match.gameName}</span> · Played {match.played}{match.watched ? " · Watched" : ""}</span>
                {match.detail ? <span className="ui-recommended-matches__detail">{match.detail}</span> : null}
              </Anchor>
            ))}
          </div>
        </div>
      ))}
      {!shown.length ? (
        <div className="ui-recommended-matches__none">
          <p><b>Nothing else to line up yet.</b></p>
          {emptyText ? <p>{emptyText}</p> : <p>No other published match shares a game or a model with this one. New matches appear on the matches page as they are verified.</p>}
          {emptyActions ? <div className="ui-recommended-matches__actions">{emptyActions}</div> : null}
        </div>
      ) : null}
    </section>
  );
}
