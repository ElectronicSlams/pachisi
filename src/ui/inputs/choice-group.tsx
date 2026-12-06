"use client";

import { useId, type ReactNode } from "react";

export type ChoiceOption = {
  readonly value: string;
  readonly label: ReactNode;
  readonly description?: ReactNode;
  readonly disabled?: boolean;
  /** Extra content under the description, such as a review tag. */
  readonly note?: ReactNode;
};

type ChoiceGroupBase = {
  readonly legend: ReactNode;
  /** A line under the legend. */
  readonly hint?: ReactNode;
  /** A tag under the hint, e.g. "Proposed, needs privacy review". */
  readonly tag?: ReactNode;
  readonly options: readonly ChoiceOption[];
  readonly error?: ReactNode;
  readonly disabled?: boolean;
  /** Input name; generated when omitted so two groups never collide. */
  readonly name?: string;
  readonly className?: string;
};

export type ChoiceGroupProps =
  | (ChoiceGroupBase & {
    readonly mode?: "single";
    readonly value: string | null;
    readonly onValueChange?: (value: string) => void;
  })
  | (ChoiceGroupBase & {
    readonly mode: "multiple";
    readonly value: readonly string[];
    readonly onValueChange?: (value: readonly string[]) => void;
  });

export function ChoiceGroup(props: ChoiceGroupProps) {
  const { legend, hint, tag, options, error, disabled = false, name, className = "" } = props;
  const generated = useId();
  const groupName = name ?? `choice-${generated}`;
  const hintId = hint ? `${generated}-hint` : undefined;
  const errorId = error ? `${generated}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  const multiple = props.mode === "multiple";

  function isChecked(value: string): boolean {
    return props.mode === "multiple" ? props.value.includes(value) : props.value === value;
  }

  function change(value: string, checked: boolean) {
    if (props.mode === "multiple") {
      const next = checked ? [...props.value.filter((item) => item !== value), value] : props.value.filter((item) => item !== value);
      props.onValueChange?.(next);
      return;
    }
    if (checked) props.onValueChange?.(value);
  }

  return (
    <fieldset
      className={`ui-choice-group ${className}`.trim()}
      aria-describedby={describedBy}
      aria-invalid={error ? true : undefined}
      disabled={disabled}
    >
      <legend className="ui-choice-group__legend">{legend}</legend>
      {hint ? <p className="ui-choice-group__hint" id={hintId}>{hint}</p> : null}
      {tag ? <p className="ui-choice-group__tag">{tag}</p> : null}
      {options.map((option) => (
        <label className="ui-choice-group__option" data-disabled={option.disabled ? "true" : undefined} key={option.value}>
          <input
            type={multiple ? "checkbox" : "radio"}
            name={groupName}
            value={option.value}
            checked={isChecked(option.value)}
            disabled={option.disabled}
            onChange={(event) => change(option.value, event.currentTarget.checked)}
          />
          <span>
            <span className="ui-choice-group__label">{option.label}</span>
            {option.description ? <span className="ui-choice-group__description">{option.description}</span> : null}
            {option.note ? <span className="ui-choice-group__note">{option.note}</span> : null}
          </span>
        </label>
      ))}
      {error ? <p className="ui-choice-group__error" id={errorId} role="alert">{error}</p> : null}
    </fieldset>
  );
}
