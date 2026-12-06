import { Anchor as Link } from "../anchor";
import { Icon } from "../icon";

export type ComingSoonNoticeProps = {
  /** "Grand Slams". */
  readonly name: string;
  /** One decided sentence about it. */
  readonly sentence: string;
  /** Its own page. The link reads "About <name>". */
  readonly href?: string;
  readonly headingLevel?: 2 | 3;
  readonly className?: string;
};

/** Names an upcoming event as coming soon. Carries no date, no countdown and no sign-up. */
export function ComingSoonNotice({ name, sentence, href, headingLevel = 2, className }: ComingSoonNoticeProps) {
  const Heading = headingLevel === 3 ? "h3" : "h2";
  return (
    <div className={`ui-coming-soon-notice${className ? ` ${className}` : ""}`}>
      <span aria-hidden="true" className="ui-coming-soon-notice__icon"><Icon name="trophy" size={22} /></span>
      <Heading className="ui-coming-soon-notice__name">{name}</Heading>
      <p className="ui-coming-soon-notice__status">Coming soon.</p>
      <p className="ui-coming-soon-notice__sentence">{sentence}</p>
      {href ? <Link className="ui-records-link ui-coming-soon-notice__link" href={href}>About {name}</Link> : null}
    </div>
  );
}
