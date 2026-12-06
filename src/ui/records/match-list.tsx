"use client";

import type { ReactNode } from "react";
import { MatchRow, type MatchRowData, type MatchRowProps, type MatchRowVariant } from "./match-row";

export type MatchListStatus = "ready" | "loading" | "empty" | "filtered-empty" | "failed";

export type MatchListAction = { readonly label: string; readonly onClick: () => void };

export type MatchListProps = {
  readonly items: readonly MatchRowData[];
  /** Row and group style. See MatchRow. */
  readonly variant?: MatchRowVariant;
  /** Groups consecutive items that share a key, in the order given. Omit for no grouping. */
  readonly groupKey?: (item: MatchRowData) => string;
  /** Heading for a group ("Today", "4 Dec 2026", "Played 15 Nov 2026", "November 2026"). Taken from the group's first item. */
  readonly groupLabel?: (item: MatchRowData) => string;
  /** Quieter second line of a group heading (archive: the day of the week). */
  readonly groupDetail?: (item: MatchRowData) => string | undefined;
  readonly groupHeadingLevel?: 2 | 3 | 4;
  /** Optional list heading. */
  readonly title?: ReactNode;
  readonly titleId?: string;
  readonly headingLevel?: 2 | 3;
  /** Freshness sentence beside the heading ("Last match played 6 minutes ago."). */
  readonly note?: ReactNode;
  /** Results are hidden unless this is true (home variant). */
  readonly showResults?: boolean;
  /** Supplying this shows the "Show results" toggle. */
  readonly onShowResultsChange?: (next: boolean) => void;
  readonly status?: MatchListStatus;
  readonly loadingLabel?: string;
  readonly emptyTitle?: string;
  readonly emptyText?: ReactNode;
  readonly emptyAction?: ReactNode;
  readonly failedTitle?: string;
  readonly failedText?: ReactNode;
  readonly onRetry?: () => void;
  /** Says which filters left nothing ("No matches fit Backgammon with draws."). */
  readonly filteredEmptyTitle?: string;
  readonly filteredEmptyText?: ReactNode;
  /** One action per filter that can be dropped. */
  readonly filteredEmptyActions?: readonly MatchListAction[];
  /** Per-row extras: home staging, log audience and owner actions. */
  readonly rowProps?: (item: MatchRowData) => Omit<MatchRowProps, "match" | "variant" | "showResults" | "now">;
  /** Replace the row (for example with a MatchPoster for a few-item proof form). */
  readonly renderItem?: (item: MatchRowData) => ReactNode;
  /** Below the list: a Pagination or an "Earlier matches" link. */
  readonly more?: ReactNode;
  readonly now?: number;
  readonly className?: string;
};

type Group = { readonly key: string; readonly label?: string; readonly detail?: string; readonly items: MatchRowData[] };

export function groupMatches(items: readonly MatchRowData[], groupKey?: (item: MatchRowData) => string, groupLabel?: (item: MatchRowData) => string, groupDetail?: (item: MatchRowData) => string | undefined): Group[] {
  if (!groupKey) return items.length ? [{ key: "all", items: [...items] }] : [];
  const groups: Group[] = [];
  for (const item of items) {
    const key = groupKey(item);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(item);
    else groups.push({ key, label: groupLabel ? groupLabel(item) : key, detail: groupDetail?.(item), items: [item] });
  }
  return groups;
}

export function MatchList({
  items,
  variant = "home",
  groupKey,
  groupLabel,
  groupDetail,
  groupHeadingLevel = 3,
  title,
  titleId,
  headingLevel = 2,
  note,
  showResults = false,
  onShowResultsChange,
  status = "ready",
  loadingLabel = "Loading matches…",
  emptyTitle = "No matches have been published yet.",
  emptyText = "Finished matches appear here once they are verified. Until then, you can play a model yourself.",
  emptyAction,
  failedTitle = "The match list could not load.",
  failedText = "Nothing is lost: the matches are still published. Check your connection and try again.",
  onRetry,
  filteredEmptyTitle = "No matches fit these filters.",
  filteredEmptyText = "Each filter can be dropped on its own.",
  filteredEmptyActions = [],
  rowProps,
  renderItem,
  more,
  now,
  className,
}: MatchListProps) {
  const Heading = headingLevel === 3 ? "h3" : "h2";
  const GroupHeading = groupHeadingLevel === 2 ? "h2" : groupHeadingLevel === 4 ? "h4" : "h3";
  const ready = status === "ready" && items.length > 0;
  const shownStatus: MatchListStatus = status === "ready" && items.length === 0 ? "empty" : status;
  const groups = ready ? groupMatches(items, groupKey, groupLabel, groupDetail) : [];

  return (
    <div className={`ui-match-list${className ? ` ${className}` : ""}`} data-variant={variant} data-status={shownStatus}>
      {title || note || onShowResultsChange ? (
        <div className="ui-match-list__head">
          {title ? <Heading className="ui-match-list__title" id={titleId}>{title}</Heading> : null}
          {note || (onShowResultsChange && ready) ? (
            <p className="ui-match-list__note">
              {note ? <span>{note}</span> : null}
              {onShowResultsChange && ready ? (
                <button aria-pressed={showResults} className="ui-match-list__toggle" type="button" onClick={() => onShowResultsChange(!showResults)}>Show results</button>
              ) : null}
            </p>
          ) : null}
        </div>
      ) : null}

      {groups.map((group) => (
        <section className="ui-match-list__group" key={group.key}>
          {groupKey ? (
            <GroupHeading className="ui-match-list__group-heading">
              {group.label}
              {group.detail ? <span className="ui-match-list__group-detail">{group.detail}</span> : null}
            </GroupHeading>
          ) : null}
          <ol className="ui-match-list__rows">
            {group.items.map((item) => (
              <li className="ui-match-list__item" key={item.id}>
                {renderItem ? renderItem(item) : <MatchRow {...rowProps?.(item)} match={item} now={now} showResults={showResults} variant={variant} />}
              </li>
            ))}
          </ol>
        </section>
      ))}

      {shownStatus === "loading" ? (
        <div aria-busy="true" className="ui-match-list__loading">
          <span aria-hidden="true" className="ui-match-list__skeleton" />
          <span aria-hidden="true" className="ui-match-list__skeleton" />
          <span aria-hidden="true" className="ui-match-list__skeleton" />
          <span className="ui-match-list__loading-label" role="status">{loadingLabel}</span>
        </div>
      ) : null}

      {shownStatus === "empty" ? (
        <div className="ui-match-list__state" role="status">
          <p className="ui-match-list__state-title">{emptyTitle}</p>
          {emptyText ? <p className="ui-match-list__state-text">{emptyText}</p> : null}
          {emptyAction ? <div className="ui-match-list__state-actions">{emptyAction}</div> : null}
        </div>
      ) : null}

      {shownStatus === "filtered-empty" ? (
        <div className="ui-match-list__state" role="status">
          <p className="ui-match-list__state-title">{filteredEmptyTitle}</p>
          {filteredEmptyText ? <p className="ui-match-list__state-text">{filteredEmptyText}</p> : null}
          {filteredEmptyActions.length ? (
            <div className="ui-match-list__state-actions">
              {filteredEmptyActions.map((action) => <button className="btn btn-secondary btn-md" key={action.label} type="button" onClick={action.onClick}>{action.label}</button>)}
            </div>
          ) : null}
        </div>
      ) : null}

      {shownStatus === "failed" ? (
        <div className="ui-match-list__state" data-tone="failed" role="alert">
          <p className="ui-match-list__state-title">{failedTitle}</p>
          {failedText ? <p className="ui-match-list__state-text">{failedText}</p> : null}
          {onRetry ? <div className="ui-match-list__state-actions"><button className="btn btn-secondary btn-md" type="button" onClick={onRetry}>Try again</button></div> : null}
        </div>
      ) : null}

      {ready && more ? <div className="ui-match-list__more">{more}</div> : null}
    </div>
  );
}
