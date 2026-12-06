"use client";

import type { ReactNode } from "react";
import { ConfirmByTyping, type ConfirmByTypingStatus } from "./confirm-by-typing";

/** Current wording of the deactivation consequences. Say only what is true today. */
export const DEACTIVATE_CONSEQUENCES: readonly string[] = [
  "You are signed out on every device.",
  "Your profile becomes private.",
  "Your API keys are revoked.",
  "Your sessions are deleted.",
];

/** Current wording of the deletion-request explanation. */
export const DELETION_REQUEST_EXPLANATION =
  "A person reviews the request. Nothing is deleted automatically. Games you played stay in the record as anonymised gameplay under a deleted-player identity.";

/** Current wording shown once a deletion request is received. */
export const DELETION_REQUEST_DONE =
  "Nothing was deleted automatically. The request is queued for manual review. You are signed out.";

type ClosureDialogBase = {
  readonly open: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
  readonly status?: ConfirmByTypingStatus;
  readonly error?: ReactNode;
  readonly reauthMessage?: ReactNode;
  readonly reauthAction?: ReactNode;
  readonly doneTitle?: string;
  readonly doneMessage?: ReactNode;
};

export type ClosureDialogProps =
  | (ClosureDialogBase & {
    readonly kind: "deactivate";
    /** The address the person signs in with. Never revealed on mismatch. */
    readonly email: string;
    readonly consequences?: readonly string[];
  })
  | (ClosureDialogBase & {
    readonly kind: "delete-request";
    /** The person's own handle; named on mismatch. */
    readonly handle: string;
    readonly explanation?: string;
  });

export function ClosureDialog(props: ClosureDialogProps) {
  const { open, onCancel, onConfirm, status, error, reauthMessage, reauthAction } = props;
  if (props.kind === "deactivate") {
    return (
      <ConfirmByTyping
        open={open}
        onCancel={onCancel}
        onConfirm={onConfirm}
        status={status}
        error={error}
        reauthMessage={reauthMessage}
        reauthAction={reauthAction}
        className="ui-closure-dialog"
        title="Deactivate your account?"
        consequences={props.consequences ?? DEACTIVATE_CONSEQUENCES}
        expected={props.email}
        fieldType="email"
        fieldLabel="Type your email to confirm"
        fieldHint="The address you sign in with."
        mismatchMessage="That does not match."
        actionLabel="Deactivate account"
        pendingLabel="Deactivating…"
        doneTitle={props.doneTitle ?? "Account deactivated."}
        doneMessage={props.doneMessage}
      />
    );
  }
  return (
    <ConfirmByTyping
      open={open}
      onCancel={onCancel}
      onConfirm={onConfirm}
      status={status}
      error={error}
      reauthMessage={reauthMessage}
      reauthAction={reauthAction}
      className="ui-closure-dialog"
      title="Request deletion?"
      consequences={props.explanation ?? DELETION_REQUEST_EXPLANATION}
      expected={props.handle}
      fieldLabel="Type your handle to confirm"
      mismatchMessage={`That does not match. Your handle is ${props.handle}.`}
      actionLabel="Request deletion"
      pendingLabel="Sending request…"
      doneTitle={props.doneTitle ?? "Request received."}
      doneMessage={props.doneMessage ?? DELETION_REQUEST_DONE}
    />
  );
}
