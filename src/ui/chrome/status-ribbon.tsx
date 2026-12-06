import type { ReactNode } from "react";

export type StatusRibbonProps = {
  /** The notice, for example the offline message. */
  readonly children: ReactNode;
  readonly tone?: "neutral" | "warning";
  /** An optional link or button after the message. */
  readonly action?: ReactNode;
  readonly className?: string;
};

/** A site-wide status notice under the header. Announced politely; it sits in flow and never covers content. */
export function StatusRibbon({ children, tone = "neutral", action, className = "" }: StatusRibbonProps) {
  return (
    <div className={`ui-status-ribbon ${className}`.trim()} role="status" data-tone={tone}>
      <div className="wrap ui-status-ribbon__inner">
        <span className="ui-status-ribbon__message">{children}</span>
        {action ? <span className="ui-status-ribbon__action">{action}</span> : null}
      </div>
    </div>
  );
}
