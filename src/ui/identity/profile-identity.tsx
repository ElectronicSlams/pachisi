import type { ReactNode } from "react";
import { formatAbsoluteDate } from "../../lib/dates";
import { Anchor } from "../anchor";
import { Avatar } from "../avatar";

export type ProfileCounts = {
  readonly followers: number;
  readonly following: number;
  /** Counts are links only when the host passes hrefs (and only with full access). */
  readonly followersHref?: string;
  readonly followingHref?: string;
};

export type ProfileIdentityProps = {
  /** Without the leading "@". */
  readonly handle: string;
  readonly displayName?: string;
  readonly avatarUrl?: string | null;
  readonly bio?: string;
  readonly joinedAt?: string | number;
  readonly website?: { readonly href: string; readonly host: string };
  /** `summary` (a private profile seen by someone without access) drops joined, website and count links, and says "Private profile". */
  readonly access?: "full" | "summary";
  readonly counts?: ProfileCounts;
  /** Follow, Edit profile, More (FollowControl, SafetyMenu). */
  readonly actions?: ReactNode;
  /** A sentence under the actions about who sees what. */
  readonly note?: ReactNode;
  /** `page`: 88px avatar and the h1. `compact`: 36px avatar on one line, for lists and search. */
  readonly size?: "page" | "compact";
  readonly headingLevel?: 1 | 2 | 3;
  readonly className?: string;
};

function countLabel(count: number, one: string, many: string): string {
  return `${count.toLocaleString("en-GB")} ${count === 1 ? one : many}`;
}

export function ProfileIdentity({ handle, displayName, avatarUrl = null, bio, joinedAt, website, access = "full", counts, actions, note, size = "page", headingLevel, className = "" }: ProfileIdentityProps) {
  const name = displayName?.trim() || `@${handle}`;
  const full = access === "full";
  const joined = full && joinedAt !== undefined ? formatAbsoluteDate(joinedAt) : "";
  const avatar = (
    <span className="ui-profile-identity__avatar">
      <Avatar image={avatarUrl} username={handle} name={displayName ?? null} size={size === "page" ? 88 : 36} decorative />
    </span>
  );
  if (size === "compact") {
    const Heading = headingLevel === 1 ? "h1" : headingLevel === 2 ? "h2" : "h3";
    return (
      <div className={`ui-profile-identity ui-profile-identity--compact ${className}`.trim()}>
        {avatar}
        <Heading className="ui-profile-identity__name" dir="auto">{name}</Heading>
        {displayName?.trim() ? <span className="ui-profile-identity__meta">@{handle}</span> : null}
        {actions ? <div className="ui-profile-identity__buttons">{actions}</div> : null}
      </div>
    );
  }
  const Heading = headingLevel === 2 ? "h2" : headingLevel === 3 ? "h3" : "h1";
  const followers = counts ? countLabel(counts.followers, "follower", "followers") : "";
  const following = counts ? `${counts.following.toLocaleString("en-GB")} following` : "";
  return (
    <section className={`ui-profile-identity ui-profile-identity--page ${className}`.trim()} aria-label="Profile">
      {avatar}
      <div className="ui-profile-identity__main">
        <Heading className="ui-profile-identity__name" dir="auto">{name}</Heading>
        <p className="ui-profile-identity__meta">
          @{handle}
          {joined ? <> · Joined {joined}</> : null}
          {full && website ? <> · <Anchor className="ui-profile-identity__link" href={website.href} rel="noreferrer nofollow">{website.host}</Anchor></> : null}
          {full ? null : <> · Private profile</>}
        </p>
        {bio ? <p className="ui-profile-identity__bio" dir="auto">{bio}</p> : null}
        {counts ? (
          <p className="ui-profile-identity__counts">
            {full && counts.followersHref ? <Anchor className="ui-profile-identity__link" href={counts.followersHref}>{followers}</Anchor> : followers}
            {" · "}
            {full && counts.followingHref ? <Anchor className="ui-profile-identity__link" href={counts.followingHref}>{following}</Anchor> : following}
          </p>
        ) : null}
      </div>
      {actions || note ? (
        <div className="ui-profile-identity__side">
          {actions ? <div className="ui-profile-identity__buttons">{actions}</div> : null}
          {note ? <p className="ui-profile-identity__note">{note}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
