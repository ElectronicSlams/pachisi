"use client";

import { Anchor as Link } from "../anchor";

export type PaginationStatus = "idle" | "loading" | "error";

export type PaginationProps = {
  /** True while there is more to show. With nothing more and no error, the control renders nothing. */
  readonly hasMore: boolean;
  /** How many more items the next step will show. Gives the label "Show N more". */
  readonly nextCount?: number;
  /** Label override when no count is known ("Earlier matches", "Show older games"). */
  readonly label?: string;
  /** Link form: the next page is a URL (works without JavaScript). */
  readonly href?: string;
  /** Button form: load the next items in place. */
  readonly onMore?: () => void;
  readonly status?: PaginationStatus;
  /** What went wrong, in plain words. */
  readonly errorText?: string;
  readonly onRetry?: () => void;
  /** Retry label ("Retry older games"). */
  readonly retryLabel?: string;
  /** Polite announcement after new items arrive ("8 more matches shown"). */
  readonly announcement?: string;
  readonly className?: string;
};

/** Moves through a long list without losing place. The control stays where it is while loading, so focus is kept. */
export function Pagination({ hasMore, nextCount, label, href, onMore, status = "idle", errorText, onRetry, retryLabel = "Try again", announcement, className }: PaginationProps) {
  const cls = `ui-pagination${className ? ` ${className}` : ""}`;
  const text = label ?? (nextCount !== undefined && nextCount > 0 ? `Show ${nextCount} more` : "Show more");
  const live = <span className="sr-only" aria-live="polite">{status === "loading" ? "Loading" : announcement ?? ""}</span>;

  if (status === "error") {
    return (
      <div className={cls} data-status="error">
        <p className="ui-pagination__error" role="alert">{errorText ?? "The next items could not load."}</p>
        {onRetry ? <button className="btn btn-secondary btn-md" type="button" onClick={onRetry}>{retryLabel}</button> : null}
      </div>
    );
  }
  if (!hasMore) return announcement ? <div className={cls}>{live}</div> : null;

  const loading = status === "loading";
  return (
    <div className={cls} data-status={status}>
      {href && !onMore
        ? <Link className="btn btn-secondary btn-md" href={href}>{text}</Link>
        : (
          <button aria-busy={loading || undefined} aria-disabled={loading || undefined} className="btn btn-secondary btn-md" type="button" onClick={loading ? undefined : onMore}>
            {loading ? <span aria-hidden="true" className="ui-pagination__spin" /> : null}
            <span>{text}</span>
          </button>
        )}
      {live}
    </div>
  );
}
