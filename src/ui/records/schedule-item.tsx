import type { ReactNode } from "react";
import { Anchor as Link } from "../anchor";

export type ScheduleStatus = "queued" | "scheduled" | "started";

export type ScheduleItemProps = {
  readonly gameName: string;
  readonly gameHref?: string;
  /** Who will play, as a plain phrase. */
  readonly participants: ReactNode;
  /** queued: no planned time. scheduled: a real planned time. started: being played, shown only when it finishes. */
  readonly status: ScheduleStatus;
  /** ISO instant of the planned start. Required for a scheduled item to state a time. */
  readonly plannedAt?: string;
  /** The planned time in the viewer's zone, worded by the host ("Today at 19:30"). */
  readonly plannedLabel?: string;
  readonly className?: string;
};

/** A planned or queued match. Never claims to be in progress before it is, and never counts down. Absent when nothing is scheduled. */
export function ScheduleItem({ gameName, gameHref, participants, status, plannedAt, plannedLabel, className }: ScheduleItemProps) {
  const hasTime = status === "scheduled" && Boolean(plannedLabel);
  return (
    <div className={`ui-match-row ui-schedule-item${className ? ` ${className}` : ""}`} data-variant="home" data-status={status}>
      {hasTime
        ? <time className="ui-match-row__when" dateTime={plannedAt}>Planned {plannedLabel}</time>
        : <span className="ui-match-row__when">{status === "started" ? "Being played" : "Queued, no start time"}</span>}
      {gameHref ? <Link className="ui-match-row__game" href={gameHref}>{gameName}</Link> : <span className="ui-match-row__game">{gameName}</span>}
      <span className="ui-match-row__pair">{participants}</span>
      <span className="ui-match-row__moves" />
      <span className="ui-match-row__note">{status === "started" ? "It appears here when it finishes." : "It will appear in Played lately when it finishes."}</span>
      <span className="ui-match-row__action" />
    </div>
  );
}
