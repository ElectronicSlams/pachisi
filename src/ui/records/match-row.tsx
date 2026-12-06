"use client";

import type { ReactNode } from "react";
import { Anchor as Link } from "../anchor";
import { formatStadiumDate } from "../../lib/dates";

/** How the subject of a ledger or log row came out of the match. Drives the small outcome mark only; the words carry the meaning. */
export type MatchOutcome = "win" | "loss" | "draw" | "team" | "split" | "done";

/** The other side of a ledger or log row: a model (display name or raw id), a person, or several seats. */
export type MatchCounterpart = {
  readonly name: string;
  /** Model or profile page. Omitted when the counterpart has no page. */
  readonly href?: string;
  /** The name is a raw model id (no display name known); set in mono so it reads as an identifier. */
  readonly isRawId?: boolean;
  /** Several opponents named in one phrase ("Gemini 2.5 Flash, GPT-4.1 Mini and Grok 4.20"). */
  readonly several?: boolean;
  /** A provider mark node (identity area). Decorative: the name is always printed beside it. */
  readonly mark?: ReactNode;
  /** Fallback provider initials when no mark node is supplied. */
  readonly initials?: string;
};

export type MatchReasoningCoverage = { readonly withReasoning: number; readonly moves: number };

/** One finished match. Every field is host data; the row never invents a result, count or date. */
export type MatchRowData = {
  readonly id: string;
  /** Where the replay opens. Omit when no replay was kept. */
  readonly href?: string;
  readonly gameName: string;
  readonly gameHref?: string;
  /** When the match finished. */
  readonly playedAt: string | number;
  /** Host wording for the date ("6m ago", "2 Dec"). Defaults to the Stadium date grammar. */
  readonly playedLabel?: string;
  /** Who played, as a plain phrase ("GPT-6 Luna v GPT-4.1 Mini"). Keep it free of links: the row may wrap it in one. */
  readonly participants?: ReactNode;
  readonly moves?: number;
  readonly reasoning?: MatchReasoningCoverage;
  /** What happens without giving the result away ("A 43 move game of chess"). Home variant only. */
  readonly teaser?: string;
  /** The result in words ("GPT-6 Luna won by checkmate"). */
  readonly result?: string;
  readonly outcome?: MatchOutcome;
  /** Ledger and log: the verb or preposition before the counterpart ("Lost to", "against", "with"). */
  readonly relation?: string;
  readonly counterpart?: MatchCounterpart;
  /** Words after the counterpart (" at a four-seat table"). */
  readonly relationTail?: string;
  /** Ledger: how it ended. Log: the side and length ("Played White · 43 moves"). */
  readonly detail?: string;
  /** Fact line. Defaults to moves and reasoning coverage. */
  readonly facts?: string;
};

export type MatchRowVariant = "home" | "archive" | "ledger" | "log";

export type MatchRowProps = {
  readonly match: MatchRowData;
  /**
   * home: day-grouped row with a hidden-by-default result.
   * archive: the result sentence is the headline; the whole row links to the replay.
   * ledger: one model's record, the result as a sentence about that model.
   * log: a person's month-grouped played games, with optional audience and owner actions.
   */
  readonly variant?: MatchRowVariant;
  /** Home variant: the result is only rendered when this is true. */
  readonly showResults?: boolean;
  /** Clock for the default date wording, so server and browser agree. */
  readonly now?: number;
  /** Home variant: this match is the one on the featured board. */
  readonly staged?: boolean;
  /** Home variant: put this match on the featured board instead of leaving the page. */
  readonly onWatchHere?: () => void;
  /** Log variant: who can see this game (an AudienceControl from the playing area, or plain words). */
  readonly audience?: ReactNode;
  /** Log variant: owner actions such as Share (playing area). */
  readonly actions?: ReactNode;
  readonly className?: string;
};

export function matchFacts(match: MatchRowData): string {
  if (match.facts) return match.facts;
  const parts: string[] = [];
  if (match.moves !== undefined) parts.push(`${match.moves} ${match.moves === 1 ? "move" : "moves"}`);
  const coverage = match.reasoning;
  if (coverage) {
    if (coverage.moves > 0 && coverage.withReasoning >= coverage.moves) parts.push("reasoning on every move");
    else if (coverage.withReasoning <= 0) parts.push("no reasoning recorded");
    else parts.push(`reasoning on ${coverage.withReasoning} of ${coverage.moves}`);
  }
  return parts.join(" · ");
}

function playedDate(match: MatchRowData, now: number | undefined) {
  const formatted = formatStadiumDate(match.playedAt, now);
  return {
    label: match.playedLabel ?? formatted?.label ?? "",
    iso: formatted?.iso,
    absolute: formatted?.absolute,
  };
}

function Counterpart({ counterpart }: { readonly counterpart: MatchCounterpart }) {
  const cls = `ui-match-row__counterpart${counterpart.isRawId ? " ui-match-row__counterpart--raw" : ""}${counterpart.several ? " ui-match-row__counterpart--several" : ""}`;
  const mark = counterpart.mark ?? (counterpart.initials ? <span aria-hidden="true" className="ui-match-row__mark">{counterpart.initials}</span> : null);
  const body = <>{mark}{counterpart.name}</>;
  return counterpart.href ? <Link className={cls} href={counterpart.href}>{body}</Link> : <span className={cls}>{body}</span>;
}

export function MatchRow({ match, variant = "home", showResults = false, now, staged = false, onWatchHere, audience, actions, className }: MatchRowProps) {
  const date = playedDate(match, now);
  const base = `ui-match-row${className ? ` ${className}` : ""}`;
  const facts = matchFacts(match);

  if (variant === "archive") {
    const inner = (
      <>
        <span className="ui-match-row__headline">{match.result}</span>
        <span className="ui-match-row__meta"><span className="ui-match-row__game">{match.gameName}</span>{match.participants ? <> · {match.participants}</> : null}</span>
        {facts ? <span className="ui-match-row__facts">{facts}</span> : null}
      </>
    );
    return match.href
      ? <Link className={base} data-variant="archive" href={match.href}>{inner}</Link>
      : <div className={base} data-variant="archive">{inner}</div>;
  }

  if (variant === "ledger") {
    const name = match.counterpart?.name;
    return (
      <article className={base} data-variant="ledger" data-outcome={match.outcome}>
        <div className="ui-match-row__game">{match.gameName}</div>
        <div>
          <p className="ui-match-row__line">
            {match.outcome ? <span aria-hidden="true" className="ui-match-row__outcome" data-outcome={match.outcome} /> : null}
            {match.counterpart
              ? <><strong>{match.relation}</strong> <Counterpart counterpart={match.counterpart} />{match.relationTail}</>
              : <strong>{match.result}</strong>}
          </p>
          {match.detail ? <p className="ui-match-row__detail">{match.detail}</p> : null}
          {facts ? <p className="ui-match-row__facts">{facts}</p> : null}
        </div>
        {match.href ? (
          <Link className="ui-match-row__watch" href={match.href}>
            Watch<span className="sr-only"> {match.gameName}{name ? ` against ${name}` : ""}{date.label ? `, played ${date.label}` : ""}</span>
          </Link>
        ) : null}
      </article>
    );
  }

  if (variant === "log") {
    const what = `${match.gameName}${match.counterpart ? ` ${match.relation ?? "against"} ${match.counterpart.name}` : ""}${date.absolute ? `, played ${date.absolute}` : ""}`;
    return (
      <article className={base} data-variant="log" data-audience={audience ? "shown" : undefined}>
        <time className="ui-match-row__when" dateTime={date.iso} title={date.absolute ? `Played ${date.absolute}` : undefined}>{date.label}</time>
        <div className="ui-match-row__what">
          <span className="ui-match-row__game">{match.gameName}</span>
          {match.counterpart ? <> {match.relation ?? "against"} <Counterpart counterpart={match.counterpart} /></> : null}
          {match.detail ? <span className="ui-match-row__detail">{match.detail}</span> : null}
        </div>
        <div className="ui-match-row__result" data-outcome={match.outcome}>{match.result}</div>
        {audience ? <div className="ui-match-row__audience">{audience}</div> : null}
        <div className="ui-match-row__actions">
          {match.href
            ? <Link aria-label={`Watch replay: ${what}`} className="ui-records-link" href={match.href}>Watch replay</Link>
            : <span className="ui-match-row__none">No replay kept</span>}
          {actions}
        </div>
      </article>
    );
  }

  const note = showResults ? match.result : match.teaser ?? "Result hidden";
  return (
    <div className={base} data-variant="home">
      <time className="ui-match-row__when" dateTime={date.iso}>Played {date.label}</time>
      {match.gameHref ? <Link className="ui-match-row__game" href={match.gameHref}>{match.gameName}</Link> : <span className="ui-match-row__game">{match.gameName}</span>}
      {match.href ? <Link className="ui-match-row__pair" href={match.href}>{match.participants}</Link> : <span className="ui-match-row__pair">{match.participants}</span>}
      <span className="ui-match-row__moves">{match.moves !== undefined ? `${match.moves} ${match.moves === 1 ? "move" : "moves"}` : null}</span>
      <span className="ui-match-row__note">{note}</span>
      <span className="ui-match-row__action">
        {staged
          ? <span className="ui-match-row__staged">On the board above</span>
          : onWatchHere
            ? <button className="ui-records-button" type="button" onClick={onWatchHere}>Watch here</button>
            : match.href ? <Link className="ui-records-link" href={match.href}>Watch</Link> : null}
      </span>
    </div>
  );
}
