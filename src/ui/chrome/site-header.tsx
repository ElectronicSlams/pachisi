"use client";

import { useEffect, useEffectEvent, type ReactNode } from "react";
import { Icon } from "../icon";
import { AccountMenu, type AccountMenuProps } from "./account-menu";
import { SkipLink } from "./skip-link";
import { ThemeSwitch, type ThemeSwitchProps } from "./theme-switch";

export type SiteHeaderProps = {
  readonly homeHref?: string;
  /** Logo image URLs. Without them the stylesheet draws the packaged logo assets. */
  readonly logo?: { readonly light: string; readonly dark: string };
  readonly githubHref?: string;
  /** Shortcut hint shown in the search field on wide screens. */
  readonly searchHint?: string;
  /** Opens the search dialog: on click, on "/" outside text fields, and on Cmd+K or Ctrl+K. */
  readonly onOpenSearch: () => void;
  /** Bind the "/" and Cmd/Ctrl+K shortcuts on the document. Defaults to true. */
  readonly searchShortcuts?: boolean;
  /** Header form of the theme switch (icon only). */
  readonly theme: Omit<ThemeSwitchProps, "form">;
  readonly account: AccountMenuProps;
  /** Renders `SkipLink` before the header. Defaults to true. */
  readonly skipLink?: boolean;
  readonly skipTargetId?: string;
  /** The host's `SearchDialog` element, rendered after the header. */
  readonly searchDialog?: ReactNode;
  readonly className?: string;
};

function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/** The fixed header: logo, search trigger, GitHub link, theme switch, profile circle. Nothing else. */
export function SiteHeader({
  homeHref = "/",
  logo,
  githubHref = "https://github.com/ElectronicSlams/eSlams",
  searchHint = "/",
  onOpenSearch,
  searchShortcuts = true,
  theme,
  account,
  skipLink = true,
  skipTargetId,
  searchDialog,
  className = "",
}: SiteHeaderProps) {
  const openSearch = useEffectEvent(onOpenSearch);

  useEffect(() => {
    if (!searchShortcuts) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch();
        return;
      }
      if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey && !isTextEntry(event.target)) {
        event.preventDefault();
        openSearch();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [searchShortcuts]);

  return (
    <>
      {skipLink ? <SkipLink targetId={skipTargetId} /> : null}
      <header className={`st-header ui-site-header ${className}`.trim()}>
        <div className="st-header-inner ui-site-header__inner">
          <a className="st-logo ui-site-header__logo" href={homeHref} aria-label="eSlams home">
            {logo ? (
              <>
                <img className="ui-site-header__logo-img ui-site-header__logo-img--light" src={logo.light} alt="" width={73} height={24} />
                <img className="ui-site-header__logo-img ui-site-header__logo-img--dark" src={logo.dark} alt="" width={73} height={24} />
                <span className="ui-site-header__logo-text" aria-hidden="true">eSlams</span>
              </>
            ) : (
              <span className="st-logo-img" aria-hidden="true" />
            )}
          </a>
          <button className="ui-site-header__search" type="button" aria-label="Search games, models and people" onClick={onOpenSearch}>
            <Icon name="search" />
            <span className="ui-site-header__search-text">Search games, models, people</span>
            {searchHint ? <kbd className="ui-kbd" aria-hidden="true">{searchHint}</kbd> : null}
          </button>
          <div className="st-actions ui-site-header__actions">
            <button className="ui-icon-button ui-site-header__search-icon" type="button" aria-label="Search games, models and people" onClick={onOpenSearch}>
              <Icon name="search" />
            </button>
            <a className="ui-icon-button" href={githubHref} target="_blank" rel="noreferrer" aria-label="eSlams on GitHub">
              <svg className="icn" viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="6" cy="5" r="2.2" />
                <circle cx="6" cy="19" r="2.2" />
                <circle cx="18" cy="8" r="2.2" />
                <path d="M6 7.2v9.6M18 10.2c0 4-6 3-12 6" />
              </svg>
            </a>
            <ThemeSwitch {...theme} form="icon" />
            <AccountMenu {...account} />
          </div>
        </div>
      </header>
      {searchDialog}
    </>
  );
}
