"use client";

import { useId, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { AppIcon } from "./icons";
import { SIGN_IN_COPY } from "./copy";
import { AppButton } from "./shell";
import { VISIBILITY_LABEL, VISIBILITY_OPTION_LABELS, type AppVisibility } from "./types";

export type SignInProvider = "google" | "github" | "apple" | "email";

export type ProviderButtonProps = {
  readonly provider: SignInProvider;
  /** "Continue with Google". Text only: no provider marks in pachisi. */
  readonly label: string;
  readonly onPress: () => void;
  readonly busy?: boolean;
  readonly disabled?: boolean;
};

/** A sign-in method button. Outlined, full width, text only. */
export function ProviderButton({ provider, label, onPress, busy = false, disabled = false }: ProviderButtonProps) {
  return (
    <button type="button" className="app-provider-button" data-provider={provider} disabled={disabled || busy} aria-busy={busy || undefined} onClick={() => onPress()}>
      {label}
    </button>
  );
}

type FieldBase = {
  readonly label: string;
  readonly error?: string | null;
  readonly submitLabel: string;
  readonly onSubmit: () => void;
  readonly busy?: boolean;
};

export type EmailStepProps = FieldBase & {
  readonly value: string;
  readonly onChange: (value: string) => void;
};

/** One field and one button. The error is one line under the field. */
export function EmailStep({ label, value, onChange, error, submitLabel, onSubmit, busy = false }: EmailStepProps) {
  const id = useId();
  return (
    <form className="app-form" noValidate onSubmit={(event: FormEvent) => { event.preventDefault(); onSubmit(); }}>
      <label className="app-label" htmlFor={id}>{label}</label>
      <input
        id={id}
        className={`app-input${error ? " app-input--error" : ""}`}
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
      />
      {error ? <p className="app-field-error" id={`${id}-error`} role="alert">{error}</p> : null}
      <AppButton type="submit" busy={busy}>{submitLabel}</AppButton>
    </form>
  );
}

export type CodeEntryProps = {
  /** "Code from your email", "Code from your authenticator app". */
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** Called when the last digit lands. */
  readonly onComplete?: (code: string) => void;
  readonly length?: number;
  readonly error?: string | null;
  readonly busy?: boolean;
  /** "one-time-code" for email codes; authenticator codes use the same. */
  readonly autoComplete?: string;
  /** A control under the boxes: "Send a new code". */
  readonly action?: ReactNode;
};

/** Six digit boxes over one real input, so paste and one-time-code autofill work. */
export function CodeEntry({ label, value, onChange, onComplete, length = 6, error, busy = false, autoComplete = "one-time-code", action }: CodeEntryProps) {
  const id = useId();
  const digits = value.replace(/\D/gu, "").slice(0, length);
  return (
    <div className="app-form">
      <label className="app-label" htmlFor={id}>{label}</label>
      <div className={`app-code${error ? " app-code--error" : ""}`}>
        <input
          id={id}
          className="app-code__input"
          inputMode="numeric"
          autoComplete={autoComplete}
          pattern="[0-9]*"
          maxLength={length}
          value={digits}
          disabled={busy}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            const next = event.target.value.replace(/\D/gu, "").slice(0, length);
            onChange(next);
            if (next.length === length) onComplete?.(next);
          }}
        />
        <span className="app-code__boxes" aria-hidden="true">
          {Array.from({ length }, (_, index) => (
            <span key={index} className={`app-code__box${index === digits.length ? " app-code__box--next" : ""}`}>{digits[index] ?? ""}</span>
          ))}
        </span>
      </div>
      {error ? <p className="app-field-error" id={`${id}-error`} role="alert">{error}</p> : null}
      {action}
    </div>
  );
}

export type DisplayNameStepProps = Omit<FieldBase, "submitLabel"> & {
  /** Label of the form's own submit button. Required unless showSubmit is false. */
  readonly submitLabel?: string;
  /** False: no submit button of its own, for a host that puts the continue control elsewhere (Enter still submits). Default true. */
  readonly showSubmit?: boolean;
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** Offer another generated name. */
  readonly onShuffle?: () => void;
  readonly shuffleLabel?: string;
};

/** The name other people see. A field, a shuffle control and the continue button. */
export function DisplayNameStep({ label, value, onChange, onShuffle, shuffleLabel = "Another name", error, submitLabel, onSubmit, busy = false, showSubmit = true }: DisplayNameStepProps) {
  const id = useId();
  return (
    <form className="app-form" noValidate onSubmit={(event: FormEvent) => { event.preventDefault(); onSubmit(); }}>
      <label className="app-label" htmlFor={id}>{label}</label>
      <div className="app-input-row">
        <input
          id={id}
          className={`app-input${error ? " app-input--error" : ""}`}
          autoComplete="nickname"
          autoCapitalize="none"
          spellCheck={false}
          value={value}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        />
        {onShuffle ? (
          <button type="button" className="app-icon-button app-icon-button--outlined" aria-label={shuffleLabel} onClick={() => onShuffle()}>
            <AppIcon name="shuffle" />
          </button>
        ) : null}
      </div>
      {error ? <p className="app-field-error" id={`${id}-error`} role="alert">{error}</p> : null}
      {showSubmit && submitLabel ? <AppButton type="submit" busy={busy}>{submitLabel}</AppButton> : null}
    </form>
  );
}

export type VisibilityChoiceProps = {
  /** null: nothing chosen yet. The kit never presets it; the default is a privacy decision. */
  readonly value: AppVisibility | null;
  readonly onChange: (value: AppVisibility) => void;
  readonly options?: readonly AppVisibility[];
  /** One line, only after the person tried to continue without choosing. */
  readonly error?: string | null;
  readonly disabled?: boolean;
};

/** "Who can see your games": three options whose labels stand on their own. */
export function VisibilityChoice({ value, onChange, options = ["everyone", "followers", "only-you"], error, disabled = false }: VisibilityChoiceProps) {
  const id = useId();
  return (
    <fieldset className={`app-choice${error ? " app-choice--error" : ""}`} aria-describedby={error ? `${id}-error` : undefined} disabled={disabled}>
      <legend className="app-label">{VISIBILITY_LABEL}</legend>
      <div className="app-choice__options">
        {options.map((option) => (
          <label key={option} className={`app-choice__option${value === option ? " app-choice__option--on" : ""}`}>
            <input type="radio" name={id} value={option} checked={value === option} onChange={() => onChange(option)} />
            <span className="app-choice__radio" aria-hidden="true" />
            <span>{VISIBILITY_OPTION_LABELS[option]}</span>
          </label>
        ))}
      </div>
      {error ? <p className="app-field-error" id={`${id}-error`} role="alert">{error}</p> : null}
    </fieldset>
  );
}

export type TextFieldProps = {
  /** The field's name, printed above it: "Bio", "Location". */
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** Print SIGN_IN_COPY.optional ("optional") after the label. Default false. */
  readonly optional?: boolean;
  /** One line under the field, only when something is wrong. */
  readonly error?: string | null;
  /** Several lines (a bio). Default false. */
  readonly multiline?: boolean;
  readonly autoComplete?: string;
  readonly maxLength?: number;
  readonly disabled?: boolean;
};

/**
 * A plain text field: the label, the field and an error line. No hint line: a hint explains, and the copy
 * rules allow none. For account extras (bio, location) in AccountSetupScreen's `extra` and settings.
 */
export function TextField({ label, value, onChange, optional = false, error, multiline = false, autoComplete = "off", maxLength, disabled = false }: TextFieldProps) {
  const id = useId();
  const shared = {
    id,
    className: `app-input app-text-field__input${error ? " app-input--error" : ""}`,
    value,
    autoComplete,
    maxLength,
    disabled,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
  } as const;
  return (
    <div className="app-text-field">
      <label className="app-label" htmlFor={id}>{label}{optional ? <span className="app-text-field__optional">{SIGN_IN_COPY.optional}</span> : null}</label>
      {multiline
        ? <textarea {...shared} rows={3} onChange={(event: ChangeEvent<HTMLTextAreaElement>) => onChange(event.target.value)} />
        : <input {...shared} type="text" onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)} />}
      {error ? <p className="app-field-error" id={`${id}-error`} role="alert">{error}</p> : null}
    </div>
  );
}

/** The legal line at sign-in, with the host's links inside. The only sentence of its kind allowed. */
export function LegalLine({ children }: { readonly children: ReactNode }) {
  return <p className="app-legal">{children}</p>;
}
