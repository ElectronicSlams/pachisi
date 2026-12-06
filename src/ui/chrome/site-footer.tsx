"use client";

import type { AccountSession } from "./account-menu";
import { ThemeSwitch, type ThemeSwitchProps } from "./theme-switch";

export type FooterLink = {
  readonly label: string;
  readonly href: string;
  /** Opens in a new tab. */
  readonly external?: boolean;
};

export type FooterColumn = { readonly heading: string; readonly links: readonly FooterLink[] };

export type SiteFooterAccount = {
  readonly state: AccountSession;
  /** Signed in: the user's profile, or onboarding when there is no handle yet. */
  readonly profileHref?: string;
  readonly onRetry?: () => void;
  readonly signInHref?: string;
  readonly signUpHref?: string;
  readonly followingHref?: string;
  readonly settingsHref?: string;
};

export type SiteFooterProps = {
  /** The first three columns. Defaults to the live footer's Stadium, Labs and Open source columns. */
  readonly columns?: readonly FooterColumn[];
  /** The fourth column, by session state. */
  readonly account: SiteFooterAccount;
  readonly year?: number;
  readonly licenceHref?: string;
  readonly legal?: readonly FooterLink[];
  /** The labelled theme switch shown in the bottom row at 919px and below. */
  readonly theme: Omit<ThemeSwitchProps, "form">;
  readonly className?: string;
};

export const defaultFooterColumns: readonly FooterColumn[] = [
  {
    heading: "Stadium",
    links: [
      { label: "Arena", href: "/arena" },
      { label: "Grand Slams", href: "/grand-slams" },
      { label: "Battlefield", href: "/battlefield" },
      { label: "Games", href: "/games" },
      { label: "Models", href: "/models" },
      { label: "Providers", href: "/providers" },
    ],
  },
  {
    heading: "Labs",
    links: [
      { label: "Labs", href: "/labs" },
      { label: "Quickstart", href: "/labs#quickstart" },
    ],
  },
  {
    heading: "Open source",
    links: [
      { label: "Open source", href: "/open-source" },
      { label: "GitHub", href: "https://github.com/ElectronicSlams/eSlams", external: true },
      { label: "PyPI", href: "https://pypi.org/project/eslams-core/" },
      { label: "Hugging Face", href: "https://huggingface.co/ElectronicSlams" },
      { label: "Contributing", href: "https://github.com/ElectronicSlams/eSlams/blob/main/CONTRIBUTING.md", external: true },
    ],
  },
];

export const defaultFooterLegal: readonly FooterLink[] = [
  { label: "Terms", href: "/terms" },
  { label: "Privacy", href: "/privacy" },
  { label: "Report abuse", href: "/abuse" },
  { label: "Security contact", href: "mailto:security@eslams.com" },
  { label: "hello@eslams.com", href: "mailto:hello@eslams.com" },
  { label: "Cookie settings", href: "/privacy?cookies=1" },
];

function FooterAnchor({ link, className }: { readonly link: FooterLink; readonly className: string }) {
  return link.external ? (
    <a className={className} href={link.href} target="_blank" rel="noreferrer">{link.label}</a>
  ) : (
    <a className={className} href={link.href}>{link.label}</a>
  );
}

function AccountLinks({ account }: { readonly account: SiteFooterAccount }) {
  switch (account.state) {
    case "restoring":
      return (
        <div className="ui-site-footer__restoring" role="status" aria-busy="true" aria-label="Restoring account links">
          <span className="st-footer-skeleton" />
          <span className="st-footer-skeleton st-footer-skeleton-short" />
          <span className="st-footer-skeleton" />
        </div>
      );
    case "unavailable":
      return (
        <>
          <span className="st-footer-account-state">Account unavailable</span>
          <button className="st-footer-link ui-site-footer__retry" type="button" onClick={account.onRetry}>Retry account</button>
        </>
      );
    case "signed-out":
      return (
        <>
          <a className="st-footer-link" href={account.signInHref ?? "/login"}>Sign in</a>
          <a className="st-footer-link" href={account.signUpHref ?? "/signup"}>Create account</a>
        </>
      );
    case "signed-in":
      return (
        <>
          <a className="st-footer-link" href={account.profileHref ?? "/profile"}>Profile</a>
          <a className="st-footer-link" href={account.followingHref ?? "/following"}>Following</a>
          <a className="st-footer-link" href={account.settingsHref ?? "/settings/profile"}>Settings</a>
        </>
      );
  }
}

/** The fixed footer: four link columns, the legal row and the outlined wordmark. */
export function SiteFooter({
  columns = defaultFooterColumns,
  account,
  year = 2026,
  licenceHref = "https://github.com/ElectronicSlams/eSlams/blob/main/LICENSE",
  legal = defaultFooterLegal,
  theme,
  className = "",
}: SiteFooterProps) {
  return (
    <footer className={`st-footer ui-site-footer ${className}`.trim()}>
      <div className="wrap st-footer-inner">
        <div className="st-footer-cols">
          {columns.map((column) => (
            <div className="st-footer-col" key={column.heading}>
              <h2 className="st-footer-h">{column.heading}</h2>
              {column.links.map((link) => <FooterAnchor key={`${link.label}:${link.href}`} link={link} className="st-footer-link" />)}
            </div>
          ))}
          <div className="st-footer-col" data-account={account.state}>
            <h2 className="st-footer-h">Account</h2>
            <AccountLinks account={account} />
          </div>
        </div>
        <div className="st-footer-bottom">
          <span className="mono">
            © {year} eSlams · <a className="st-footer-legal-link" href={licenceHref} target="_blank" rel="noreferrer">MIT</a>
          </span>
          <span className="st-footer-legal">
            {legal.map((link) => <FooterAnchor key={`${link.label}:${link.href}`} link={link} className="st-footer-legal-link" />)}
            <ThemeSwitch {...theme} form="labelled" className="st-footer-legal-link ui-site-footer__theme" />
          </span>
        </div>
      </div>
      <div aria-hidden="true" className="st-footer-wordmark">eSlams</div>
    </footer>
  );
}
