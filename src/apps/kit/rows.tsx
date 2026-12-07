"use client";

import type { ReactNode } from "react";

export type RuledListProps = {
  readonly children: ReactNode;
  /** Accessible name when the list has no visible heading. */
  readonly label?: string;
  /** id of the visible heading that names the list. */
  readonly labelledBy?: string;
};

/** The ruled list: a top rule, then rows. Every list of rows in every app uses it. */
export function RuledList({ children, label, labelledBy }: RuledListProps) {
  return <ul className="app-rows" aria-label={label} aria-labelledby={labelledBy}>{children}</ul>;
}

export type RuledRowProps = {
  /** The main text. Wraps; never truncated. */
  readonly children: ReactNode;
  /** Left slot: an avatar, a move number, a label column. */
  readonly lead?: ReactNode;
  /** Right slot: a value, a count, a switch. Drops under the main text when space runs out. */
  readonly trailing?: ReactNode;
  /** Makes the whole row one control. */
  readonly onPress?: () => void;
  readonly href?: string;
  /** Spoken name of the row control when the visible text is not enough. */
  readonly ariaLabel?: string;
  /** The row the person is on (current move, current theme). */
  readonly current?: boolean;
  /** Cannot be opened. Text keeps full contrast; a struck name is the cue. */
  readonly unavailable?: boolean;
  readonly disabled?: boolean;
  /** Danger rows (sign out is not one; leave and resign are). */
  readonly tone?: "default" | "danger";
  /** "li" inside <RuledList> (default); "div" standalone. */
  readonly element?: "li" | "div";
};

/** The scoresheet row: one rule under it, a 44 px minimum that grows with text, three slots. */
export function RuledRow({ children, lead, trailing, onPress, href, ariaLabel, current = false, unavailable = false, disabled = false, tone = "default", element = "li" }: RuledRowProps) {
  const Element = element;
  const className = `app-row${current ? " app-row--current" : ""}${unavailable ? " app-row--unavailable" : ""}${tone === "danger" ? " app-row--danger" : ""}`;
  const inner = (
    <>
      {lead ? <span className="app-row__lead">{lead}</span> : null}
      <span className="app-row__main">{children}</span>
      {trailing !== undefined && trailing !== null ? <span className="app-row__trailing">{trailing}</span> : null}
    </>
  );
  if (href && !disabled) {
    return <Element className={className}><a className="app-row__control" href={href} aria-label={ariaLabel} aria-current={current ? "true" : undefined}>{inner}</a></Element>;
  }
  if (onPress || disabled) {
    return (
      <Element className={className}>
        <button type="button" className="app-row__control" onClick={onPress} disabled={disabled} aria-label={ariaLabel} aria-current={current ? "true" : undefined}>{inner}</button>
      </Element>
    );
  }
  return <Element className={className}><span className="app-row__control app-row__control--static">{inner}</span></Element>;
}

/** A section header above a ruled list. A title only. */
export function SectionHeader({ children, id, level = 2 }: { readonly children: ReactNode; readonly id?: string; readonly level?: 2 | 3 }) {
  const Heading = level === 2 ? "h2" : "h3";
  return <Heading className="app-section-header" id={id}>{children}</Heading>;
}

/** One line for an empty list or screen: "No games yet." Nothing else. */
export function EmptyLine({ children, action }: { readonly children: string; readonly action?: ReactNode }) {
  return <div className="app-empty"><p role="status">{children}</p>{action}</div>;
}

/** One line for an error, optionally with one control: "No connection." [Try again] */
export function ErrorLine({ children, action }: { readonly children: string; readonly action?: ReactNode }) {
  return <div className="app-error"><p role="alert">{children}</p>{action}</div>;
}
