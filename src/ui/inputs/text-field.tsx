"use client";

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";

export type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "value" | "defaultValue" | "onChange" | "prefix"> & {
  readonly label: ReactNode;
  readonly value: string;
  /** Receives the new text. The host owns the value. */
  readonly onValueChange?: (value: string) => void;
  /** A hint under the field ("Leave it empty and your handle is used."). */
  readonly hint?: ReactNode;
  readonly error?: ReactNode;
  /** Fixed text drawn before the input, e.g. "eslams.com/". Hidden from assistive technology. */
  readonly prefix?: string;
  /** Show "4 / 50" beside the label. Needs maxLength. */
  readonly showCount?: boolean;
  readonly className?: string;
};

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, value, onValueChange, hint, error, prefix, showCount = false, maxLength, id, className = "", "aria-describedby": describedBy, ...inputProps },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const ariaDescribedBy = [describedBy, hintId, errorId].filter(Boolean).join(" ") || undefined;
  const counting = showCount && typeof maxLength === "number";
  const atLimit = counting && value.length >= maxLength;
  const input = (
    <input
      {...inputProps}
      ref={ref}
      id={inputId}
      className={`ui-text-field__input${error ? " is-invalid" : ""}`}
      value={value}
      maxLength={maxLength}
      onChange={(event) => onValueChange?.(event.currentTarget.value)}
      aria-describedby={ariaDescribedBy}
      aria-invalid={error ? true : inputProps["aria-invalid"]}
    />
  );
  return (
    <div className={`ui-text-field ${className}`.trim()}>
      <label className="ui-text-field__label" htmlFor={inputId}>
        <span>{label}</span>
        {counting ? <span className="ui-text-field__count mono" aria-hidden="true">{value.length} / {maxLength}</span> : null}
      </label>
      {prefix ? (
        <div className="ui-text-field__prefixed">
          <span aria-hidden="true">{prefix}</span>
          {input}
        </div>
      ) : input}
      {hint ? <p className="ui-text-field__hint" id={hintId}>{hint}</p> : null}
      {error ? <p className="ui-text-field__error" id={errorId}>{error}</p> : null}
      {counting ? <span className="sr-only" aria-live="polite">{atLimit ? `${maxLength} character limit reached.` : ""}</span> : null}
    </div>
  );
});
