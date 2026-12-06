"use client";

import { forwardRef, useId, type ReactNode, type TextareaHTMLAttributes } from "react";

export type TextAreaFieldProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className" | "value" | "defaultValue" | "onChange"> & {
  readonly label: ReactNode;
  readonly value: string;
  /** Receives the new text. The host owns the value. */
  readonly onValueChange?: (value: string) => void;
  readonly hint?: ReactNode;
  readonly error?: ReactNode;
  /** Show "97 / 160" beside the label. Needs maxLength. Defaults to true when maxLength is set. */
  readonly showCount?: boolean;
  readonly className?: string;
};

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(function TextAreaField(
  { label, value, onValueChange, hint, error, showCount, maxLength, id, rows = 3, dir = "auto", className = "", "aria-describedby": describedBy, ...areaProps },
  ref,
) {
  const generatedId = useId();
  const areaId = id ?? generatedId;
  const hintId = hint ? `${areaId}-hint` : undefined;
  const errorId = error ? `${areaId}-error` : undefined;
  const ariaDescribedBy = [describedBy, hintId, errorId].filter(Boolean).join(" ") || undefined;
  const counting = (showCount ?? typeof maxLength === "number") && typeof maxLength === "number";
  const atLimit = counting && value.length >= maxLength;
  return (
    <div className={`ui-text-field ui-text-area-field ${className}`.trim()}>
      <label className="ui-text-field__label" htmlFor={areaId}>
        <span>{label}</span>
        {counting ? <span className="ui-text-field__count mono" aria-hidden="true">{value.length} / {maxLength}</span> : null}
      </label>
      <textarea
        {...areaProps}
        ref={ref}
        id={areaId}
        rows={rows}
        dir={dir}
        className={`ui-text-field__input ui-text-area-field__input${error ? " is-invalid" : ""}`}
        value={value}
        maxLength={maxLength}
        onChange={(event) => onValueChange?.(event.currentTarget.value)}
        aria-describedby={ariaDescribedBy}
        aria-invalid={error ? true : areaProps["aria-invalid"]}
      />
      {hint ? <p className="ui-text-field__hint" id={hintId}>{hint}</p> : null}
      {error ? <p className="ui-text-field__error" id={errorId}>{error}</p> : null}
      {counting ? <span className="sr-only" aria-live="polite">{atLimit ? `${maxLength} character limit reached.` : ""}</span> : null}
    </div>
  );
});
