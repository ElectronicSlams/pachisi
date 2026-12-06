"use client";

import { useState, type ReactNode } from "react";
import { Button } from "../button";
import { Callout } from "../callout";
import { Dialog } from "../dialog";
import { Menu } from "../chrome/menu";
import { ChoiceGroup } from "./choice-group";
import { TextAreaField } from "./text-area-field";

export type SafetyActionStatus = "idle" | "pending" | "done" | "failed";

export type SafetyReport = { readonly reason: string; readonly detail: string };

export const DEFAULT_REPORT_REASONS: readonly string[] = ["Harassment", "Impersonation", "Inappropriate content", "Spam", "Other"];

export type SafetyMenuProps = {
  /** The name shown for the person ("Ramu"). Used in every accessible name. */
  readonly name: string;
  readonly reasons?: readonly string[];
  readonly maxDetail?: number;
  /** What blocking does, in the host's current wording. Nothing is shown when omitted. */
  readonly blockExplanation?: ReactNode;
  readonly reportPrivacyNote?: string;
  readonly blockStatus?: SafetyActionStatus;
  readonly reportStatus?: SafetyActionStatus;
  readonly blockError?: ReactNode;
  readonly reportError?: ReactNode;
  readonly onBlock: () => void;
  readonly onReport: (report: SafetyReport) => void;
  /** Called when a dialog closes, so the host can reset its status. */
  readonly onDialogClose?: (dialog: "block" | "report") => void;
  readonly className?: string;
};

export function SafetyMenu({
  name,
  reasons = DEFAULT_REPORT_REASONS,
  maxDetail = 2000,
  blockExplanation,
  reportPrivacyNote = "Reports are private and are never shown to the reported profile.",
  blockStatus = "idle",
  reportStatus = "idle",
  blockError = "Blocking did not work. Try again.",
  reportError = "The report was not sent. Try again.",
  onBlock,
  onReport,
  onDialogClose,
  className = "",
}: SafetyMenuProps) {
  const [dialog, setDialog] = useState<"block" | "report" | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [detail, setDetail] = useState("");
  const [reasonMissing, setReasonMissing] = useState(false);

  function openDialog(which: "block" | "report") {
    setDialog(which);
  }

  function closeDialog() {
    const which = dialog;
    setDialog(null);
    setReason(null);
    setDetail("");
    setReasonMissing(false);
    if (which) onDialogClose?.(which);
  }

  function sendReport() {
    if (!reason) { setReasonMissing(true); return; }
    onReport({ reason, detail: detail.trim() });
  }

  return (
    <div className={`ui-safety-menu ${className}`.trim()}>
      <Menu
        className="ui-safety-menu__menu"
        label={`Safety options for ${name}`}
        triggerLabel={`More: block or report ${name}`}
        triggerClassName="btn btn-ghost btn-md ui-safety-menu__trigger"
        triggerContent={<span>More</span>}
        items={[
          { id: "block", label: "Block", onSelect: () => openDialog("block") },
          { id: "report", label: "Report", onSelect: () => openDialog("report") },
        ]}
      />

      <Dialog
        open={dialog === "block"}
        onClose={closeDialog}
        closeLabel="Close"
        closeDisabled={blockStatus === "pending"}
        className="ui-inputs-dialog ui-inputs-dialog--sm ui-safety-menu__dialog"
        title={blockStatus === "done" ? `You blocked ${name}.` : `Block ${name}?`}
        footer={blockStatus === "done" ? (
          <Button variant="secondary" onClick={closeDialog}>Done</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={closeDialog} disabled={blockStatus === "pending"}>Cancel</Button>
            <Button variant="secondary" className="ui-btn-danger" onClick={onBlock} disabled={blockStatus === "pending"} aria-busy={blockStatus === "pending" || undefined}>
              {blockStatus === "pending" ? "Blocking…" : "Block"}
            </Button>
          </>
        )}
      >
        <div className="ui-safety-menu__body">
          {blockExplanation && blockStatus !== "done" ? <div className="ui-safety-menu__text">{blockExplanation}</div> : null}
          {blockStatus === "failed" ? <Callout tone="danger">{blockError}</Callout> : null}
          <span className="sr-only" role="status">{blockStatus === "done" ? `You blocked ${name}.` : ""}</span>
        </div>
      </Dialog>

      <Dialog
        open={dialog === "report"}
        onClose={closeDialog}
        closeLabel="Close"
        closeDisabled={reportStatus === "pending"}
        className="ui-inputs-dialog ui-safety-menu__dialog"
        title={reportStatus === "done" ? "Report sent." : `Report ${name}`}
        footer={reportStatus === "done" ? (
          <Button variant="secondary" onClick={closeDialog}>Done</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={closeDialog} disabled={reportStatus === "pending"}>Cancel</Button>
            <Button variant="primary" onClick={sendReport} disabled={reportStatus === "pending"} aria-busy={reportStatus === "pending" || undefined}>
              {reportStatus === "pending" ? "Sending…" : "Send report"}
            </Button>
          </>
        )}
      >
        <div className="ui-safety-menu__body">
          {reportStatus === "done" ? (
            <p className="ui-safety-menu__text" role="status">{reportPrivacyNote}</p>
          ) : (
            <>
              <p className="ui-safety-menu__text">{reportPrivacyNote}</p>
              <ChoiceGroup
                legend="Reason"
                options={reasons.map((item) => ({ value: item, label: item }))}
                value={reason}
                onValueChange={(next) => { setReason(next); setReasonMissing(false); }}
                error={reasonMissing ? "Choose a reason." : undefined}
                disabled={reportStatus === "pending"}
              />
              <TextAreaField
                label="Details (optional)"
                value={detail}
                onValueChange={setDetail}
                maxLength={maxDetail}
                rows={4}
                disabled={reportStatus === "pending"}
              />
              {reportStatus === "failed" ? <Callout tone="danger">{reportError}</Callout> : null}
            </>
          )}
        </div>
      </Dialog>
    </div>
  );
}
