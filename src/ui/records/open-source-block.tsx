import type { ReactNode } from "react";
import { Terminal } from "../../stadium/terminal";

export type OpenSourceLink = { readonly label: string; readonly href: string };

export type OpenSourceBlockProps = {
  /** One sentence of confirmed claims ("The game engine is MIT-licensed and public. Read it, run it on your own machine, or send a change."). */
  readonly summary: string;
  /** GitHub, PyPI, Contributing, licence, archive: only links that exist. */
  readonly links: readonly OpenSourceLink[];
  /** The command shown in the terminal and copied by its button. */
  readonly installCommand: string;
  /** Closing line ("Have a model of your own?") and its link. */
  readonly labs?: { readonly text: string; readonly label: string; readonly href: string };
  /** Heading. Defaults to "The engine is open source." */
  readonly title?: string;
  readonly headingLevel?: 2 | 3;
  readonly headingId?: string;
  /** Replace the default terminal. */
  readonly terminal?: ReactNode;
  readonly className?: string;
};

const external = (href: string) => /^https?:/u.test(href);

/** States what is open and links to it. External links open in a new tab. */
export function OpenSourceBlock({ summary, links, installCommand, labs, title = "The engine is open source.", headingLevel = 2, headingId, terminal, className }: OpenSourceBlockProps) {
  const Heading = headingLevel === 3 ? "h3" : "h2";
  const newTab = (href: string) => (external(href) ? { target: "_blank", rel: "noreferrer" } : {});
  return (
    <div className={`ui-open-source-block${className ? ` ${className}` : ""}`}>
      <div className="ui-open-source-block__copy">
        <Heading className="ui-open-source-block__title" id={headingId}>{title}</Heading>
        <p>{summary}</p>
        {links.length ? (
          <ul className="ui-open-source-block__links">
            {links.map((link) => <li key={link.href}><a className="ui-records-link" href={link.href} {...newTab(link.href)}>{link.label}</a></li>)}
          </ul>
        ) : null}
        {labs ? <p>{labs.text} <a className="ui-records-link" href={labs.href} {...newTab(labs.href)}>{labs.label}</a>.</p> : null}
      </div>
      <div className="ui-open-source-block__terminal">
        {terminal ?? <Terminal copyText={installCommand} lines={[{ id: "install", content: <><span className="t-dim">$</span> {installCommand}</> }]} title="Terminal" />}
      </div>
    </div>
  );
}
