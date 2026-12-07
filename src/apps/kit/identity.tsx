"use client";

import type { ReactNode } from "react";
import { Avatar } from "../../ui/avatar";
import { formatModelDisplayName } from "../../lib/model-names";
import { providerInitials } from "../../lib/provider-initials";
import { RuledRow } from "./rows";
import type { AppModel, AppRecord } from "./types";

/** Fallback when a host sends a model with no usable name. Never the raw id. */
export const UNKNOWN_MODEL_NAME = "Unknown model";

/** The display name the apps show for a model: formatted, maker prefix dropped, never the raw id. */
export function modelDisplayName(model: AppModel): string {
  const name = model.name?.trim();
  if (!name || name === model.id) return UNKNOWN_MODEL_NAME;
  return formatModelDisplayName(name, model.makerName ?? null);
}

/** Initials for the avatar: the maker's when known, else the model's own name. */
export function modelInitials(model: AppModel): string {
  const maker = model.makerName?.trim();
  if (maker) return providerInitials(maker);
  const name = modelDisplayName(model);
  return name === UNKNOWN_MODEL_NAME ? "?" : providerInitials(name);
}

/** Initials avatar for a model. Decorative: the name always sits beside it. No logos. */
export function ModelAvatar({ model, size = "md" }: { readonly model: AppModel; readonly size?: "md" | "lg" }) {
  return (
    <Avatar
      decorative
      name={modelDisplayName(model)}
      className={`app-avatar app-avatar--${size}`}
      style={{ background: "var(--app-paper-2)", color: "var(--app-ink)" }}
      fallback={modelInitials(model)}
    />
  );
}

export type ModelIdentityProps = {
  readonly model: AppModel;
  /** "inline": avatar and name on one line. "stacked": name over maker. */
  readonly layout?: "inline" | "stacked";
};

/** A model's avatar, display name and maker. A missing maker drops the maker line. */
export function ModelIdentity({ model, layout = "stacked" }: ModelIdentityProps) {
  const maker = model.makerName?.trim();
  return (
    <span className={`app-identity app-identity--${layout}`}>
      <ModelAvatar model={model} />
      <span className="app-identity__text">
        <span className="app-identity__name">{modelDisplayName(model)}</span>
        {layout === "stacked" && maker ? <span className="app-identity__maker">{maker}</span> : null}
      </span>
    </span>
  );
}

export const MODEL_STATUS_LABELS = { unavailable: "Unavailable", retired: "Retired" } as const;

/** Whether a record shows draws: the explicit choice, else only when the record carries a draw count. */
export function recordShowsDraws(record: AppRecord | null | undefined, draws?: boolean): boolean {
  return draws ?? record?.drawn !== undefined;
}

/** Games in a record, draws included only when they are shown. */
function recordTotal(record: AppRecord, draws: boolean): number {
  return record.won + record.lost + (draws ? record.drawn ?? 0 : 0);
}

/**
 * "3 won, 1 lost, 2 drawn", or the never-played line. Counts only.
 * draws: false (or a record without `drawn`) gives "3 won, 1 lost", for games that cannot draw (Go).
 */
export function recordText(record: AppRecord | null | undefined, neverPlayed = "Not played yet", options: { readonly draws?: boolean } = {}): string {
  const draws = recordShowsDraws(record, options.draws);
  if (!record || recordTotal(record, draws) === 0) return neverPlayed;
  return draws ? `${record.won} won, ${record.lost} lost, ${record.drawn ?? 0} drawn` : `${record.won} won, ${record.lost} lost`;
}

export type OpponentRowProps = {
  readonly model: AppModel;
  /** The person's own record against this model. Omit or zero for never played. */
  readonly record?: AppRecord | null;
  readonly onPress?: () => void;
  readonly href?: string;
  /** The opponent currently chosen. */
  readonly selected?: boolean;
  /** False: no record line at all, for games whose results are not counted (Hold'em). Default true. */
  readonly showRecord?: boolean;
  /** False: no draw count, for games that cannot draw (Go). Default: shown when the record has `drawn`. */
  readonly draws?: boolean;
};

/** A model in the opponent list: avatar, name, maker, and either the person's record or a status. */
export function OpponentRow({ model, record, onPress, href, selected = false, showRecord = true, draws }: OpponentRowProps) {
  const status = model.status ?? "ready";
  const maker = model.makerName?.trim();
  const trailing = status === "ready" ? null : <span className="app-row__status">{MODEL_STATUS_LABELS[status]}</span>;
  return (
    <RuledRow
      lead={<ModelAvatar model={model} />}
      trailing={trailing}
      onPress={onPress}
      href={href}
      current={selected}
      unavailable={status !== "ready"}
    >
      <span className="app-row__title">{modelDisplayName(model)}</span>
      {maker || showRecord ? (
        <span className="app-row__meta">
          {maker ? <span>{maker}</span> : null}
          {showRecord ? <span>{recordText(record, undefined, { draws })}</span> : null}
        </span>
      ) : null}
    </RuledRow>
  );
}

export type ModelHeaderProps = {
  readonly model: AppModel;
  /** The person's own record against this model. Counts only. */
  readonly record?: AppRecord | null;
  readonly recordLabels?: { readonly won: string; readonly lost: string; readonly drawn?: string };
  /** Shown instead of counts when there are no games. Default "Not played yet". */
  readonly neverPlayedLine?: string;
  /** The primary action, usually <AppButton>Play Chess</AppButton>; omitted for retired models. */
  readonly action?: ReactNode;
  readonly headingLevel?: 1 | 2;
  /** False: no counts and no never-played line, for games whose results are not counted (Hold'em). Default true. */
  readonly showRecord?: boolean;
  /** False: Won and Lost only, for games that cannot draw (Go). Default: shown when the record has `drawn`. */
  readonly draws?: boolean;
};

/** Top of a model page: avatar, name, maker, status and the person's record against it. */
export function ModelHeader({ model, record, recordLabels = { won: "Won", lost: "Lost", drawn: "Drawn" }, neverPlayedLine = "Not played yet", action, headingLevel = 1, showRecord = true, draws }: ModelHeaderProps) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const status = model.status ?? "ready";
  const maker = model.makerName?.trim();
  const withDraws = recordShowsDraws(record, draws);
  const played = record && recordTotal(record, withDraws) > 0;
  const keys = withDraws ? (["won", "lost", "drawn"] as const) : (["won", "lost"] as const);
  return (
    <section className="app-model-header">
      <div className="app-model-header__who">
        <ModelAvatar model={model} size="lg" />
        <div className="app-model-header__names">
          <Heading className="app-model-header__name">{modelDisplayName(model)}</Heading>
          {maker ? <p className="app-model-header__maker">{maker}</p> : null}
          {status !== "ready" ? <p className="app-model-header__status">{MODEL_STATUS_LABELS[status]}</p> : null}
        </div>
      </div>
      {!showRecord ? null : played ? (
        <dl className="app-record">
          {keys.map((key) => (
            <div key={key} className="app-record__cell"><dt>{recordLabels[key] ?? "Drawn"}</dt><dd>{record[key] ?? 0}</dd></div>
          ))}
        </dl>
      ) : <p className="app-model-header__never">{neverPlayedLine}</p>}
      {action && status === "ready" ? <div className="app-model-header__action">{action}</div> : null}
    </section>
  );
}
