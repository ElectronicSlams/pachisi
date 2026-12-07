"use client";

import { useId, useRef, type ChangeEvent, type FormEvent } from "react";
import { AppIcon } from "./icons";

export type SearchFieldProps = {
  /** The field's name: "Find a model". Printed above the field unless hideLabel. */
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** Speak the label without printing it, when the screen title already names the search. Default false. */
  readonly hideLabel?: boolean;
  /** Runs after the clear control empties the field. The field is emptied with onChange("") either way. */
  readonly onClear?: () => void;
  /** Spoken label of the clear control. Default "Clear the search". */
  readonly clearLabel?: string;
  /** One line when nothing matches: "No models match." The host decides when; omit otherwise. */
  readonly emptyLine?: string | null;
  /** Enter pressed in the field. */
  readonly onSubmit?: () => void;
};

/** A search field: label, the field, a clear control while there is text, and a one-line empty result. */
export function SearchField({ label, value, onChange, hideLabel = false, onClear, clearLabel = "Clear the search", emptyLine, onSubmit }: SearchFieldProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const clear = () => {
    onChange("");
    onClear?.();
    input.current?.focus();
  };
  return (
    <form className="app-search" role="search" noValidate onSubmit={(event: FormEvent) => { event.preventDefault(); onSubmit?.(); }}>
      <label className={hideLabel ? "app-sr" : "app-label"} htmlFor={id}>{label}</label>
      <div className="app-search__row">
        <input
          ref={input}
          id={id}
          className="app-input app-search__input"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={value}
          aria-describedby={emptyLine ? `${id}-empty` : undefined}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        />
        {value ? (
          <button type="button" className="app-icon-button app-search__clear" aria-label={clearLabel} onClick={clear}>
            <AppIcon name="close" />
          </button>
        ) : null}
      </div>
      {emptyLine ? <p className="app-search__empty" id={`${id}-empty`} role="status">{emptyLine}</p> : null}
    </form>
  );
}

export type ViewSwitchOption<V extends string = string> = { readonly value: V; readonly label: string };

export type ViewSwitchProps<V extends string = string> = {
  /** Spoken name of the choice: "View". Not printed. */
  readonly label: string;
  /** Two or three views: "Board" and "Moves"; "List", "Grid" and "Record". */
  readonly options: readonly ViewSwitchOption<V>[];
  readonly value: V;
  readonly onChange: (value: V) => void;
  /** Stretch to the row's width. Default true. */
  readonly grow?: boolean;
};

/**
 * A segmented switch between two or three views of the same thing. Native radio buttons: Tab reaches the
 * chosen view, the arrow keys move and choose. Segments wrap at large text rather than clip.
 */
export function ViewSwitch<V extends string>({ label, options, value, onChange, grow = true }: ViewSwitchProps<V>) {
  const name = useId();
  return (
    <fieldset className={`app-view-switch${grow ? " app-view-switch--grow" : ""}`}>
      <legend className="app-sr">{label}</legend>
      <div className="app-view-switch__options">
        {options.map((option) => {
          const on = option.value === value;
          return (
            <label key={option.value} className={`app-view-switch__option${on ? " app-view-switch__option--on" : ""}`}>
              <input type="radio" name={name} value={option.value} checked={on} onChange={() => onChange(option.value)} />
              <span>{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
