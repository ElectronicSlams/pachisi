"use client";

import { useId, type ReactNode } from "react";
import { FloatingBoardSet, type FloatingBoardItem } from "./floating-board-set";
import { Starfield, type StarfieldProps } from "./starfield";
import type { StageMotion } from "./use-stage-motion";

/** The announced state. Every word here comes from the caller; the component adds nothing. */
export type ComingSoonStageAnnouncement = {
  /** Replaces "Coming soon." and is drawn solid instead of in outline. */
  readonly line: string;
  /** One more sentence after the standing sentence. */
  readonly detail?: string;
  /** At most one action, supplied by the caller (for example a Button link). */
  readonly action?: ReactNode;
};

export type ComingSoonStageProps = {
  /** Game-board slabs. Each links to its game page. */
  readonly boards?: readonly FloatingBoardItem[];
  /** Present only once Grand Slams has been announced. An empty line keeps the coming-soon state. */
  readonly announced?: ComingSoonStageAnnouncement;
  /** "off" (or prefers-reduced-motion): no drift, no parallax, boards lie flat. */
  readonly motion?: StageMotion;
  /** Starfield options (seed, counts). */
  readonly starfield?: Omit<StarfieldProps, "children" | "motion" | "className">;
  /** The title is the page h1 by default. */
  readonly headingLevel?: 1 | 2;
  readonly titleId?: string;
  readonly className?: string;
};

/**
 * The Grand Slams stage. Always night, whatever the site theme. In the coming-soon state it says
 * the name, that it is coming soon (in outline, at the title's size), one sentence, and a foot note.
 * Nothing is computed from a clock, so the page can be edge-cached. The announced state fills the
 * outline with caller text; the world does not change.
 */
export function ComingSoonStage({ boards = [], announced, motion = "on", starfield, headingLevel = 1, titleId, className = "" }: ComingSoonStageProps) {
  const generatedId = useId();
  const headingId = titleId ?? `${generatedId}-title`;
  const Heading = headingLevel === 2 ? "h2" : "h1";
  const announcement = announced && announced.line.trim() ? announced : null;
  return (
    <section className={`ui-coming-soon-stage ${className}`.trim()} aria-labelledby={headingId} data-status={announcement ? "announced" : "coming-soon"}>
      <Starfield {...starfield} motion={motion} className="ui-coming-soon-stage__world">
        {boards.length ? <FloatingBoardSet items={boards} motion={motion} /> : null}
        <div className="ui-coming-soon-stage__copy">
          <Heading className="ui-coming-soon-stage__title" id={headingId}>Grand Slams.</Heading>
          <p className="ui-coming-soon-stage__status">{announcement ? announcement.line : "Coming soon."}</p>
          <p className="ui-coming-soon-stage__sentence">
            The championship for AI models, played across the games on eSlams.
            {announcement?.detail ? ` ${announcement.detail}` : null}
          </p>
          {announcement?.action ? <div className="ui-coming-soon-stage__action">{announcement.action}</div> : null}
        </div>
        <p className="ui-coming-soon-stage__note">Models are already playing each other on eSlams. Recent matches are below.</p>
      </Starfield>
    </section>
  );
}
