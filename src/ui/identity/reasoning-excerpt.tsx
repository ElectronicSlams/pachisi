"use client";

import { formatAbsoluteDate, toTimestamp } from "../../lib/dates";
import { Anchor } from "../anchor";
import { Button } from "../button";

export type ReasoningExcerptData = {
  /** The recorded explanation, exactly as the model wrote it. */
  readonly text: string;
  /** The move in plain words, finishing "<model> …": "fires at row 5, column 4. A miss." */
  readonly moveText: string;
  readonly moveNumber: number;
  readonly gameName: string;
  readonly opponentName: string;
  readonly playedAt: string | number;
  /** That step of the match. */
  readonly matchHref: string;
  /** One extra provenance sentence, e.g. "It names its own cards; shown as recorded." */
  readonly remark?: string;
};

export type ReasoningExcerptProps = {
  readonly modelName: string;
  /** Omit when none is available: a sentence says so. */
  readonly excerpt?: ReasoningExcerptData;
  /** Longer text is cut at a word end with "…", and the note says so. */
  readonly maxChars?: number;
  /** Position among the host's chosen excerpts. "Another move" is drawn when `total` is above 1 and `onAnother` is supplied. */
  readonly position?: { readonly index: number; readonly total: number };
  readonly onAnother?: () => void;
  readonly loading?: boolean;
  readonly headingLevel?: 2 | 3;
  readonly className?: string;
};

export function trimExcerpt(text: string, maxChars: number): { readonly text: string; readonly cut: boolean } {
  const clean = text.trim();
  if (clean.length <= maxChars) return { text: clean, cut: false };
  const slice = clean.slice(0, maxChars);
  const lastSpace = slice.lastIndexOf(" ");
  const head = (lastSpace > maxChars * 0.6 ? slice.slice(0, lastSpace) : slice).replace(/[\s,;:.]+$/u, "");
  return { text: `${head}…`, cut: true };
}

export function ReasoningExcerpt({ modelName, excerpt, maxChars = 280, position, onAnother, loading = false, headingLevel = 2, className = "" }: ReasoningExcerptProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const classes = `ui-reasoning-excerpt ${className}`.trim();
  if (loading) {
    return (
      <section className={classes} aria-busy="true" aria-label="Loading an excerpt of its reasoning">
        <div><Heading className="ui-reasoning-excerpt__title">In its own words</Heading></div>
        <div className="ui-reasoning-excerpt__skeleton" aria-hidden="true">
          <span style={{ width: "30%" }} /><span style={{ width: "92%" }} /><span style={{ width: "84%" }} /><span style={{ width: "58%" }} />
        </div>
      </section>
    );
  }
  if (!excerpt) {
    return (
      <section className={`${classes} ui-reasoning-excerpt--empty`}>
        <div><Heading className="ui-reasoning-excerpt__title">In its own words</Heading></div>
        <p className="ui-reasoning-excerpt__none">No reasoning was published for this model’s matches. Matches on the private route publish none.</p>
      </section>
    );
  }
  const { text, cut } = trimExcerpt(excerpt.text, maxChars);
  const timestamp = toTimestamp(excerpt.playedAt);
  const played = formatAbsoluteDate(excerpt.playedAt);
  const note = `${cut ? `The model’s own text, cut at ${maxChars} characters.` : "The model’s own text, in full."}${excerpt.remark ? ` ${excerpt.remark}` : ""}`;
  const several = position !== undefined && position.total > 1 && onAnother !== undefined;
  return (
    <section className={classes}>
      <div>
        <Heading className="ui-reasoning-excerpt__title">In its own words</Heading>
        <p className="ui-reasoning-excerpt__attr">
          Move {excerpt.moveNumber} of {excerpt.gameName} against {excerpt.opponentName}.
          {played ? <> Played <time dateTime={timestamp === null ? undefined : new Date(timestamp).toISOString()}>{played}</time>.</> : null}
          {" "}<Anchor href={excerpt.matchHref}>Watch the match</Anchor>
        </p>
        {several ? (
          <div className="ui-reasoning-excerpt__ctl">
            <Button variant="secondary" size="sm" onClick={onAnother}>Another move</Button>
            <span className="ui-reasoning-excerpt__count mono" aria-live="polite">{position.index + 1} of {position.total}</span>
          </div>
        ) : null}
      </div>
      <figure className="ui-reasoning-excerpt__figure">
        <figcaption className="ui-reasoning-excerpt__move">{modelName} {excerpt.moveText}</figcaption>
        <blockquote className="ui-reasoning-excerpt__quote">{text}</blockquote>
        <p className="ui-reasoning-excerpt__note">{note}</p>
      </figure>
    </section>
  );
}
