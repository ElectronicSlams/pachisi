"use client";

import { Button } from "../button";

export type FollowState = "none" | "requested" | "following";

export type FollowControlProps = {
  readonly target: "person" | "model" | "provider";
  /** Name of what is followed, used in accessible names and announcements. */
  readonly targetName: string;
  readonly state: FollowState;
  /** A private profile: following needs the owner's approval. */
  readonly needsRequest?: boolean;
  /** Signed out: the control is a link to sign in that returns here. */
  readonly signInHref?: string;
  readonly pending?: boolean;
  readonly error?: string;
  /** Follow, unfollow or send a request, decided by the host from `state`. */
  readonly onToggle?: () => void;
  /** Withdraw a pending request. "Cancel request" is drawn only in the requested state when supplied. */
  readonly onCancelRequest?: () => void;
  /** The not-following button's weight. Following and requested are always secondary. */
  readonly emphasis?: "primary" | "secondary";
  readonly className?: string;
};

function announcement(state: FollowState, targetName: string): string {
  if (state === "following") return `You follow ${targetName}.`;
  if (state === "requested") return `Request to follow ${targetName} sent.`;
  return "";
}

export function FollowControl({ target, targetName, state, needsRequest = false, signInHref, pending = false, error, onToggle, onCancelRequest, emphasis = "secondary", className = "" }: FollowControlProps) {
  const classes = `ui-follow-control ${className}`.trim();
  if (signInHref) {
    return (
      <span className={classes} data-target={target} data-state="signed-out">
        <Button href={signInHref} variant={emphasis}>{needsRequest ? "Sign in to request" : "Follow"}</Button>
      </span>
    );
  }
  const label = state === "following" ? "Following" : state === "requested" ? "Requested" : needsRequest ? "Request to follow" : "Follow";
  const pressed = state === "following" || state === "requested";
  return (
    <span className={classes} data-target={target} data-state={state}>
      <span className="ui-follow-control__buttons">
        <Button
          variant={pressed ? "secondary" : emphasis}
          aria-pressed={pressed}
          aria-busy={pending || undefined}
          disabled={pending}
          onClick={onToggle}
        >
          {label}
        </Button>
        {state === "requested" && onCancelRequest ? (
          <Button variant="ghost" disabled={pending} onClick={onCancelRequest}>Cancel request</Button>
        ) : null}
      </span>
      <span className="sr-only" aria-live="polite">{pending ? "" : announcement(state, targetName)}</span>
      {error ? <span className="ui-follow-control__error" role="alert">{error}</span> : null}
    </span>
  );
}
