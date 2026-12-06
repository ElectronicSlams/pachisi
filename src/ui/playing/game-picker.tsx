"use client";
import { useId } from "react";
import type { KeyboardEvent } from "react";
import { Anchor } from "../anchor";
import { Icon } from "../icon";
import { useListboxNavigation } from "./use-playing-keys";

export type GamePickerGame = {
  readonly slug: string;
  readonly name: string;
  /** False when the current model cannot play it; the game stays choosable and `reason` says what happens. */
  readonly available: boolean;
  /** "Gemini Flash (latest) can't play this one. You will pick another model." */
  readonly reason?: string;
  /** List form only: where the game's link goes. */
  readonly href?: string;
};

export type GamePickerProps = {
  /** Games limited to the game list by the host. The picker never shows how many there are. */
  readonly games: readonly GamePickerGame[];
  readonly selected?: string | null;
  /** "picker" chooses on this page; "list" is the read-only list of links (model page). */
  readonly form?: "picker" | "list";
  readonly onSelect?: (slug: string) => void;
  readonly onClose?: () => void;
  /** Footer line, for example "Your model comes with you where it can play." */
  readonly note?: string;
  readonly title?: string;
};

export function GamePicker({ games, selected = null, form = "picker", onSelect, onClose, note, title = "Choose a game" }: GamePickerProps) {
  const id = useId();
  const nav = useListboxNavigation(games.length, games.findIndex((game) => game.slug === selected));
  if (form === "list") {
    return (
      <div className="ui-game-picker ui-game-picker--list">
        {games.length === 0 ? <p className="ui-playing-sub">No game can be played here right now.</p> : (
          <ul aria-label={title} className="ui-game-picker__list">
            {games.map((game) => (
              <li className="ui-game-picker__item" data-available={game.available || undefined} key={game.slug}>
                {game.available && game.href ? <Anchor className="ui-game-picker__link" href={game.href}>{game.name}</Anchor> : <span className="ui-playing-pk__name">{game.name}</span>}
                {game.reason ? <span className="ui-playing-pk__id">{game.reason}</span> : null}
              </li>
            ))}
          </ul>
        )}
        {note ? <p className="ui-playing-dim">{note}</p> : null}
      </div>
    );
  }
  const choose = (index: number) => {
    const game = games[index];
    if (game) onSelect?.(game.slug);
  };
  const optionId = (index: number) => `${id}-game-${index}`;
  return (
    <div aria-label={title} className="ui-game-picker ui-playing-pk" role="dialog">
      {games.length === 0 ? (
        <div className="ui-playing-pk__message"><p className="ui-playing-strong">No game can be set up right now.</p></div>
      ) : (
        <div
          aria-activedescendant={nav.active >= 0 ? optionId(nav.active) : undefined}
          aria-label="Games"
          className="ui-playing-pk__list"
          onKeyDown={(event: KeyboardEvent) => nav.onKeyDown(event, choose, onClose)}
          role="listbox"
          tabIndex={0}
        >
          {games.map((game, index) => {
            const isSelected = game.slug === selected;
            return (
              <div
                aria-selected={isSelected}
                className="ui-playing-pk__option"
                data-active={index === nav.active || undefined}
                data-selected={isSelected || undefined}
                id={optionId(index)}
                key={game.slug}
                onClick={() => onSelect?.(game.slug)}
                onMouseEnter={() => nav.setActive(index)}
                role="option"
              >
                <span className="ui-playing-pk__text">
                  <span className="ui-playing-pk__name">{game.name}</span>
                  {!game.available && game.reason ? <span className="ui-playing-pk__id">{game.reason}</span> : null}
                </span>
                {isSelected ? <span className="ui-playing-pk__check"><Icon name="check" size={18} /></span> : null}
              </div>
            );
          })}
        </div>
      )}
      {note ? <div className="ui-playing-pk__foot">{note}</div> : null}
    </div>
  );
}
