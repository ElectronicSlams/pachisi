"use client";

import { useState } from "react";
import { MoveLabel } from "./move-label";
import { SideMarkGlyph } from "./participant-plate";
import { participantLabel, type ReplayEntry, type WatchParticipant } from "./types";

export type ReasoningTranscriptProps = {
  readonly participants: readonly WatchParticipant[];
  readonly entries: readonly ReplayEntry[];
  /** The step the board is on. Entries after it are never rendered unless the reader reveals the whole match. */
  readonly step: number;
  /** Choosing an entry seeks the board to that step. */
  readonly onSeek?: (step: number) => void;
  /** Controlled follow filter: a participant key, or null for everyone. */
  readonly follow?: string | null;
  readonly onFollowChange?: (key: string | null) => void;
  /** Controlled "reveal the whole match". Only ever set by the reader's own choice. */
  readonly revealAll?: boolean;
  readonly onRevealAllChange?: (revealAll: boolean) => void;
  /** Rows shown before "Show all". */
  readonly limit?: number;
  /** Heading level of the section title. */
  readonly headingLevel?: 2 | 3;
  /** Hide the follow control (for example a single-seat history). */
  readonly showFollow?: boolean;
  readonly className?: string;
};

function coverageSub(entries: readonly ReplayEntry[]): string {
  const total = entries.length;
  const covered = entries.filter((entry) => entry.reasoning).length;
  if (total > 0 && covered === total) return "Each model’s own explanation, recorded with the move and shown as written.";
  if (covered === 0) return "No reasoning was recorded for this match. The moves are listed as played.";
  let carried = 0;
  for (const entry of entries) { if (entry.reconstructed) carried = Math.max(carried, entry.step); }
  return `Reasoning was recorded on ${covered} of ${total} moves.${carried ? ` Moves 1 to ${carried} were carried over from an earlier run without it.` : ""}`;
}

/** The models' own explanations attributed to model and move, in lanes: one column per participant. */
export function ReasoningTranscript({
  participants,
  entries,
  step,
  onSeek,
  follow: followProp,
  onFollowChange,
  revealAll: revealProp,
  onRevealAllChange,
  limit = 8,
  headingLevel = 2,
  showFollow = true,
  className = "",
}: ReasoningTranscriptProps) {
  const [followInner, setFollowInner] = useState<string | null>(null);
  const [revealInner, setRevealInner] = useState(false);
  const [oldestFirst, setOldestFirst] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const follow = followProp !== undefined ? followProp : followInner;
  const revealAll = revealProp !== undefined ? revealProp : revealInner;
  const setFollow = (key: string | null) => { if (followProp === undefined) setFollowInner(key); onFollowChange?.(key); };
  const setReveal = (value: boolean) => { if (revealProp === undefined) setRevealInner(value); onRevealAllChange?.(value); };

  const total = entries.length;
  const current = Math.max(0, Math.min(total, step));
  const final = total > 0 && current === total;
  const upto = revealAll ? total : current;
  const Heading = headingLevel === 2 ? "h2" : "h3";

  // Follow one model: every seat that model holds keeps its lane (four-seat matches can give one model two seats).
  const followKnown = follow != null && participants.some((participant) => participant.key === follow);
  const activeFollow = followKnown ? follow : null;
  const lanes = participants.map((_, index) => index).filter((index) => activeFollow == null || participants[index]?.key === activeFollow);
  let rows = entries.filter((entry) => entry.step <= upto).filter((entry) => activeFollow == null || participants[entry.actor]?.key === activeFollow);
  const shownCount = rows.length;
  if (!oldestFirst) rows = [...rows].reverse();
  if (!expanded) rows = rows.slice(0, limit);

  const options: { readonly key: string | null; readonly label: string }[] = [{ key: null, label: "Everyone" }];
  for (const participant of participants) {
    if (!options.some((option) => option.key === participant.key)) options.push({ key: participant.key, label: participant.name });
  }

  return (
    <section aria-label="Transcript" className={`ui-reasoning-transcript ${className}`.trim()}>
      <div className="ui-reasoning-transcript__head">
        <div>
          <Heading>{revealAll || final ? "The whole match" : "The match so far"}</Heading>
          <p>{coverageSub(entries)}</p>
        </div>
        {showFollow && options.length > 2 ? (
          <div aria-label="Whose moves to show" className="ui-reasoning-transcript__follow" role="group">
            {options.map((option) => {
              const on = option.key === activeFollow;
              return <button aria-pressed={on} className={on ? "is-on" : undefined} key={option.key ?? "everyone"} onClick={() => setFollow(option.key)} type="button">{option.label}</button>;
            })}
          </div>
        ) : null}
      </div>
      {upto === 0 ? <p className="ui-reasoning-transcript__empty">Nothing yet. Each move is added here, with its reasoning, when the board reaches it.</p> : null}
      {rows.length ? (
        <div className="ui-reasoning-transcript__lanes" data-lanes={lanes.length} style={{ ["--ui-lanes" as string]: lanes.length }}>
          <div aria-hidden="true" className="ui-reasoning-transcript__lane-head" />
          {lanes.map((index) => {
            const participant = participants[index];
            if (!participant) return null;
            return (
              <div className="ui-reasoning-transcript__lane-head" key={`h${index}`}>
                <span className="ui-reasoning-transcript__lane-id">
                  <SideMarkGlyph mark={participant.mark} />
                  <span className={`ui-reasoning-transcript__lane-name${participant.raw ? " is-raw" : ""}`}>{participantLabel(participant, participants)}</span>
                  <span className="ui-reasoning-transcript__lane-side">{participant.sideName}</span>
                </span>
              </div>
            );
          })}
          {rows.map((entry) => {
            const isCurrent = entry.step === current;
            const ahead = entry.step > current;
            const actor = participants[entry.actor];
            return (
              <div className={`ui-reasoning-transcript__row${isCurrent ? " is-current" : ""}${ahead ? " is-ahead" : ""}`} key={entry.step}>
                <div className="ui-reasoning-transcript__num">{entry.step}</div>
                {lanes.map((index) => {
                  if (entry.actor !== index || !actor) return <div className="ui-reasoning-transcript__cell is-empty" key={index} />;
                  return (
                    <div className="ui-reasoning-transcript__cell" key={index}>
                      <button aria-current={isCurrent ? "step" : undefined} className="ui-reasoning-transcript__entry" onClick={() => onSeek?.(entry.step)} type="button">
                        <span className="ui-reasoning-transcript__who"><SideMarkGlyph mark={actor.mark} />{participantLabel(actor, participants)}</span>
                        <MoveLabel className="ui-reasoning-transcript__label" currentStep={current} entry={entry} />
                        <span className={`ui-reasoning-transcript__text${entry.reasoning ? "" : " is-none"}`}>{entry.reasoning ?? "No reasoning recorded"}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      ) : null}
      <div className="ui-reasoning-transcript__foot">
        {!expanded && shownCount > limit ? (
          <button className="btn btn-secondary btn-sm" onClick={() => setExpanded(true)} type="button">Show all {shownCount} moves{revealAll || final ? "" : " so far"}</button>
        ) : null}
        {!revealAll && !final && total > 0 ? (
          <button className="btn btn-ghost btn-sm" onClick={() => setReveal(true)} type="button">Reveal the {total - current} {total - current === 1 ? "move" : "moves"} still to come</button>
        ) : null}
        {rows.length ? (
          <button aria-pressed={oldestFirst} className="btn btn-ghost btn-sm ui-reasoning-transcript__order" onClick={() => setOldestFirst(!oldestFirst)} type="button">
            {oldestFirst ? "Oldest first. Show latest first" : "Latest first. Show oldest first"}
          </button>
        ) : null}
      </div>
    </section>
  );
}
