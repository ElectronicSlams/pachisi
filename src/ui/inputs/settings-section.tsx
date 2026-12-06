"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "../button";
import { Callout } from "../callout";

export type SettingsSectionStatus = "idle" | "saving" | "saved" | "failed" | "reauth" | "disabled";

export type SettingsSectionProps = {
  /** Anchor id for the settings navigation ("profile", "privacy"). */
  readonly id?: string;
  readonly title: string;
  /** One explanatory sentence under the heading. */
  readonly lede?: ReactNode;
  readonly children: ReactNode;
  readonly status?: SettingsSectionStatus;
  /** A notice above the save row, e.g. a legacy-visibility Callout supplied by the host. */
  readonly notice?: ReactNode;
  /** Shown when status is "failed". */
  readonly error?: ReactNode;
  readonly reauthMessage?: ReactNode;
  readonly reauthAction?: ReactNode;
  /** Omit onSave for a section with no save row (notifications, close account). */
  readonly onSave?: () => void;
  readonly saveLabel?: string;
  readonly savingLabel?: string;
  readonly savedText?: string;
  readonly className?: string;
};

export function SettingsSection({
  id,
  title,
  lede,
  children,
  status = "idle",
  notice,
  error = "Your changes were not saved. Try again.",
  reauthMessage = "Sign in again to save these changes.",
  reauthAction,
  onSave,
  saveLabel = "Save",
  savingLabel = "Saving…",
  savedText = "Saved.",
  className = "",
}: SettingsSectionProps) {
  const headingId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const disabled = status === "disabled";

  // Move focus only when a save fails, never on first render.
  const shownStatus = useRef(status);
  useEffect(() => {
    if (shownStatus.current === status) return;
    shownStatus.current = status;
    if (status !== "failed") return;
    sectionRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [status]);

  return (
    <section
      ref={sectionRef}
      id={id}
      className={`ui-settings-section ${className}`.trim()}
      aria-labelledby={headingId}
      data-status={status}
    >
      <h2 className="ui-settings-section__title" id={headingId}>{title}</h2>
      {lede ? <p className="ui-settings-section__lede">{lede}</p> : null}
      <fieldset className="ui-settings-section__rows" disabled={disabled || status === "saving"}>{children}</fieldset>
      {notice ? <div className="ui-settings-section__notice">{notice}</div> : null}
      {status === "failed" ? <Callout tone="danger" className="ui-settings-section__notice">{error}</Callout> : null}
      {status === "reauth" ? (
        <Callout tone="warning" role="alert" className="ui-settings-section__notice">
          <p>{reauthMessage}</p>
          {reauthAction}
        </Callout>
      ) : null}
      {onSave ? (
        <div className="ui-settings-section__save">
          <Button variant="primary" onClick={onSave} disabled={disabled || status === "saving" || status === "reauth"} aria-busy={status === "saving" || undefined}>
            {status === "saving" ? savingLabel : saveLabel}
          </Button>
          <p className="ui-settings-section__ok" role="status">{status === "saved" ? savedText : ""}</p>
        </div>
      ) : null}
    </section>
  );
}
