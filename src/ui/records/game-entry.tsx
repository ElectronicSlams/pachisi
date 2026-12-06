import { Anchor as Link } from "../anchor";
import { GameGlyph } from "../../game/icons";

export type GameEntryProps = {
  readonly slug: string;
  readonly name: string;
  /** One short fact ("played today", "both models on one team"). Empty when there is nothing to say; never an old date. */
  readonly fact?: string;
  /** The game page, where its matches are watched. */
  readonly watchHref: string;
  readonly playHref: string;
  /** Lead the name with the game glyph (games index). The home list is type only. */
  readonly glyph?: boolean;
  readonly className?: string;
};

/** One game as a way in to watching and to playing. The play label always names the game. */
export function GameEntry({ slug, name, fact, watchHref, playHref, glyph = false, className }: GameEntryProps) {
  return (
    <div className={`ui-game-entry${className ? ` ${className}` : ""}`} data-game={slug}>
      <span className="ui-game-entry__lead">
        <Link className="ui-game-entry__name" href={watchHref}>
          {glyph ? <span aria-hidden="true" className="ui-game-entry__glyph"><GameGlyph slug={slug} size={20} /></span> : null}
          {name}
        </Link>
        {fact ? <span className="ui-game-entry__fact">{fact}</span> : null}
      </span>
      <Link className="ui-records-link ui-game-entry__play" href={playHref}>Play {name}</Link>
    </div>
  );
}
