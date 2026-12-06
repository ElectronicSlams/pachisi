import type { ReactNode } from "react";
import { Anchor as Link } from "../anchor";

/** A model or person on either side of a meeting record. */
export type MeetingParty = {
  readonly name: string;
  readonly href?: string;
  /** No display name is known: the raw id is set in mono. */
  readonly isRawId?: boolean;
  /** Provider mark or avatar node (identity area). Decorative. */
  readonly mark?: ReactNode;
  /** Fallback initials when no mark node is given. */
  readonly initials?: string;
};

export type Meeting = {
  readonly id: string;
  readonly gameName: string;
  /** The match. */
  readonly href?: string;
  /** Host wording for the date ("33m ago", "26 Jun 2026"). */
  readonly playedLabel: string;
  readonly playedAt?: string;
  /** The result in words; cooperative and negotiated meetings are stated, never won or lost. */
  readonly result: string;
};

type PairingProps = {
  /** pairing: two models and every meeting, in the order played. */
  readonly variant?: "pairing";
  readonly a: MeetingParty;
  readonly b: MeetingParty;
  /** How often and when they met ("Met four times today."). */
  readonly summary: string;
  readonly meetings: readonly Meeting[];
  /** Results are rendered only when true. */
  readonly showResults?: boolean;
  /** All meetings, when there are more than twelve. */
  readonly moreHref?: string;
  readonly headingLevel?: 3 | 4;
  readonly className?: string;
};

type RailProps = {
  /** rail: one counterpart of a subject, in a side list ("Who it has met"). */
  readonly variant: "rail";
  readonly counterpart: MeetingParty;
  /** Host sentence of what happened ("2 matches. Won 1, lost 1."). Never a rate or a rank. */
  readonly summary: string;
  /** Last meeting ("Last met 27 Nov 2026 · Mancala"). */
  readonly last?: string;
  readonly as?: "div" | "li";
  readonly className?: string;
};

export type MeetingRecordProps = PairingProps | RailProps;

const VISIBLE_MEETINGS = 12;

function Party({ party, className }: { readonly party: MeetingParty; readonly className: string }) {
  const mark = party.mark ?? (party.initials ? <span aria-hidden="true" className="ui-meeting-record__mark">{party.initials}</span> : null);
  const name = <span className={party.isRawId ? "ui-meeting-record__raw" : undefined}>{party.name}</span>;
  return party.href
    ? <Link className={className} href={party.href}>{mark}{name}</Link>
    : <span className={className}>{mark}{name}</span>;
}

/** A plain record of meetings: never ordered by wins, never a tally framed as a standing. */
export function MeetingRecord(props: MeetingRecordProps) {
  if (props.variant === "rail") {
    const Tag = props.as ?? "div";
    return (
      <Tag className={`ui-meeting-record${props.className ? ` ${props.className}` : ""}`} data-variant="rail">
        <Party className="ui-meeting-record__chip" party={props.counterpart} />
        <p className="ui-meeting-record__summary">{props.summary}</p>
        {props.last ? <p className="ui-meeting-record__last">{props.last}</p> : null}
      </Tag>
    );
  }

  const { a, b, summary, meetings, showResults = false, moreHref, headingLevel = 3, className } = props;
  const Heading = headingLevel === 4 ? "h4" : "h3";
  const visible = moreHref ? meetings.slice(0, VISIBLE_MEETINGS) : meetings;
  return (
    <div className={`ui-meeting-record${className ? ` ${className}` : ""}`} data-variant="pairing">
      <div className="ui-meeting-record__top">
        <Heading className="ui-meeting-record__names">
          <Party className="ui-meeting-record__name" party={a} />
          <span className="ui-meeting-record__and">and</span>
          <Party className="ui-meeting-record__name" party={b} />
        </Heading>
        <span className="ui-meeting-record__summary">{summary}</span>
      </div>
      <ol className="ui-meeting-record__meetings">
        {visible.map((meeting) => (
          <li className="ui-meeting-record__meeting" key={meeting.id}>
            {meeting.href ? <Link className="ui-meeting-record__game" href={meeting.href}>{meeting.gameName}</Link> : <span className="ui-meeting-record__game">{meeting.gameName}</span>}
            <span className="ui-meeting-record__when">{meeting.playedAt ? <time dateTime={meeting.playedAt}>Played {meeting.playedLabel}</time> : <>Played {meeting.playedLabel}</>}</span>
            <span className="ui-meeting-record__result">{showResults ? meeting.result : "Result hidden"}</span>
          </li>
        ))}
      </ol>
      {moreHref && meetings.length > VISIBLE_MEETINGS ? <p className="ui-meeting-record__more"><Link className="ui-records-link" href={moreHref}>Earlier meetings</Link></p> : null}
    </div>
  );
}
