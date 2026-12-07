"use client";

import { useId, type ReactNode } from "react";
import { Dialog } from "../../ui/dialog";
import { AppButton } from "./shell";

export type AppSheetProps = {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly title: ReactNode;
  readonly children: ReactNode;
  /**
   * Draw inside the nearest <AppShell> instead of as a native modal dialog. Use for catalogue walls,
   * screenshots and server rendering. In the app, leave it off: the modal traps focus and closes on Escape.
   */
  readonly inline?: boolean;
  /** Spoken label of the close control (modal only). */
  readonly closeLabel?: string;
  /**
   * Draw the modal's own close control. Default true. Pass false when the sheet has its own way out
   * (a cancel button), so there are not two; Escape still closes it.
   */
  readonly closeControl?: boolean;
};

/** A bottom sheet. Modal by default, built on pachisi's Dialog. */
export function AppSheet({ open, onClose, title, children, inline = false, closeLabel = "Close", closeControl = true }: AppSheetProps) {
  const titleId = useId();
  if (!inline) {
    return (
      <Dialog className={`app-dialog app-sheet-dialog${closeControl ? "" : " app-sheet-dialog--no-close"}`} open={open} onClose={onClose} title={title} closeLabel={closeLabel}>
        {children}
      </Dialog>
    );
  }
  if (!open) return null;
  return (
    <div className="app-overlay">
      <div className="app-sheet app-sheet-rise" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 className="app-sheet__title" id={titleId}>{title}</h2>
        {children}
      </div>
    </div>
  );
}

export type ConfirmDialogProps = {
  readonly open: boolean;
  /** The question, ending in a question mark: "Resign this game?" */
  readonly question: string;
  /**
   * One line, only when something is lost and the question alone does not name it:
   * "Your game against Atlas 2 at move 7 closes." Never a reassurance or a policy.
   */
  readonly consequence?: string;
  /** Content between the question (and consequence) and the buttons, such as a small board. Not text that explains. */
  readonly body?: ReactNode;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
  /** The confirm ends or loses something (resign, replace a game). */
  readonly destructive?: boolean;
  readonly busy?: boolean;
  readonly inline?: boolean;
  /** Draw the modal's close control as well as the cancel button. Default false: the cancel button is the way out. */
  readonly closeControl?: boolean;
};

/** A question and two buttons. The confirm comes first, the way out second. */
export function ConfirmDialog({ open, question, consequence, body: slot, confirmLabel, cancelLabel, onConfirm, onCancel, destructive = false, busy = false, inline = false, closeControl = false }: ConfirmDialogProps) {
  const buttons = (
    <div className="app-confirm__buttons">
      <AppButton variant="primary" busy={busy} onPress={() => onConfirm()}>{confirmLabel}</AppButton>
      <AppButton variant="secondary" disabled={busy} onPress={() => onCancel()}>{cancelLabel}</AppButton>
    </div>
  );
  const body = consequence ? <p className="app-confirm__consequence">{consequence}</p> : null;
  return (
    <AppSheet open={open} onClose={onCancel} title={question} inline={inline} closeLabel={cancelLabel} closeControl={closeControl}>
      <div className={`app-confirm${destructive ? " app-confirm--destructive" : ""}`}>
        {body}
        {slot ? <div className="app-confirm__body">{slot}</div> : null}
        {buttons}
      </div>
    </AppSheet>
  );
}

/** A short confirmation drawn over the screen bottom. One line. Announced politely. */
export function Toast({ children }: { readonly children: ReactNode }) {
  return <div className="app-toast app-fade-in" role="status">{children}</div>;
}

/** The one confirmation wording for every copy action: "PGN copied.", "FEN copied.", "SGF copied." */
export function copiedLine(format: string): string {
  return `${format} copied.`;
}
