"use client";
import type { ReactNode } from "react";
import { Anchor } from "../anchor";
import { Button } from "../button";
import { Icon } from "../icon";
import type { Audience, PlayModel } from "./format";
import { PlayingMark } from "./playing-mark";

export type PlaySetupStatus = "ready" | "loading-roster" | "checking" | "starting";

export type PlaySetupFact = { readonly term: string; readonly detail: ReactNode };

export type PlaySetupProps = {
  /** Game display name; the start button reads "Play <gameName>". */
  readonly gameName: string;
  /** The game's own word for the person's side ("White", "Seat 1", "You lead"). */
  readonly sideLabel: string;
  /** Accessible name for the side word. Defaults to "Your side: <side>. Change side". */
  readonly sideAriaLabel?: string;
  /** The opponent. Null while the roster loads: the slot never shows a raw id. */
  readonly model: PlayModel | null;
  /** Which picker is open in place under the sentence. */
  readonly openPicker?: "side" | "model" | null;
  /** The open picker (a ModelPicker or SidePicker supplied by the host). */
  readonly picker?: ReactNode;
  readonly onOpenSide?: () => void;
  readonly onOpenModel?: () => void;
  /** "Yours. White opens." or "<Model> opens as White. You reply." */
  readonly firstMove: ReactNode;
  /** One line, hidden-information games only: why the model list is short. Never a count. */
  readonly whyThisModel?: string;
  /** Further facts, for example series length. Shown after "While you play". */
  readonly extraFacts?: readonly PlaySetupFact[];
  /** The account's real stored audience. */
  readonly audience: Audience;
  readonly audienceSettingsHref?: string;
  readonly signedIn: boolean;
  readonly status?: PlaySetupStatus;
  /** Start failure text from the host; rendered with role=alert. */
  readonly error?: string;
  readonly errorTone?: "error" | "warn";
  /** A notice above the facts (ineligible model from the link, roster failure, no eligible model). */
  readonly notice?: ReactNode;
  /** Optional controls under the identity line, such as SeriesLengthControl or SeatAssignment. */
  readonly children?: ReactNode;
  readonly onStart: () => void;
  readonly renderMark?: (model: PlayModel) => ReactNode;
  readonly headingLevel?: 1 | 2;
};

const AUDIENCE_LINE: Record<Audience, string> = {
  public: "Anyone. Your games are saved as public replays, your account default.",
  followers: "Your followers. Your games are saved as followers-only replays, your account default.",
  only_me: "Only you. Your games are saved as private replays, your account default.",
};

export function PlaySetup({
  gameName,
  sideLabel,
  sideAriaLabel,
  model,
  openPicker = null,
  picker,
  onOpenSide,
  onOpenModel,
  firstMove,
  whyThisModel,
  extraFacts = [],
  audience,
  audienceSettingsHref,
  signedIn,
  status = "ready",
  error,
  errorTone = "error",
  notice,
  children,
  onStart,
  renderMark,
  headingLevel = 1,
}: PlaySetupProps) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const busy = status === "checking" || status === "starting";
  const canStart = status === "ready" && model !== null;
  const startLabel = status === "checking" ? "Checking account…" : status === "starting" ? "Starting game" : `Play ${gameName}`;
  const startNote = status === "checking"
    ? "The setup stays as it is while we check."
    : status === "starting"
      ? "If the replay is running it stops here. Your board opens at the starting position."
      : "One game at a time per account. Leaving the page never ends it.";
  return (
    <div className="ui-play-setup" data-status={status}>
      <Heading className="ui-play-setup__say">
        You play{" "}
        <button aria-expanded={openPicker === "side" ? true : undefined} aria-label={sideAriaLabel ?? `Your side: ${sideLabel}. Change side`} className="ui-play-setup__pick" disabled={busy} onClick={onOpenSide} type="button">
          {sideLabel}<Icon name="chevronDown" size={18} />
        </button>{" "}
        against{" "}
        {model ? (
          <button aria-expanded={openPicker === "model"} aria-haspopup="dialog" className="ui-play-setup__pick" disabled={busy} onClick={onOpenModel} type="button">
            {model.name}<Icon name="chevronDown" size={18} />
          </button>
        ) : (
          <span aria-label="Loading your opponent" className="ui-play-setup__skeleton" role="status" />
        )}
        .
      </Heading>
      {model ? (
        <div className="ui-play-setup__identity">
          <PlayingMark model={model} renderMark={renderMark} />
          <p className="ui-play-setup__lab">{model.providerName}<br /><span className="ui-play-setup__id mono">{model.id}</span></p>
        </div>
      ) : null}
      {openPicker && picker ? <div className="ui-play-setup__pop-anchor"><div className="ui-play-setup__pop">{picker}</div></div> : null}
      {notice ? <div className="ui-play-setup__notice">{notice}</div> : null}
      {children ? <div className="ui-play-setup__controls">{children}</div> : null}
      <dl className="ui-playing-facts">
        <dt>First move</dt><dd>{firstMove}</dd>
        <dt>While you play</dt><dd>You see its moves, not its reasoning. The model’s reasoning is not shown during play.</dd>
        {whyThisModel ? <><dt>Why this model</dt><dd>{whyThisModel}</dd></> : null}
        {extraFacts.map((fact) => <FactRow fact={fact} key={fact.term} />)}
        {signedIn ? (
          <>
            <dt>Who can watch</dt>
            <dd>{AUDIENCE_LINE[audience]}{audienceSettingsHref ? <>{" "}<Anchor className="ui-playing-text-btn" href={audienceSettingsHref}>Change default</Anchor></> : null}</dd>
          </>
        ) : (
          <>
            <dt>Account</dt>
            <dd>Watching needs no account. Playing does: you sign in when you press Play, and this setup is kept.</dd>
          </>
        )}
      </dl>
      {error ? <div className={`ui-playing-note ui-playing-note--${errorTone === "warn" ? "warn" : "error"}`} role="alert"><span>{error}</span></div> : null}
      <div className="ui-play-setup__start-wrap">
        <Button aria-busy={busy || undefined} className="ui-play-setup__start" disabled={!canStart} onClick={onStart} size="lg" variant="primary">{startLabel}</Button>
        <p className="ui-playing-dim">{startNote}</p>
      </div>
    </div>
  );
}

function FactRow({ fact }: { readonly fact: PlaySetupFact }) {
  return <><dt>{fact.term}</dt><dd>{fact.detail}</dd></>;
}
