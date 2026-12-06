"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "../button";
import { Callout } from "../callout";
import { Dialog } from "../dialog";

export type ConfirmByTypingStatus = "idle" | "pending" | "done" | "failed" | "reauth";

export type ConfirmByTypingProps = {
  readonly open: boolean;
  readonly onCancel: () => void;
  /** Called only when the typed text matches. */
  readonly onConfirm: () => void;
  /** A question: "Request deletion?" */
  readonly title: string;
  /** What will happen. A list of sentences renders as a list. */
  readonly consequences: readonly string[] | ReactNode;
  /** The text the person must type. Compared ignoring case and surrounding spaces. */
  readonly expected: string;
  readonly fieldLabel: string;
  readonly fieldHint?: string;
  readonly fieldType?: "text" | "email";
  /** Shown when the typed text does not match. Never put an email address here. */
  readonly mismatchMessage?: string;
  readonly actionLabel: string;
  readonly pendingLabel?: string;
  readonly cancelLabel?: string;
  readonly status?: ConfirmByTypingStatus;
  /** Shown when status is "failed". */
  readonly error?: ReactNode;
  /** Shown when status is "reauth", with an optional action (a sign-in link). */
  readonly reauthMessage?: ReactNode;
  readonly reauthAction?: ReactNode;
  /** The done state replaces the body. */
  readonly doneTitle?: string;
  readonly doneMessage?: ReactNode;
  readonly doneLabel?: string;
  /** Controlled typed text (optional). */
  readonly value?: string;
  readonly onValueChange?: (value: string) => void;
  readonly className?: string;
};

export function normalizeConfirmation(text: string): string {
  return text.trim().toLocaleLowerCase();
}

export function ConfirmByTyping({
  open,
  onCancel,
  onConfirm,
  title,
  consequences,
  expected,
  fieldLabel,
  fieldHint,
  fieldType = "text",
  mismatchMessage = "That does not match.",
  actionLabel,
  pendingLabel = "Please wait…",
  cancelLabel = "Cancel",
  status = "idle",
  error,
  reauthMessage = "Sign in again to continue.",
  reauthAction,
  doneTitle,
  doneMessage,
  doneLabel = "Done",
  value: controlledValue,
  onValueChange,
  className = "",
}: ConfirmByTypingProps) {
  const id = useId();
  const [ownValue, setOwnValue] = useState("");
  const [touched, setTouched] = useState(false);
  const doneRef = useRef<HTMLSpanElement>(null);
  const typed = controlledValue ?? ownValue;
  const matched = normalizeConfirmation(typed) === normalizeConfirmation(expected) && expected.trim() !== "";
  const mismatch = touched && typed.trim() !== "" && !matched;
  const done = status === "done";
  const pending = status === "pending";
  const hintId = fieldHint ? `${id}-hint` : undefined;
  const errorId = mismatch ? `${id}-error` : undefined;

  // Move focus only when the action completes, never on first render.
  const wasDone = useRef(done);
  useEffect(() => {
    if (wasDone.current === done) return;
    wasDone.current = done;
    if (done) doneRef.current?.focus();
  }, [done]);

  useEffect(() => {
    if (open) return;
    setOwnValue("");
    setTouched(false);
  }, [open]);

  function setValue(next: string) {
    if (controlledValue === undefined) setOwnValue(next);
    onValueChange?.(next);
  }

  const body = done ? (
    <p className="ui-confirm-by-typing__text" role="status">{doneMessage}</p>
  ) : (
    <>
      {Array.isArray(consequences) ? (
        <ul className="ui-confirm-by-typing__text ui-confirm-by-typing__list">
          {(consequences as readonly string[]).map((line) => <li key={line}>{line}</li>)}
        </ul>
      ) : typeof consequences === "string" ? (
        <p className="ui-confirm-by-typing__text">{consequences}</p>
      ) : (
        <div className="ui-confirm-by-typing__text">{consequences as ReactNode}</div>
      )}
      <div className="ui-text-field">
        <label className="ui-text-field__label" htmlFor={`${id}-input`}>{fieldLabel}</label>
        <input
          ref={(node) => { node?.setAttribute("autofocus", ""); }}
          id={`${id}-input`}
          className={`ui-text-field__input${mismatch ? " is-invalid" : ""}`}
          type={fieldType}
          value={typed}
          autoComplete="off"
          spellCheck={false}
          disabled={pending}
          aria-invalid={mismatch ? true : undefined}
          aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
          onChange={(event) => { setValue(event.currentTarget.value); if (touched && normalizeConfirmation(event.currentTarget.value) === normalizeConfirmation(expected)) setTouched(false); }}
          onBlur={() => setTouched(true)}
          onKeyDown={(event) => { if (event.key === "Enter" && matched && !pending) { event.preventDefault(); onConfirm(); } }}
        />
        {fieldHint && !mismatch ? <p className="ui-text-field__hint" id={hintId}>{fieldHint}</p> : null}
        {mismatch ? <p className="ui-text-field__error" id={errorId}>{mismatchMessage}</p> : null}
      </div>
      {status === "failed" && error ? <Callout tone="danger">{error}</Callout> : null}
      {status === "reauth" ? (
        <Callout tone="warning" role="alert">
          <p>{reauthMessage}</p>
          {reauthAction}
        </Callout>
      ) : null}
    </>
  );

  const footer = done ? (
    <Button variant="secondary" onClick={onCancel}>{doneLabel}</Button>
  ) : (
    <>
      <Button variant="ghost" onClick={onCancel} disabled={pending}>{cancelLabel}</Button>
      <Button
        variant="secondary"
        className="ui-btn-danger"
        disabled={!matched || pending || status === "reauth"}
        aria-busy={pending || undefined}
        onClick={onConfirm}
      >
        {pending ? pendingLabel : actionLabel}
      </Button>
    </>
  );

  return (
    <Dialog
      open={open}
      onClose={onCancel}
      closeLabel="Close"
      closeDisabled={pending}
      className={`ui-inputs-dialog ui-inputs-dialog--sm ui-confirm-by-typing ${className}`.trim()}
      title={done ? <span ref={doneRef} tabIndex={-1}>{doneTitle ?? title}</span> : title}
      footer={footer}
    >
      <div className="ui-confirm-by-typing__body" data-status={status}>{body}</div>
    </Dialog>
  );
}
