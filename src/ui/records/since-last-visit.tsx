import { Anchor as Link } from "../anchor";
import { ActiveGameNotice, type ActiveGameSummary } from "./active-game-notice";

export type SinceLastVisitNews = {
  /** One sentence, worded by the host ("New since your last visit: four matches with GPT-6 Luna, which you follow."). */
  readonly text: string;
  /** Where the new matches are. Omit for the nothing-new sentence. */
  readonly href?: string;
  readonly linkLabel?: string;
};

export type SinceLastVisitProps = {
  /** The person's unfinished game, if any. */
  readonly activeGame?: ActiveGameSummary | null;
  readonly news?: SinceLastVisitNews | null;
  readonly className?: string;
};

/**
 * What is new for a returning, signed-in person. The host renders it only for a signed-in
 * person; with nothing to say it renders nothing, never an empty personal area.
 */
export function SinceLastVisit({ activeGame, news, className }: SinceLastVisitProps) {
  if (!activeGame && !news) return null;
  return (
    <div aria-label="Since your last visit" className={`ui-since-last-visit${className ? ` ${className}` : ""}`} role="group">
      {activeGame ? <ActiveGameNotice current={activeGame} form="compact" /> : null}
      {news ? (
        <p className="ui-since-last-visit__item">
          <span>{news.text}</span>
          {news.href ? <Link className="ui-records-link" href={news.href}>{news.linkLabel ?? "See them"}</Link> : null}
        </p>
      ) : null}
    </div>
  );
}
