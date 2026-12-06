"use client";

import { Avatar } from "../avatar";
import { Icon } from "../icon";
import { Menu, type MenuItem } from "./menu";

export type AccountSession = "restoring" | "unavailable" | "signed-out" | "signed-in";

export type AccountMenuUser = {
  readonly username?: string | null;
  readonly name?: string | null;
  readonly email?: string | null;
  readonly image?: string | null;
};

export type AccountMenuLink = { readonly label: string; readonly href: string };

export type AccountMenuProps = {
  readonly session: AccountSession;
  /** Signed in only: the fields `Avatar` uses, and the menu header. */
  readonly user?: AccountMenuUser;
  /** Signed in only: menu links in order. Defaults to Profile, Following, Settings, Analytics & privacy. */
  readonly items?: readonly AccountMenuLink[];
  /** Used by the default Profile item: the user's profile, or onboarding when there is no handle yet. */
  readonly profileHref?: string;
  readonly signOut?: "idle" | "pending" | "failed";
  readonly signInHref?: string;
  readonly onRetry?: () => void;
  readonly onSignOut?: () => void;
  /** Controlled open state of the menu. Leave undefined to let the menu own it. */
  readonly open?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
  readonly className?: string;
};

export function defaultAccountMenuItems(profileHref = "/profile"): readonly AccountMenuLink[] {
  return [
    { label: "Profile", href: profileHref },
    { label: "Following", href: "/following" },
    { label: "Settings", href: "/settings/profile" },
    { label: "Analytics & privacy", href: "/settings/profile#analytics" },
  ];
}

/** The profile circle and, signed in, its menu. */
export function AccountMenu({
  session,
  user,
  items,
  profileHref,
  signOut = "idle",
  signInHref = "/login",
  onRetry,
  onSignOut,
  open,
  onOpenChange,
  className = "",
}: AccountMenuProps) {
  const root = `ui-account-menu ${className}`.trim();

  if (session === "restoring") {
    return (
      <span className={`${root} ui-account-menu__circle`} role="status" aria-busy="true" aria-label="Restoring account" data-session={session}>
        <span className="ui-account-menu__ring ui-account-menu__ring--restoring" />
      </span>
    );
  }

  if (session === "unavailable") {
    return (
      <button className={`${root} ui-account-menu__circle`} type="button" aria-label="Account temporarily unavailable. Retry" onClick={onRetry} data-session={session}>
        <span className="ui-account-menu__ring"><Icon name="refresh" size={15} /></span>
      </button>
    );
  }

  if (session === "signed-out") {
    return (
      <a className={`${root} ui-account-menu__circle`} href={signInHref} aria-label="Sign in" data-session={session}>
        <span className="ui-account-menu__ring"><Icon name="user" size={16} /></span>
      </a>
    );
  }

  const display = user?.username || user?.name || "eSlams account";
  const links = items ?? defaultAccountMenuItems(profileHref);
  const menuItems: MenuItem[] = [
    ...links.map((link, index) => ({ id: `link-${index}`, label: link.label, href: link.href })),
    {
      id: "sign-out",
      label: signOut === "pending" ? "Signing out…" : "Sign out",
      textValue: "Sign out",
      pending: signOut === "pending",
      closeOnSelect: false,
      onSelect: () => onSignOut?.(),
    },
  ];

  return (
    <Menu
      className={root}
      label="Account"
      triggerLabel="Account menu"
      triggerClassName="ui-account-menu__circle"
      triggerContent={
        <Avatar
          className={`ui-account-menu__avatar${user?.image ? "" : " ui-account-menu__avatar--initials"}`}
          image={user?.image}
          username={user?.username}
          name={user?.name}
          email={user?.email}
          decorative
          style={user?.image ? undefined : { background: "var(--text)", color: "var(--bg)" }}
        />
      }
      header={
        <>
          <b className="ui-account-menu__name">{display}</b>
          {user?.email ? <span className="ui-account-menu__detail">{user.email}</span> : null}
        </>
      }
      items={menuItems}
      error={signOut === "failed" ? "Sign out could not be completed. Check your connection and try again." : undefined}
      open={open}
      onOpenChange={onOpenChange}
    />
  );
}
