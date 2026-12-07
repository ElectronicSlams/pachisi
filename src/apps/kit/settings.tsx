"use client";

import type { ReactNode } from "react";
import { AppIcon } from "./icons";
import { RuledList, RuledRow, SectionHeader } from "./rows";
import { APP_THEME_LABELS, APP_THEMES, type AppThemeChoice } from "./types";

export type SettingsRowProps = {
  readonly label: string;
  /** The current value, as a word or two: "On", "Classic Dark", "Everyone". */
  readonly value?: string;
  readonly onPress?: () => void;
  readonly href?: string;
  /** Opens outside the app (the browser): adds an external mark. */
  readonly external?: boolean;
  readonly tone?: "default" | "danger";
};

/** A settings entry: label, value, and the row is the control. Built on the ruled row. */
export function SettingsRow({ label, value, onPress, href, external = false, tone = "default" }: SettingsRowProps) {
  const trailing = value || external
    ? <span className="app-settings-value">{value}{external ? <AppIcon name="external" /> : null}</span>
    : null;
  return <RuledRow onPress={onPress} href={href} trailing={trailing} tone={tone}>{label}</RuledRow>;
}

export type SwitchRowProps = {
  readonly label: string;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
  readonly disabled?: boolean;
};

/** An on/off setting (sound, haptics, coordinates). A real switch, announced on and off. */
export function SwitchRow({ label, checked, onChange, disabled = false }: SwitchRowProps) {
  return (
    <li className="app-row">
      <button type="button" role="switch" aria-checked={checked} className="app-row__control" disabled={disabled} onClick={() => onChange(!checked)}>
        <span className="app-row__main">{label}</span>
        <span className="app-row__trailing"><span className={`app-switch${checked ? " app-switch--on" : ""}`} aria-hidden="true" /></span>
      </button>
    </li>
  );
}

/** The sound setting: a SwitchRow with the one label. */
export function SoundSwitch({ checked, onChange, label = "Sound" }: { readonly checked: boolean; readonly onChange: (checked: boolean) => void; readonly label?: string }) {
  return <SwitchRow label={label} checked={checked} onChange={onChange} />;
}

export type ThemePickerProps = {
  readonly value: AppThemeChoice;
  readonly onChange: (theme: AppThemeChoice) => void;
  /** Accessible name of the group. Default "Appearance". */
  readonly label?: string;
};

/** "Match my phone" and the six themes, each with a swatch of its paper and board. */
export function ThemePicker({ value, onChange, label = "Appearance" }: ThemePickerProps) {
  const choices: readonly AppThemeChoice[] = ["system", ...APP_THEMES];
  return (
    <div className="app-theme-picker" role="radiogroup" aria-label={label}>
      <ul className="app-rows">
        {choices.map((choice) => (
          <li key={choice} className={`app-row${value === choice ? " app-row--current" : ""}`}>
            <button type="button" role="radio" aria-checked={value === choice} className="app-row__control" onClick={() => onChange(choice)}>
              <span className="app-row__lead"><span className={`app-swatch app-theme-${choice}`} aria-hidden="true"><i /><i /><i /><i /></span></span>
              <span className="app-row__main">{APP_THEME_LABELS[choice]}</span>
              <span className="app-row__trailing"><span className={`app-radio${value === choice ? " app-radio--on" : ""}`} aria-hidden="true" /></span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export type NotificationsState = "not-asked" | "on" | "off";
export const NOTIFICATION_STATE_LABELS: Readonly<Record<NotificationsState, string>> = {
  "not-asked": "Not asked yet",
  on: "On",
  off: "Off",
};

export type NotificationsRowProps = {
  readonly state: NotificationsState;
  readonly label?: string;
  /** Opens the phone's settings when the phone has them off. */
  readonly onOpenPhoneSettings?: () => void;
  readonly openLabel?: string;
};

/** Notifications as a state, with the one control that can change it. */
export function NotificationsRow({ state, label = "Notifications", onOpenPhoneSettings, openLabel = "Open phone settings" }: NotificationsRowProps) {
  return (
    <>
      <RuledRow trailing={<span className="app-settings-value">{NOTIFICATION_STATE_LABELS[state]}</span>}>{label}</RuledRow>
      {state === "off" && onOpenPhoneSettings ? <RuledRow onPress={onOpenPhoneSettings} trailing={<AppIcon name="external" />}>{openLabel}</RuledRow> : null}
    </>
  );
}

export type AccountDetail = { readonly label: string; readonly value: string; readonly action?: ReactNode };

/** Account details as label and value rows: handle, email, linked sign-in methods. */
export function AccountDetails({ title, details }: { readonly title?: string; readonly details: readonly AccountDetail[] }) {
  return (
    <section className="app-account">
      {title ? <SectionHeader>{title}</SectionHeader> : null}
      <RuledList>
        {details.map((detail) => (
          <RuledRow key={detail.label} lead={<span className="app-row__label">{detail.label}</span>} trailing={detail.action}>
            <span className="app-row__value">{detail.value}</span>
          </RuledRow>
        ))}
      </RuledList>
    </section>
  );
}

/** Sign out. A plain row; the confirm, if any, is the host's ConfirmDialog. */
export function SignOutRow({ onSignOut, label = "Sign out" }: { readonly onSignOut: () => void; readonly label?: string }) {
  return <RuledRow onPress={onSignOut}>{label}</RuledRow>;
}

/** Opens the account deletion request form in the browser. The app deletes nothing itself. */
export function DeleteRequestLink({ href, label = "Delete account" }: { readonly href: string; readonly label?: string }) {
  return <SettingsRow label={label} href={href} external tone="danger" />;
}

export type Rule = { readonly term: string; readonly line: string };

/** The rules page body: rules only, one line each, in ruled rows. */
export function RulesList({ rules, label = "Rules" }: { readonly rules: readonly Rule[]; readonly label?: string }) {
  return (
    <RuledList label={label}>
      {rules.map((rule) => (
        <RuledRow key={rule.term}><span className="app-rule"><b className="app-rule__term">{rule.term}</b> <span className="app-rule__line">{rule.line}</span></span></RuledRow>
      ))}
    </RuledList>
  );
}
