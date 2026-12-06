"use client";
import { useRef, useState, type KeyboardEvent } from "react";
import { cardName, type CardCode } from "./cards";
import { PlayingCard } from "./playing-card";

export type PlayableCard = {
  readonly card: CardCode;
  /** The host's own legal-action token, reported unchanged ("play:QC"). */
  readonly token: string;
};

export type CardHandProps = {
  /** The person's own cards. Only ever passed in play mode, for the person's own seat. */
  readonly cards: readonly CardCode[];
  /** Cards the host says can be played now, with their action tokens. Nothing else is pressable. */
  readonly playable: readonly PlayableCard[];
  /** Reports one chosen action token. */
  readonly onPlay: (token: string) => void;
  /** Accessible name of the hand ("Your hand. Clubs were led, so only your clubs can be played."). */
  readonly label: string;
  /** Why the other cards cannot be played, appended to their names ("clubs were led"). */
  readonly blockedReason?: string;
  /** Holds the whole hand while a move is confirmed or the model plays. */
  readonly disabled?: boolean;
  /** Controlled selection. Omit to let the hand keep its own. */
  readonly selected?: CardCode | null;
  readonly onSelectedChange?: (card: CardCode | null) => void;
};

/**
 * The person's own hand of cards in play: select lifts a card, a second press plays it.
 * Arrow keys move along the playable cards, Home and End jump, Enter or Space selects then
 * plays, Escape clears the selection. Cards the host has not listed as playable are dimmed
 * and disabled, and say why.
 *
 * Hidden information: this renders only the cards it is given, which the host supplies for
 * the person's own seat in play mode. It is never used for a spectator.
 */
export function CardHand({ cards, playable, onPlay, label, blockedReason, disabled = false, selected: selectedProp, onSelectedChange }: CardHandProps) {
  const [ownSelected, setOwnSelected] = useState<CardCode | null>(null);
  const selected = selectedProp !== undefined ? selectedProp : ownSelected;
  const setSelected = (card: CardCode | null) => {
    if (selectedProp === undefined) setOwnSelected(card);
    onSelectedChange?.(card);
  };
  const tokenFor = (card: CardCode) => playable.find((p) => p.card === card)?.token;
  const enabled = cards.map((c, i) => (!disabled && tokenFor(c) !== undefined ? i : -1)).filter((i) => i >= 0);
  const [focusIndex, setFocusIndex] = useState<number>(-1);
  const current = enabled.includes(focusIndex) ? focusIndex : (enabled[0] ?? -1);
  const root = useRef<HTMLDivElement>(null);

  const focusCard = (index: number) => {
    setFocusIndex(index);
    root.current?.querySelector<HTMLButtonElement>(`[data-card-index="${index}"]`)?.focus();
  };
  const press = (card: CardCode) => {
    const token = tokenFor(card);
    if (disabled || token === undefined) return;
    if (selected === card) {
      setSelected(null);
      onPlay(token);
      return;
    }
    setSelected(card);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const at = enabled.indexOf(index);
    if (at < 0) return;
    let next: number | undefined;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = enabled[(at + 1) % enabled.length];
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = enabled[(at - 1 + enabled.length) % enabled.length];
    else if (event.key === "Home") next = enabled[0];
    else if (event.key === "End") next = enabled[enabled.length - 1];
    else if (event.key === "Escape") { setSelected(null); return; }
    if (next === undefined) return;
    event.preventDefault();
    focusCard(next);
  };

  return (
    <div className="ui-card-hand" role="group" aria-label={label} ref={root}>
      {cards.map((card, index) => {
        const canPlay = !disabled && tokenFor(card) !== undefined;
        const isSelected = selected === card;
        const name = cardName(card);
        const accessible = isSelected
          ? `${name}, selected. Press again to play it`
          : canPlay
            ? `${name}, can be played`
            : disabled
              ? name
              : `${name}, cannot be played${blockedReason ? `: ${blockedReason}` : ""}`;
        return (
          <PlayingCard
            key={`${card}-${index}`}
            face="up"
            card={card}
            size="hand"
            selected={isSelected}
            disabled={!canPlay}
            label={accessible}
            onSelect={() => press(card)}
            buttonProps={{
              tabIndex: index === current ? 0 : -1,
              onKeyDown: (event) => onKeyDown(event, index),
              onFocus: () => setFocusIndex(index),
              "data-card-index": index,
            }}
          />
        );
      })}
    </div>
  );
}
