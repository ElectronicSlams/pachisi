"use client";

import type { CSSProperties, ReactNode } from "react";
import { AppButton, ActionRow } from "./shell";

export type NameBarProps = {
  /** Display name: "You" for the person, the model's display name otherwise. */
  readonly name: string;
  /** An avatar, if the game shows one. */
  readonly avatar?: ReactNode;
  /** It is this side's move. Shown as a coloured mark after the name, and spoken. */
  readonly toMove?: boolean;
  /** Words of the mark. Default "to move". */
  readonly toMoveLabel?: string;
  /** One short fact: the side or colour ("White"), a chip count, a score. */
  readonly fact?: ReactNode;
  /** Game-specific slot under the name: captured pieces, prisoners, a series score. */
  readonly detail?: ReactNode;
  /** The side has left the game or folded: name dims, text keeps contrast. */
  readonly out?: boolean;
  /** Slot at the end of the bar, such as a score or a chip count. Drops under the name when space runs out. */
  readonly end?: ReactNode;
};

/** One side's bar beside the board. Two of them sit in <PlayArea>, which moves them with the board. */
export function NameBar({ name, avatar, toMove = false, toMoveLabel = "to move", fact, detail, out = false, end, position }: NameBarProps & { readonly position?: "top" | "bottom" }) {
  return (
    <div className={`app-name-bar${toMove ? " app-name-bar--to-move" : ""}${out ? " app-name-bar--out" : ""}${end ? " app-name-bar--has-end" : ""}`} data-position={position}>
      {avatar ? <span className="app-name-bar__avatar">{avatar}</span> : null}
      <div className="app-name-bar__text">
        <p className="app-name-bar__name">
          <span>{name}</span>
          {toMove ? <span className="app-name-bar__mark"> {toMoveLabel}</span> : null}
          {fact ? <span className="app-name-bar__fact">{fact}</span> : null}
        </p>
        {detail ? <div className="app-name-bar__detail">{detail}</div> : null}
      </div>
      {end ? <div className="app-name-bar__end">{end}</div> : null}
    </div>
  );
}

export type PlayAreaProps = {
  readonly board: ReactNode;
  /** The person's side. At the bottom unless flipped. */
  readonly near: NameBarProps;
  /** The opponent's side. At the top unless flipped. */
  readonly far: NameBarProps;
  /** The board is turned round: the name bars swap with it. */
  readonly flipped?: boolean;
  /**
   * Small-screen layout (inside <AppShell fit>): the board takes only the height left after the bars,
   * the status and the footer, and shrinks rather than pushing them off screen. Default false.
   */
  readonly fit?: boolean;
  /** Width over height of the board or surface, for `fit`. Default 1 (square). */
  readonly ratio?: number;
};

/** Board plus the two name bars, which always move with the board's orientation. */
export function PlayArea({ board, near, far, flipped = false, fit = false, ratio = 1 }: PlayAreaProps) {
  const top = flipped ? near : far;
  const bottom = flipped ? far : near;
  return (
    <div className={`app-play-area${fit ? " app-play-area--fit" : ""}`} data-flipped={flipped ? "true" : "false"}>
      <NameBar {...top} position="top" />
      {fit ? <FitSurface ratio={ratio}>{board}</FitSurface> : <div className="app-play-area__board">{board}</div>}
      <NameBar {...bottom} position="bottom" />
    </div>
  );
}

export type FitSurfaceProps = {
  /** The board or surface. It should fill its box's width (width: 100%) and keep its own aspect ratio. */
  readonly children: ReactNode;
  /** Width over height. Default 1 (square). */
  readonly ratio?: number;
  /** Smallest height the surface may shrink to, in any CSS length. Default 5.5rem. */
  readonly min?: string;
  readonly className?: string;
};

/**
 * A board or surface that takes the height left in an <AppShell fit> body and no more: full width when
 * there is room, smaller (centred) when the bars, status, step header or words need the space.
 */
export function FitSurface({ children, ratio = 1, min, className }: FitSurfaceProps) {
  const style = { "--app-surface-ratio": String(ratio), ...(min ? { "--app-surface-min": min } : {}) } as CSSProperties;
  return (
    <div className={`app-fit${className ? ` ${className}` : ""}`} style={style}>
      <div className="app-fit__box">{children}</div>
    </div>
  );
}

export type CapturedTrayProps = {
  /** The captured items, drawn by the game (pieces, stones). Each should be decorative. */
  readonly items: readonly ReactNode[];
  /** Colour of the captured items: picks the ground token that keeps them readable on the paper. */
  readonly colour: "light" | "dark";
  /** Spoken summary: "Captured: two pawns and a knight". */
  readonly label: string;
  /** A short figure after the items: "+3". */
  readonly figure?: string;
  /** md: the default. sm: smaller items, for a name bar that also carries a score or several trays. */
  readonly size?: "md" | "sm";
};

/** Captured items on the theme's captured ground, for a name bar's detail slot. Wraps onto more lines when long. */
export function CapturedTray({ items, colour, label, figure, size = "md" }: CapturedTrayProps) {
  return (
    <span className={`app-captured${size === "sm" ? " app-captured--sm" : ""}`} role="img" aria-label={label}>
      {items.length ? <span className={`app-captured__items app-captured__items--${colour}`}>{items}</span> : null}
      {figure ? <span className="app-captured__figure" aria-hidden="true">{figure}</span> : null}
    </span>
  );
}

export type StatusLineProps = {
  /** The changing fact: "Your move.", "Check.", "to move." after `who`. */
  readonly primary: string;
  /**
   * A model's name leading the fact ("Atlas 2" before "is thinking."). It gives way first: on a narrow line it
   * ends in an ellipsis so the fact after it and the seconds stay visible. Spoken whole.
   */
  readonly who?: string;
  /** A second fact: "Atlas 2 played Nf3.", "14 seconds". Never an instruction. */
  readonly secondary?: ReactNode;
  readonly tone?: "default" | "alert";
};

/** The status under the board. Two lines at most; a leading name gives way before the fact. Announced politely. */
export function StatusLine({ primary, who, secondary, tone = "default" }: StatusLineProps) {
  return (
    <div className={`app-status${tone === "alert" ? " app-status--alert" : ""}`} aria-live="polite" aria-atomic="true">
      <p className="app-status__primary">{who ? <><span className="app-status__who">{who}</span>{" "}</> : null}{primary}</p>
      {secondary ? <p className="app-status__secondary">{secondary}</p> : null}
    </div>
  );
}

/** "1 second", "14 seconds". The default wording of seconds waited. */
export function secondsText(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return whole === 1 ? "1 second" : `${whole} seconds`;
}

export type WaitIndicatorProps = {
  /** Seconds this wait has lasted, measured by the app. */
  readonly seconds: number;
  readonly format?: (seconds: number) => string;
};

/** Seconds waited as a plain number. Not announced every second. */
export function WaitIndicator({ seconds, format = secondsText }: WaitIndicatorProps) {
  return (
    <span className="app-wait" role="timer" aria-live="off">
      <span className="app-wait__dot app-pending" aria-hidden="true" />
      <span className="app-wait__seconds">{format(seconds)}</span>
    </span>
  );
}

export type WaitChoiceProps = {
  /** "keep-or-leave" after the first long wait; "keep-or-claim" when the win may be claimed. */
  readonly stage: "keep-or-leave" | "keep-or-claim";
  /** False in games with no claim (Hold'em): "keep-or-claim" then falls back to "keep-or-leave". */
  readonly claimAvailable?: boolean;
  readonly onKeepWaiting: () => void;
  readonly onLeave: () => void;
  readonly onClaim?: () => void;
  readonly labels?: { readonly keepWaiting?: string; readonly leave?: string; readonly claim?: string };
  readonly busy?: boolean;
  /** Both buttons on one tight row, for the footer of an <AppShell fit> screen. Default false. */
  readonly compact?: boolean;
};

/** The two controls a long wait ends in. A wait never ends in nothing. */
export function WaitChoice({ stage, claimAvailable = true, onKeepWaiting, onLeave, onClaim, labels = {}, busy = false, compact = false }: WaitChoiceProps) {
  const keep = labels.keepWaiting ?? "Keep waiting";
  const claiming = stage === "keep-or-claim" && claimAvailable && onClaim;
  if (claiming) {
    return (
      <ActionRow compact={compact}>
        <AppButton variant="secondary" size="sm" grow disabled={busy} onPress={() => onKeepWaiting()}>{keep}</AppButton>
        <AppButton size="sm" grow busy={busy} onPress={() => onClaim()}>{labels.claim ?? "Claim the win"}</AppButton>
      </ActionRow>
    );
  }
  return (
    <ActionRow compact={compact}>
      <AppButton variant="secondary" size="sm" grow disabled={busy} onPress={() => onLeave()}>{labels.leave ?? "Leave for now"}</AppButton>
      <AppButton size="sm" grow disabled={busy} onPress={() => onKeepWaiting()}>{keep}</AppButton>
    </ActionRow>
  );
}

export type WakingStateProps = {
  /** "waking": the server is starting. "joined": the opponent is in. "failed": the game did not start. */
  readonly phase: "waking" | "joined" | "failed";
  /** The fact: "Starting the game.", "Atlas 2 is in.", "The game did not start." */
  readonly title: string;
  /** Seconds since "Play <Game>", while waking. */
  readonly seconds?: number;
  /** A line from the server, shown verbatim. */
  readonly serverLine?: string;
  /** Controls: on failure, "Try again" and "Read your last game". */
  readonly actions?: ReactNode;
};

/** The wait between "Play <Game>" and the first position. */
export function WakingState({ phase, title, seconds, serverLine, actions }: WakingStateProps) {
  return (
    <div className={`app-waking app-waking--${phase}`}>
      <p className="app-waking__title" role={phase === "failed" ? "alert" : "status"}>{title}</p>
      {phase === "waking" && seconds !== undefined ? <WaitIndicator seconds={seconds} /> : null}
      {serverLine ? <p className="app-server-line">{serverLine}</p> : null}
      {actions ? <div className="app-waking__actions">{actions}</div> : null}
    </div>
  );
}

export type OfflineRibbonProps = {
  /** One line: "No connection." or the server's own line, verbatim. */
  readonly children: string;
  /** One control: "Try again". */
  readonly action?: ReactNode;
};

/** A ribbon across the top of the screen while offline, reconnecting or signed out. */
export function OfflineRibbon({ children, action }: OfflineRibbonProps) {
  return (
    <div className="app-ribbon" role="status">
      <p>{children}</p>
      {action}
    </div>
  );
}
