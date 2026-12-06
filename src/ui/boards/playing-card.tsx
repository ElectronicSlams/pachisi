import type { ButtonHTMLAttributes } from "react";
import { hanabiCardName, hanabiColourName, parseCardCode, type CardCode, type HanabiCard } from "./cards";

export type PlayingCardFace = "up" | "back" | "withheld" | "slot";

export type PlayingCardProps = {
  /**
   * "up" draws the face given by `card` or `hanabi`; "back" is a dealt card face down (an
   * opponent's hand in play); "withheld" is the hatched form for hidden information that is
   * not published (spectator hands); "slot" is an empty dashed place.
   */
  readonly face: PlayingCardFace;
  /** Standard card code ("QH", "10C"). Drawn only when `face` is "up". */
  readonly card?: CardCode;
  /** Hanabi card. Drawn only when `face` is "up". */
  readonly hanabi?: HanabiCard;
  /** sm 26 x 38, md 44 x 62, lg 58 x 82 (spectator boards); hand 52 x 74 (a playable hand). */
  readonly size?: "sm" | "md" | "lg" | "hand";
  readonly selected?: boolean;
  /** Dimmed and not pressable (for example a card that cannot follow suit). */
  readonly disabled?: boolean;
  /** Accent ring: the trick winner or the newest card. */
  readonly highlight?: boolean;
  /** Overrides the accessible name. */
  readonly label?: string;
  /** Hidden from assistive technology (inside a fan that carries its own name). */
  readonly decorative?: boolean;
  /** When set the card is a button; the host decides what a press means. */
  readonly onSelect?: () => void;
  /** Extra attributes for the button form (tabIndex, onKeyDown, data-*). */
  readonly buttonProps?: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "className" | "disabled" | "type" | "children"> & {
    readonly [key: `data-${string}`]: string | number | undefined;
  };
};

/** The accessible name a card would announce. */
export function playingCardName({ face, card, hanabi, label }: Pick<PlayingCardProps, "face" | "card" | "hanabi" | "label">): string {
  if (label) return label;
  if (face === "back") return "Face-down card";
  if (face === "withheld") return "Hidden card, not published";
  if (face === "slot") return "Empty card place";
  if (hanabi) return hanabiCardName(hanabi);
  if (card) return parseCardCode(card)?.name ?? card;
  return "Card";
}

/**
 * One card: face, back, the hatched "withheld" form, or an empty slot, with an accessible
 * name per card ("Queen of hearts", "Face-down card").
 *
 * Hidden information: a face is drawn only when `face` is "up" AND the card value is passed.
 * A back or withheld card never carries a value, so nothing private can leak into markup.
 */
export function PlayingCard(props: PlayingCardProps) {
  const { face, size = "md", selected = false, disabled = false, highlight = false, decorative = false, onSelect, buttonProps } = props;
  const parsed = face === "up" && props.card ? parseCardCode(props.card) : null;
  const hanabi = face === "up" ? props.hanabi : undefined;
  const name = playingCardName(props);
  const classes = [
    "ui-card",
    `ui-card--${size}`,
    `ui-card--${face}`,
    parsed?.red ? "ui-card--red" : "",
    hanabi ? `ui-card--hanabi ui-card--tone-${hanabi.colour}` : "",
    selected ? "ui-card--selected" : "",
    disabled ? "ui-card--off" : "",
    highlight ? "ui-card--highlight" : "",
  ].filter(Boolean).join(" ");
  const content = parsed ? (
    <>{parsed.rank}<span className="ui-card__suit" aria-hidden="true">{parsed.glyph}</span></>
  ) : hanabi ? (
    <>{hanabi.number}<span className="ui-card__colour" aria-hidden="true">{hanabiColourName(hanabi.colour)}</span></>
  ) : face === "up" && props.card ? (
    <span className="ui-card__raw">{props.card}</span>
  ) : null;
  if (onSelect) {
    return (
      <button
        {...buttonProps}
        type="button"
        className={classes}
        aria-label={name}
        aria-pressed={selected}
        disabled={disabled}
        onClick={onSelect}
      >
        {content}
      </button>
    );
  }
  if (decorative) return <span className={classes} aria-hidden="true">{content}</span>;
  return <span className={classes} role="img" aria-label={name}>{content}</span>;
}

export type CardFanProps = {
  /** How many cards are held. Only the count is public; the cards are never drawn. */
  readonly count: number;
  /** "withheld" for spectators (default), "back" for an opponent's hand in play. */
  readonly face?: "withheld" | "back";
  readonly size?: "sm" | "md";
  /** At most this many backs are drawn; the name always states the full count. */
  readonly max?: number;
};

/** A fanned stack of face-down cards, named by its count ("7 face-down cards"). */
export function CardFan({ count, face = "withheld", size = "sm", max = 13 }: CardFanProps) {
  const shown = Math.max(0, Math.min(count, max));
  const name = count === 0 ? "No cards held" : `${count} face-down ${count === 1 ? "card" : "cards"}`;
  return (
    <span className="ui-card-fan" role="img" aria-label={name}>
      {Array.from({ length: shown }, (_, i) => <PlayingCard key={i} face={face} size={size} decorative />)}
    </span>
  );
}
