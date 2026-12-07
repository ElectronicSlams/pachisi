"use client";

import type { CSSProperties, MouseEventHandler, ReactNode } from "react";
import { AppIcon, type AppIconName } from "./icons";
import type { AppThemeChoice } from "./types";

export type AppShellProps = {
  /**
   * Pin a theme on this screen. Screens in a registry leave it unset and inherit from <AppTheme>
   * (or the catalogue wall); with no theme anywhere, Classic Light applies.
   */
  readonly theme?: AppThemeChoice;
  /** Multiplies every text style. 2 is 200% text. Default: inherited, else 1. */
  readonly textScale?: number;
  /** Forces reduced motion on, as well as honouring the phone's setting. */
  readonly reducedMotion?: boolean;
  /** A ribbon above everything, such as <OfflineRibbon>. */
  readonly ribbon?: ReactNode;
  /** Usually a <TopBar>. */
  readonly top?: ReactNode;
  /** The screen body. It scrolls; nothing in it is clipped. */
  readonly children: ReactNode;
  /** Controls within thumb reach, above the tab bar: actions, replay steps. Does not scroll. */
  readonly footer?: ReactNode;
  /** Usually a <TabBar>. */
  readonly tabs?: ReactNode;
  /** Inline sheets and dialogs (<AppSheet inline>, <ConfirmDialog inline>, <Toast>), drawn over the screen. */
  readonly overlay?: ReactNode;
  /** "main" in the app; "div" when the host already has a main landmark. Default "main". */
  readonly bodyElement?: "main" | "div";
  /** Accessible name for the body landmark. */
  readonly label?: string;
  /** Let the body fill without scrolling (a play screen that sizes its board itself). Default false. */
  readonly fixedBody?: boolean;
  /**
   * The small-screen layout for play and replay: the body becomes a size reference, so a <FitSurface>
   * (or <PlayArea fit>) takes only the height left after everything else, and a <ReasoningPanel fit>
   * keeps its first two lines on screen. The body still scrolls if even the smallest board does not fit.
   */
  readonly fit?: boolean;
  /**
   * The changing fact (a <StatusLine>), drawn at the top of the footer so it is never under the footer
   * or below the fold. Drawn smaller than in the body.
   */
  readonly footerStatus?: ReactNode;
  readonly className?: string;
};

/** The phone-safe screen container. Fills its parent; respects safe areas; sets the theme. */
export function AppShell({
  theme, textScale, reducedMotion = false, ribbon, top, children, footer, tabs, overlay,
  bodyElement = "main", label, fixedBody = false, fit = false, footerStatus, className = "",
}: AppShellProps) {
  const style = textScale === undefined ? undefined : ({ "--app-text-scale": String(textScale) } as CSSProperties);
  const Body = bodyElement;
  return (
    <div
      className={`app-shell${theme ? ` app-theme-${theme}` : ""}${reducedMotion ? " app-reduced-motion" : ""}${fit ? " app-shell--fit" : ""} ${className}`.trim()}
      data-app-theme={theme}
      style={style}
    >
      {ribbon}
      {top}
      <Body className={`app-shell__body${fixedBody ? " app-shell__body--fixed" : ""}`} aria-label={label}>{children}</Body>
      {footer || footerStatus ? (
        <div className="app-shell__footer">
          {footerStatus ? <div className="app-shell__status">{footerStatus}</div> : null}
          {footer}
        </div>
      ) : null}
      {tabs}
      {overlay}
    </div>
  );
}

/** Sets the theme for everything inside it, without adding a box. Wrap the app root in it. */
export function AppTheme({ theme, children }: { readonly theme: AppThemeChoice; readonly children: ReactNode }) {
  return <div className={`app-theme-scope app-theme-${theme}`} data-app-theme={theme}>{children}</div>;
}

export type IconButtonProps = {
  readonly label: string;
  readonly icon: AppIconName;
  readonly onPress?: MouseEventHandler<HTMLButtonElement>;
  readonly href?: string;
  readonly disabled?: boolean;
  /** For toggles (flip, list view). */
  readonly pressed?: boolean;
  readonly expanded?: boolean;
};

/** A 44 px (grows with text) icon control. The label is spoken; nothing is printed. */
export function IconButton({ label, icon, onPress, href, disabled = false, pressed, expanded }: IconButtonProps) {
  if (href && !disabled) {
    return <a className="app-icon-button" href={href} aria-label={label}><AppIcon name={icon} /></a>;
  }
  return (
    <button
      type="button"
      className="app-icon-button"
      aria-label={label}
      aria-pressed={pressed}
      aria-expanded={expanded}
      disabled={disabled}
      onClick={onPress}
    >
      <AppIcon name={icon} />
    </button>
  );
}

export type BackButtonProps = { readonly label: string; readonly onBack?: () => void; readonly href?: string };

/** Back control for a top bar. The label names the destination: "Back to your games". */
export function BackButton({ label, onBack, href }: BackButtonProps) {
  return <IconButton icon="back" label={label} href={href} onPress={onBack ? () => onBack() : undefined} />;
}

export type TopBarProps = {
  readonly title: ReactNode;
  /** One short fact under the title: a date, the opponent. */
  readonly subtitle?: ReactNode;
  readonly back?: BackButtonProps;
  /** Up to two <IconButton>s. */
  readonly actions?: ReactNode;
  readonly headingLevel?: 1 | 2;
};

export function TopBar({ title, subtitle, back, actions, headingLevel = 1 }: TopBarProps) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  return (
    <header className={`app-top-bar${back ? "" : " app-top-bar--root"}`}>
      {back ? <BackButton {...back} /> : null}
      <div className="app-top-bar__title">
        <Heading className="app-top-bar__heading">{title}</Heading>
        {subtitle ? <p className="app-top-bar__subtitle">{subtitle}</p> : null}
      </div>
      {actions ? <div className="app-top-bar__actions">{actions}</div> : null}
    </header>
  );
}

export type TabBarItem = { readonly id: string; readonly label: string; readonly href?: string; readonly onSelect?: () => void };
export type TabBarProps = {
  /** Accessible name for the navigation. */
  readonly label: string;
  readonly items: readonly TabBarItem[];
  readonly current: string;
};

/** The bottom tab bar. Labels only, no icons; the current tab is filled. */
export function TabBar({ label, items, current }: TabBarProps) {
  return (
    <nav className="app-tab-bar" aria-label={label}>
      <ul className="app-tab-bar__list" style={{ "--app-tab-count": String(Math.max(1, items.length)) } as CSSProperties}>
        {items.map((item) => {
          const on = item.id === current;
          const className = `app-tab${on ? " app-tab--current" : ""}`;
          return (
            <li key={item.id}>
              {item.href
                ? <a className={className} href={item.href} aria-current={on ? "page" : undefined}>{item.label}</a>
                : <button type="button" className={className} aria-current={on ? "page" : undefined} onClick={item.onSelect}>{item.label}</button>}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export type AppButtonProps = {
  readonly children: ReactNode;
  /** primary: filled accent (one per screen, "Play <Game>"). secondary: outlined. link: underlined text control. */
  readonly variant?: "primary" | "secondary" | "link";
  /**
   * md: the default. sm: a smaller label. compact: for dense menus and button grids; tighter padding and
   * the body text size, still at least the 44 px touch target, and it scales with text.
   */
  readonly size?: "md" | "sm" | "compact";
  /** Share a row equally with siblings. */
  readonly grow?: boolean;
  readonly disabled?: boolean;
  /** Working: disabled and announced busy. Keep the same label. */
  readonly busy?: boolean;
  readonly onPress?: MouseEventHandler<HTMLButtonElement>;
  readonly href?: string;
  readonly type?: "button" | "submit";
  readonly ariaLabel?: string;
};

export function AppButton({ children, variant = "primary", size = "md", grow = false, disabled = false, busy = false, onPress, href, type = "button", ariaLabel }: AppButtonProps) {
  const className = `app-button app-button--${variant}${size === "md" ? "" : ` app-button--${size}`}${grow ? " app-button--grow" : ""}`;
  if (href && !disabled && !busy) return <a className={className} href={href} aria-label={ariaLabel}>{children}</a>;
  return (
    <button className={className} type={type} disabled={disabled || busy} aria-busy={busy || undefined} aria-label={ariaLabel} onClick={onPress}>
      {children}
    </button>
  );
}

/**
 * A row of buttons that wraps at 320 px and at large text instead of clipping. `compact`: tighter
 * padding and gaps, for a confirm bar in the footer (Place and Cancel) so it never covers the board.
 */
export function ActionRow({ children, align = "stretch", compact = false }: { readonly children: ReactNode; readonly align?: "stretch" | "end"; readonly compact?: boolean }) {
  return <div className={`app-action-row app-action-row--${align}${compact ? " app-action-row--compact" : ""}`}>{children}</div>;
}
