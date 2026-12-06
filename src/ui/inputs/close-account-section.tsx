"use client";

import { Button } from "../button";
import { SettingsSection } from "./settings-section";

export type CloseAccountSectionProps = {
  readonly id?: string;
  readonly title?: string;
  readonly lede?: string;
  /** Current wording; say only what is true today. */
  readonly deactivateDescription?: string;
  /** Current wording; say only what is true today. */
  readonly deletionDescription?: string;
  /** Opens the deactivation ClosureDialog. */
  readonly onDeactivate: () => void;
  /** Opens the deletion-request ClosureDialog. */
  readonly onRequestDeletion: () => void;
  readonly disabled?: boolean;
  readonly className?: string;
};

/** The "Close account" settings section: two paths, each described by what it does now. */
export function CloseAccountSection({
  id = "close",
  title = "Close account",
  lede = "Two different things. Read what each one does before you choose.",
  deactivateDescription = "Signs you out everywhere, deletes your sessions, makes your profile private and revokes your API keys.",
  deletionDescription = "Sends a request that a person reviews. Nothing is deleted automatically. Games you played stay in the record as anonymised gameplay under a deleted-player identity.",
  onDeactivate,
  onRequestDeletion,
  disabled = false,
  className = "",
}: CloseAccountSectionProps) {
  return (
    <SettingsSection id={id} title={title} lede={lede} status={disabled ? "disabled" : "idle"} className={`ui-close-account ${className}`.trim()}>
      <div className="ui-close-account__row">
        <div>
          <h3 className="ui-close-account__title">Deactivate</h3>
          <p className="ui-close-account__text">{deactivateDescription}</p>
        </div>
        <Button variant="secondary" className="ui-btn-danger" aria-haspopup="dialog" onClick={onDeactivate}>Deactivate account</Button>
      </div>
      <div className="ui-close-account__row">
        <div>
          <h3 className="ui-close-account__title">Request deletion</h3>
          <p className="ui-close-account__text">{deletionDescription}</p>
        </div>
        <Button variant="secondary" className="ui-btn-danger" aria-haspopup="dialog" onClick={onRequestDeletion}>Request deletion</Button>
      </div>
    </SettingsSection>
  );
}
