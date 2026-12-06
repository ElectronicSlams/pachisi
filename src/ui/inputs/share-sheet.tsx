"use client";

import { useId, type ReactNode } from "react";
import { Button } from "../button";
import { Dialog } from "../dialog";
import { ChoiceGroup } from "./choice-group";

export type ShareAudience = "public" | "followers" | "only_me";

export type SharePreview = {
  /** The still (a mini board), supplied by the host. Decorative: `label` names the whole image. */
  readonly image: ReactNode;
  /** One text name for the whole preview image. */
  readonly label: string;
  readonly headline: string;
  readonly detail: readonly string[];
};

export type ShareCopyStatus = {
  readonly target: "link" | "message";
  readonly result: "copied" | "failed";
};

export type ShareSheetProps = {
  readonly open: boolean;
  readonly onClose: () => void;
  /** The game's real audience, as the host knows it. Never assumed. */
  readonly audience: ShareAudience;
  /** "confirm" asks before making a restricted game public. Shown only with showProposed. */
  readonly view?: "share" | "confirm";
  readonly link: string;
  /** The model's display name, used in the audience statements. */
  readonly opponentName: string;
  /**
   * The sentence that says who can open a followers-only game (for example "Only people who
   * follow you, and you, can open this game."). Who can see a person's game is a privacy
   * decision, so the host supplies this wording; there is no default.
   */
  readonly followersStatement: string;
  /** Game, opponent and date in one line, for the restricted form ("Mancala against GPT-4o Mini · Played 27 Nov 2026"). */
  readonly summary?: string;
  /** Replaces the public statement's second sentence (e.g. for a game with no recorded reasoning). */
  readonly publicDetail?: string;
  readonly message?: string;
  readonly onMessageChange?: (message: string) => void;
  /** Public games only. Null or omitted shows a text block in its place. */
  readonly preview?: SharePreview | null;
  readonly wordmark?: string;
  /** Show "Share…" only when the browser offers native sharing. */
  readonly canNativeShare: boolean;
  /** The result of the host's last copy, announced and shown on the button. */
  readonly copyStatus?: ShareCopyStatus | null;
  readonly onCopyLink: () => void;
  readonly onCopyMessage?: () => void;
  readonly onShare?: () => void;
  /** Per-game audience controls are a proposal. They render only when this is true, tagged for review. */
  readonly showProposed?: boolean;
  readonly onChangeAudience?: () => void;
  readonly onAudienceSelect?: (audience: ShareAudience) => void;
  /** For the confirm view. */
  readonly gameName?: string;
  readonly playedOn?: string;
  readonly onConfirmPublic?: () => void;
  readonly onKeepPrivate?: () => void;
  readonly className?: string;
};

const PROPOSED_TAG = "Proposed, needs privacy review";

function restrictedNotice(audience: ShareAudience, followersStatement: string): string {
  return audience === "followers" ? followersStatement : "Only you can open this game.";
}

function copyLabel(target: ShareCopyStatus["target"], status: ShareCopyStatus | null | undefined, idle: string): string {
  if (status?.target !== target) return idle;
  return status.result === "copied" ? "Copied" : "Copy failed";
}

function announcement(status: ShareCopyStatus | null | undefined): string {
  if (!status) return "";
  const what = status.target === "link" ? "Link" : "Message and link";
  return status.result === "copied" ? `${what} copied.` : `${what} could not be copied.`;
}

export function ShareSheet({
  open,
  onClose,
  audience,
  view = "share",
  link,
  opponentName,
  followersStatement,
  summary,
  publicDetail,
  message = "",
  onMessageChange,
  preview,
  wordmark = "eSlams",
  canNativeShare,
  copyStatus,
  onCopyLink,
  onCopyMessage,
  onShare,
  showProposed = false,
  onChangeAudience,
  onAudienceSelect,
  gameName,
  playedOn,
  onConfirmPublic,
  onKeepPrivate,
  className = "",
}: ShareSheetProps) {
  const id = useId();
  const isPublic = audience === "public";
  const confirming = view === "confirm" && showProposed && !isPublic;
  const dialogClass = `st-sheet st-sheet-md ui-inputs-dialog ui-share-sheet ${className}`.trim();
  const live = <span className="sr-only" aria-live="polite">{announcement(copyStatus)}</span>;

  if (confirming) {
    const followers = audience === "followers";
    return (
      <Dialog
        open={open}
        onClose={onKeepPrivate ?? onClose}
        closeLabel="Close"
        className={`${dialogClass} ui-inputs-dialog--sm`}
        title="Make this game public?"
        footer={(
          <>
            <Button variant="secondary" onClick={onKeepPrivate ?? onClose}>Keep it to me</Button>
            <Button variant="primary" onClick={onConfirmPublic}>Make public</Button>
          </>
        )}
      >
        <div className="ui-share-sheet__text ui-share-sheet__confirm">
          <p>Your {gameName ?? "game"}{gameName ? " game" : ""} against {opponentName}{playedOn ? `, played ${playedOn},` : ""} is {followers ? "not public" : "visible only to you"} now.{followers ? ` ${followersStatement}` : ""}</p>
          <p>If you make it public, anyone can watch it from your profile or with the link. They see your name and handle, every move, and the reasoning {opponentName} recorded.</p>
          <p>Intended: you can change it back, and the link then stops working for other people.</p>
          <p className="ui-share-sheet__tag">{PROPOSED_TAG}</p>
        </div>
      </Dialog>
    );
  }

  const linkField = (
    <div className="ui-text-field">
      <label className="ui-text-field__label" htmlFor={`${id}-link`}>Link</label>
      <div className="ui-share-sheet__copy">
        <input className="ui-text-field__input mono" id={`${id}-link`} type="text" readOnly value={link} onFocus={(event) => event.currentTarget.select()} />
        <Button variant="secondary" onClick={onCopyLink}>{copyLabel("link", copyStatus, "Copy")}</Button>
      </div>
      {!isPublic ? <p className="ui-text-field__hint">No preview image. Images are made for public games only.</p> : null}
    </div>
  );

  if (!isPublic) {
    const current = audience;
    const options = [
      { value: "public", label: "Everyone", description: "Public, with the model's reasoning for every move." },
      { value: "followers", label: "Followers", description: current === "followers" ? `${followersStatement} As it is now.` : followersStatement },
      { value: "only_me", label: "Only you", description: current === "only_me" ? "As it is now." : undefined },
    ];
    return (
      <Dialog
        open={open}
        onClose={onClose}
        closeLabel="Close"
        className={dialogClass}
        title="Share this game"
        footer={<Button variant="ghost" onClick={onClose}>Done</Button>}
      >
        <div className="ui-share-sheet__body" data-audience={audience}>
          {summary ? <p className="ui-share-sheet__text">{summary}</p> : null}
          <div className="ui-share-sheet__notice" role="note">
            <strong>{restrictedNotice(audience, followersStatement)}</strong>
            {" "}Sending the link does not change that. Anyone else who opens it is told the game is not available to them.
          </div>
          {showProposed ? (
            <ChoiceGroup
              legend="Who can see this game"
              tag={PROPOSED_TAG}
              options={options}
              value={current}
              onValueChange={(next) => onAudienceSelect?.(next as ShareAudience)}
            />
          ) : null}
          {linkField}
          {live}
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      closeLabel="Close"
      className={dialogClass}
      title="Share this game"
      footer={(
        <>
          {onCopyMessage ? <Button variant="secondary" onClick={onCopyMessage}>{copyLabel("message", copyStatus, "Copy message and link")}</Button> : null}
          {canNativeShare && onShare ? <Button variant="primary" onClick={onShare}>Share…</Button> : null}
        </>
      )}
    >
      <div className="ui-share-sheet__body" data-audience={audience}>
        {preview ? (
          <div className="ui-share-sheet__preview" role="img" aria-label={preview.label}>
            <div className="ui-share-sheet__still" aria-hidden="true">{preview.image}</div>
            <div className="ui-share-sheet__preview-text" aria-hidden="true">
              <p className="ui-share-sheet__headline">{preview.headline}</p>
              <p className="ui-share-sheet__detail">
                {preview.detail.map((line, index) => <span key={line}>{index > 0 ? <br /> : null}{line}</span>)}
              </p>
              <p className="ui-share-sheet__wordmark">{wordmark}</p>
            </div>
          </div>
        ) : (
          <div className="ui-share-sheet__preview ui-share-sheet__preview--none">No preview image.</div>
        )}
        <p className="ui-share-sheet__text">
          <strong>This game is public.</strong>
          {" "}{publicDetail ?? `Anyone with the link can watch it, with ${opponentName}'s reasoning for every move.`}
          {showProposed && onChangeAudience ? (
            <>
              {" "}<button type="button" className="ui-share-sheet__link" onClick={onChangeAudience}>Change who can see it</button>
              <span className="ui-share-sheet__tag">{PROPOSED_TAG}</span>
            </>
          ) : null}
        </p>
        {linkField}
        <div className="ui-text-field">
          <label className="ui-text-field__label" htmlFor={`${id}-message`}>Message</label>
          <textarea
            className="ui-text-field__input ui-text-area-field__input"
            id={`${id}-message`}
            rows={2}
            dir="auto"
            value={message}
            readOnly={!onMessageChange}
            onChange={(event) => onMessageChange?.(event.currentTarget.value)}
          />
        </div>
        {live}
      </div>
    </Dialog>
  );
}
