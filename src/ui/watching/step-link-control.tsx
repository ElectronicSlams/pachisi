"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "../button";
import { CopyField } from "../copy-field";

export type StepLinkStatus = "idle" | "copied" | "failed";

export type StepLinkControlProps = {
  /** Link to the match at its start. */
  readonly matchUrl: string;
  /** Link to the match paused at `step`. Required for step links; the control falls back to `matchUrl` at step 0. */
  readonly stepUrl?: string;
  readonly step: number;
  readonly stepCount: number;
  /** Controlled status. Leave undefined to let the control copy with the clipboard and track its own status. */
  readonly status?: StepLinkStatus;
  /** Called with the link to copy. Return false (or reject) to report a failure. */
  readonly onCopy?: (url: string) => boolean | void | Promise<boolean | void>;
  /** How long the confirmation stays, in milliseconds. */
  readonly confirmationMs?: number;
  readonly className?: string;
};

/** Gives the link to exactly what is on screen: one button naming the move it will copy, and a confirmation in words. */
export function StepLinkControl({ matchUrl, stepUrl, step, stepCount, status: statusProp, onCopy, confirmationMs = 6000, className = "" }: StepLinkControlProps) {
  const [inner, setInner] = useState<StepLinkStatus>("idle");
  const status = statusProp ?? inner;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const atMove = step > 0 && Boolean(stepUrl);
  const url = atMove && stepUrl ? stepUrl : matchUrl;

  async function copy() {
    let ok = true;
    try {
      if (onCopy) ok = (await onCopy(url)) !== false;
      else if (typeof navigator !== "undefined" && navigator.clipboard) await navigator.clipboard.writeText(url);
      else ok = false;
    } catch {
      ok = false;
    }
    if (statusProp !== undefined) return;
    setInner(ok ? "copied" : "failed");
    if (timer.current) clearTimeout(timer.current);
    if (ok) timer.current = setTimeout(() => setInner("idle"), confirmationMs);
  }

  const confirmation = atMove ? `Copied. This link opens the match paused at move ${step} of ${stepCount}.` : "Copied. This link opens the match at the start.";
  return (
    <div className={`ui-step-link ${className}`.trim()}>
      <Button icon="link" onClick={() => void copy()} type="button" variant="secondary">{atMove ? `Copy link to move ${step}` : "Copy link to this match"}</Button>
      <div aria-live="polite" className="ui-step-link__status" role="status">
        {status === "copied" ? <div className="ui-step-link__ok">{confirmation}<code>{url}</code></div> : null}
      </div>
      {status === "failed" ? (
        <div className="ui-step-link__failed">
          <p>Copying did not work here. The link is below to copy by hand.</p>
          <CopyField label={atMove ? `Link to move ${step}` : "Link to this match"} value={url} />
        </div>
      ) : null}
    </div>
  );
}
