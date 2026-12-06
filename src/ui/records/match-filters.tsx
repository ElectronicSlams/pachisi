"use client";

import type { ReactNode } from "react";

export type MatchFilterOption = { readonly value: string; readonly label: string };

export type MatchOutcomeFilter = "all" | "decisive" | "draws";

export type MatchFiltersProps = {
  /** Only games that are present in the list. Never counted. */
  readonly games: readonly MatchFilterOption[];
  readonly models: readonly MatchFilterOption[];
  /** Date choices the host can honour. Omit to hide the date filter. */
  readonly dates?: readonly MatchFilterOption[];
  /** Selected game value, or null for any game. */
  readonly game: string | null;
  readonly model: string | null;
  readonly outcome: MatchOutcomeFilter;
  readonly date?: string | null;
  readonly onGameChange: (value: string | null) => void;
  readonly onModelChange: (value: string | null) => void;
  readonly onOutcomeChange: (value: MatchOutcomeFilter) => void;
  readonly onDateChange?: (value: string | null) => void;
  /** Clears every filter. Shown only while one is set. */
  readonly onClear: () => void;
  /** A host sentence under the filters, for example why a game drops out when an outcome is chosen. */
  readonly note?: ReactNode;
  /** Distinguishes the controls' ids when two filter bars share a page. */
  readonly idPrefix?: string;
  readonly className?: string;
};

const OUTCOMES: readonly { readonly value: MatchOutcomeFilter; readonly label: string }[] = [
  { value: "all", label: "All" },
  { value: "decisive", label: "Decisive" },
  { value: "draws", label: "Draws" },
];

function Select({ id, label, anyLabel, options, value, onChange }: {
  readonly id: string;
  readonly label: string;
  readonly anyLabel: string;
  readonly options: readonly MatchFilterOption[];
  readonly value: string | null;
  readonly onChange: (value: string | null) => void;
}) {
  return (
    <div className="ui-match-filters__field">
      <label htmlFor={id}>{label}</label>
      <span className="ui-match-filters__control" data-set={value ? "true" : undefined}>
        <select id={id} value={value ?? ""} onChange={(event) => onChange(event.currentTarget.value || null)}>
          <option value="">{anyLabel}</option>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <svg aria-hidden="true" className="ui-match-filters__chevron" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" /></svg>
      </span>
    </div>
  );
}

/** Narrows a match list by game, model, outcome and date. The host keeps the choices in the URL. */
export function MatchFilters({ games, models, dates, game, model, outcome, date = null, onGameChange, onModelChange, onOutcomeChange, onDateChange, onClear, note, idPrefix = "match-filters", className }: MatchFiltersProps) {
  const anySet = Boolean(game || model || outcome !== "all" || date);
  return (
    <div className={`ui-match-filters${className ? ` ${className}` : ""}`}>
      <div aria-label="Filter matches" className="ui-match-filters__bar" role="group">
        <Select anyLabel="Any game" id={`${idPrefix}-game`} label="Game" options={games} value={game} onChange={onGameChange} />
        <Select anyLabel="Any model" id={`${idPrefix}-model`} label="Model" options={models} value={model} onChange={onModelChange} />
        <div className="ui-match-filters__field">
          <span id={`${idPrefix}-outcome`}>Outcome</span>
          <div aria-labelledby={`${idPrefix}-outcome`} className="ui-match-filters__segments" role="group">
            {OUTCOMES.map((option) => (
              <button aria-pressed={outcome === option.value} key={option.value} type="button" onClick={() => onOutcomeChange(option.value)}>{option.label}</button>
            ))}
          </div>
        </div>
        {dates && onDateChange ? <Select anyLabel="Any date" id={`${idPrefix}-date`} label="Played on" options={dates} value={date} onChange={onDateChange} /> : null}
        {anySet ? <button className="btn btn-ghost btn-md ui-match-filters__clear" type="button" onClick={onClear}>Clear filters</button> : null}
      </div>
      {note ? <p className="ui-match-filters__note">{note}</p> : null}
    </div>
  );
}
