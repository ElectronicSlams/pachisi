"use client";

import { useEffect, useId, useRef, type FormEvent } from "react";
import { Button } from "../button";
import { Field } from "../field";

export type AnnouncementSignupStatus = "idle" | "invalid" | "sending" | "sent" | "failed" | "already-subscribed";

export type AnnouncementSignupProps = {
  /**
   * Purpose, retention and consent wording, exactly as approved by the privacy review. Required:
   * when it is empty the component renders nothing, so no form can ship without approved wording.
   */
  readonly consentText: string;
  /** Called with the trimmed address on submit. The host validates, sends and sets `status`. */
  readonly onSubmit: (email: string) => void;
  readonly status?: AnnouncementSignupStatus;
  /** The address being sent or last sent. Prefills the field so a failure needs no retyping; shown in the sent message. Never prefill from an account. */
  readonly value?: string;
  /** Overrides the default message for the invalid or failed state. */
  readonly errorText?: string;
  /** The privacy page, linked after the consent wording. */
  readonly privacyHref?: string;
  /** Form URL for a plain POST when JavaScript is off. */
  readonly action?: string;
  readonly className?: string;
};

const DEFAULT_ERRORS = {
  invalid: "Enter a full email address, such as name@example.com.",
  failed: "That did not go through. Check your connection and try again.",
} as const;

function AlertIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.5v.2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

/**
 * Lets a visitor ask to hear when Grand Slams is announced.
 *
 * Collecting email addresses needs a privacy review first (data owner, stated purpose, retention
 * period and consent wording) and a subscribe endpoint that does not exist yet. Do not ship this
 * until both exist. The component stores nothing and calls no network: it hands the address to
 * `onSubmit`, and the host owns validation, the endpoint and the resulting `status`.
 */
export function AnnouncementSignup({ consentText, onSubmit, status = "idle", value, errorText, privacyHref, action, className = "" }: AnnouncementSignupProps) {
  const fieldId = useId();
  const consentId = `${fieldId}-consent`;
  const input = useRef<HTMLInputElement>(null);
  const message = useRef<HTMLParagraphElement>(null);
  const done = status === "sent" || status === "already-subscribed";

  // Move focus only when the status changes, never on first render (a page may open in any state).
  const shownStatus = useRef(status);
  useEffect(() => {
    if (shownStatus.current === status) return;
    shownStatus.current = status;
    if (done) message.current?.focus();
    else if (status === "invalid") input.current?.focus();
  }, [status, done]);

  if (!consentText.trim()) return null;

  const classes = `ui-announcement-signup ${className}`.trim();
  if (done) {
    const address = value?.trim();
    return (
      <div className={classes} data-status={status}>
        <p className="ui-announcement-signup__message" role="status" tabIndex={-1} ref={message}>
          <CheckIcon />
          <span>
            {status === "already-subscribed"
              ? "This address is already on the list. You will hear when Grand Slams is announced."
              : address
                ? `Done. We will email ${address} when Grand Slams is announced.`
                : "Done. We will email you when Grand Slams is announced."}
          </span>
        </p>
      </div>
    );
  }

  const sending = status === "sending";
  const errorMessage = status === "invalid" || status === "failed" ? errorText?.trim() || DEFAULT_ERRORS[status] : null;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    const email = new FormData(event.currentTarget).get("email");
    onSubmit(typeof email === "string" ? email.trim() : "");
  };

  return (
    <div className={classes} data-status={status}>
      <form className="ui-announcement-signup__form" action={action} method={action ? "post" : undefined} noValidate onSubmit={submit} aria-busy={sending || undefined}>
        <Field
          ref={input}
          id={fieldId}
          className="ui-announcement-signup__field"
          inputClassName="ui-announcement-signup__input"
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="name@example.com"
          defaultValue={value}
          readOnly={sending}
          aria-describedby={consentId}
          error={errorMessage ? <span className="ui-announcement-signup__error" role="alert"><AlertIcon />{errorMessage}</span> : undefined}
          controlAfter={
            <Button type="submit" size="lg" className="ui-announcement-signup__submit" disabled={sending}>
              {sending ? "Sending…" : status === "failed" ? "Try again" : "Tell me when it is announced"}
            </Button>
          }
        />
        <p className="ui-announcement-signup__consent" id={consentId}>
          {consentText}
          {privacyHref ? <> <a className="ui-announcement-signup__privacy" href={privacyHref}>Privacy</a></> : null}
        </p>
      </form>
    </div>
  );
}
