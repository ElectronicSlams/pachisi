import type { ReactNode } from "react";
import { Breadcrumbs, type BreadcrumbItem } from "./breadcrumbs";

export type GameIdentityBlockProps = {
  /** Display name with any site override applied ("Go 9×9", "Negotiation (Bilateral Split)"). */
  readonly name: string;
  /** One sentence a newcomer can read. */
  readonly definition: string;
  /** Where this version differs from the standard game. Omit for the standard game: no line is drawn. */
  readonly variantNote?: string;
  readonly crumbs?: readonly BreadcrumbItem[];
  /** Catalogue slug, exposed as `data-game` for host styling hooks. */
  readonly slug?: string;
  /** Right-hand column, normally a PlayAction. */
  readonly action?: ReactNode;
  readonly className?: string;
};

export function GameIdentityBlock({ name, definition, variantNote, crumbs, slug, action, className = "" }: GameIdentityBlockProps) {
  return (
    <div className={`ui-game-identity ${className}`.trim()} data-game={slug}>
      {crumbs && crumbs.length > 0 ? <Breadcrumbs items={crumbs} /> : null}
      <section className={`ui-game-identity__grid${action ? "" : " ui-game-identity__grid--solo"}`}>
        <div className="ui-game-identity__copy">
          <h1 className="ui-game-identity__name">{name}</h1>
          <p className="ui-game-identity__def">{definition}</p>
          {variantNote ? (
            <p className="ui-game-identity__differs"><b>Played differently here</b><span>{variantNote}</span></p>
          ) : null}
        </div>
        {action ? <div className="ui-game-identity__action">{action}</div> : null}
      </section>
    </div>
  );
}
