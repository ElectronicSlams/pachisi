"use client";

import { Icon } from "../icon";

export type ThemeSwitchResolved = "light" | "dark";

export type ThemeSwitchProps = {
  /**
   * The theme currently showing. Leave undefined before the host knows it (server render):
   * both labels are rendered and the stylesheet shows the one that matches the document.
   */
  readonly resolved?: ThemeSwitchResolved;
  /** `icon` in the header; `labelled` in the footer bottom row on phones. */
  readonly form?: "icon" | "labelled";
  /** The host flips the preference, normally through `applyThemePreference` from `./theme`. */
  readonly onToggle: () => void;
  readonly className?: string;
};

const toLight = "Switch to light theme";
const toDark = "Switch to dark theme";

/** One button that flips between light and dark from whatever is showing. The icon swaps with no animation. */
export function ThemeSwitch({ resolved, form = "icon", onToggle, className = "" }: ThemeSwitchProps) {
  const labelled = form === "labelled";
  const base = labelled ? "ui-theme-switch ui-theme-switch--labelled" : "ui-theme-switch ui-icon-button";
  const classes = `${base} ${className}`.trim();

  if (resolved) {
    const label = resolved === "dark" ? toLight : toDark;
    const icon = <Icon name={resolved === "dark" ? "sun" : "moon"} size={labelled ? 16 : 18} />;
    return labelled ? (
      <button className={classes} type="button" onClick={onToggle} data-resolved={resolved}>
        {icon}
        <span>{label}</span>
      </button>
    ) : (
      <button className={classes} type="button" onClick={onToggle} aria-label={label} data-resolved={resolved}>
        {icon}
      </button>
    );
  }

  // Unknown theme: render both faces; theme-toggle-to-* rules show the one matching the document.
  // A face hidden with display:none leaves the accessibility tree, so the name follows the visible face.
  return (
    <button className={classes} type="button" onClick={onToggle}>
      <span className="theme-toggle-content theme-toggle-to-dark">
        <Icon name="moon" size={labelled ? 16 : 18} />
        <span className={labelled ? undefined : "sr-only"}>{toDark}</span>
      </span>
      <span className="theme-toggle-content theme-toggle-to-light">
        <Icon name="sun" size={labelled ? 16 : 18} />
        <span className={labelled ? undefined : "sr-only"}>{toLight}</span>
      </span>
    </button>
  );
}
