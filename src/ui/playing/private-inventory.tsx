"use client";
import type { ReactNode } from "react";
import { Icon } from "../icon";
import { useRovingFocus } from "./use-playing-keys";

export type CardSuit = "clubs" | "diamonds" | "hearts" | "spades";

export type InventoryItem = {
  readonly id: string;
  /** Spoken name: "7 of clubs", "Card 3", "Die showing 4". */
  readonly name: string;
  /** Simple card face. Ignored when `face` is given. */
  readonly rank?: string;
  readonly suit?: CardSuit;
  /** Any face drawn by the boards area (PlayingCard, die). */
  readonly face?: ReactNode;
  /** Hanabi: the card is face down to its owner. */
  readonly faceDown?: boolean;
  /** Hanabi: what the person was told about this card, shown under it. */
  readonly hint?: string;
  /** From the host's legal actions. False dims the item and disables it. */
  readonly playable?: boolean;
  /** Why it cannot be played: "clubs were led". */
  readonly reason?: string;
  readonly selected?: boolean;
};

export type PrivateInventoryProps = {
  readonly items: readonly InventoryItem[];
  /** Heading, for example "Your hand" or "Your hole cards". */
  readonly title?: string;
  /** Privacy line next to the heading. */
  readonly privacyNote?: string;
  /** Group name for the items; defaults to the title. */
  readonly label?: string;
  /** Items are buttons when true; arrows move along them and Enter plays. */
  readonly selectable?: boolean;
  readonly onSelect?: (id: string) => void;
  /** A private value line (Negotiation). Rendered above the items. */
  readonly value?: ReactNode;
  /** Note under the items, for example how dimmed cards work. */
  readonly footnote?: string;
  readonly emptyText?: string;
  readonly headingLevel?: 2 | 3;
};

const SUIT_GLYPH: Record<CardSuit, string> = { clubs: "♣︎", diamonds: "♦︎", hearts: "♥︎", spades: "♠︎" };

function spokenName(item: InventoryItem, selectable: boolean): string {
  if (item.selected) return `${item.name}, selected`;
  if (item.playable === false) return `${item.name}, cannot be played${item.reason ? `: ${item.reason}` : ""}`;
  return selectable && item.playable ? `${item.name}, can be played` : item.name;
}

function Face({ item }: { readonly item: InventoryItem }) {
  if (item.face) return <>{item.face}</>;
  const red = item.suit === "hearts" || item.suit === "diamonds";
  const classes = ["ui-private-inventory__card", item.faceDown ? "ui-private-inventory__card--back" : "", red ? "ui-private-inventory__card--red" : "", item.playable === false ? "ui-private-inventory__card--off" : "", item.selected ? "ui-private-inventory__card--selected" : ""].filter(Boolean).join(" ");
  if (item.faceDown) return <span className={classes} />;
  return <span className={classes}>{item.rank}{item.suit ? <span aria-hidden="true" className="ui-private-inventory__suit">{SUIT_GLYPH[item.suit]}</span> : null}</span>;
}

export function PrivateInventory({
  items,
  title = "Your hand",
  privacyNote = "Only you see these",
  label,
  selectable = false,
  onSelect,
  value,
  footnote,
  emptyText = "Nothing in your hand right now.",
  headingLevel = 2,
}: PrivateInventoryProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const roving = useRovingFocus(items.length);
  const selectedIndex = items.findIndex((item) => item.selected);
  const firstPlayable = items.findIndex((item) => item.playable !== false);
  const focusIndex = selectedIndex >= 0 ? selectedIndex : Math.max(0, firstPlayable);
  return (
    <div className="ui-private-inventory">
      <div className="ui-private-inventory__head">
        <Heading className="ui-private-inventory__title">{title}</Heading>
        <span className="ui-playing-dim ui-private-inventory__note"><Icon name="eye" size={14} />{privacyNote}</span>
      </div>
      {value ? <div className="ui-private-inventory__value">{value}</div> : null}
      {items.length === 0 ? <p className="ui-playing-dim">{emptyText}</p> : selectable ? (
        <div aria-label={label ?? title} className="ui-private-inventory__items" role="group">
          {items.map((item, index) => (
            <button
              aria-label={spokenName(item, true)}
              aria-pressed={item.selected ? true : undefined}
              className="ui-private-inventory__item"
              data-hinted={item.hint !== undefined || undefined}
              disabled={item.playable === false}
              key={item.id}
              onClick={() => onSelect?.(item.id)}
              onKeyDown={(event) => roving.onKeyDown(event, index)}
              ref={roving.register(index)}
              tabIndex={index === focusIndex ? 0 : -1}
              type="button"
            >
              <Face item={item} />
              {item.hint !== undefined ? <span aria-hidden="true" className="ui-private-inventory__hint">{item.hint}</span> : null}
            </button>
          ))}
        </div>
      ) : (
        <ul aria-label={label ?? title} className="ui-private-inventory__items">
          {items.map((item) => (
            <li aria-label={spokenName(item, false)} className="ui-private-inventory__item" key={item.id}>
              <Face item={item} />
              {item.hint !== undefined ? <span aria-hidden="true" className="ui-private-inventory__hint">{item.hint}</span> : null}
            </li>
          ))}
        </ul>
      )}
      {footnote ? <p className="ui-playing-dim">{footnote}</p> : null}
    </div>
  );
}
