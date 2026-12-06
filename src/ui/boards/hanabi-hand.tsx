"use client";
import { useRef, useState, type KeyboardEvent } from "react";
import { Button } from "../button";
import { hanabiColourName, type HanabiColour } from "./cards";
import { PlayingCard } from "./playing-card";

/** What a holder has been told about one card in their hand. */
export type HanabiKnown = { readonly colour?: HanabiColour; readonly number?: number };

export type HanabiSlotActions = {
  /** Slot index, from 0. */
  readonly slot: number;
  /** Host token for playing this card, if legal. */
  readonly play?: string;
  /** Host token for discarding this card, if legal. */
  readonly discard?: string;
};

export type HanabiHandProps = {
  /** What the person has been told about each of their own cards, one entry per card held. */
  readonly told: readonly HanabiKnown[];
  /** Legal play and discard tokens per slot, from the host. */
  readonly actions: readonly HanabiSlotActions[];
  /** Legal hint tokens with their button words ("Red", "3"), from the host. */
  readonly hints: readonly { readonly label: string; readonly token: string }[];
  /** The partner's name, for the hint prompt. */
  readonly partnerName: string;
  readonly onAction: (token: string) => void;
  readonly disabled?: boolean;
  /** Controlled selection (slot index). Omit to let the hand keep its own. */
  readonly selected?: number | null;
  readonly onSelectedChange?: (slot: number | null) => void;
};

export function hanabiKnownText(known: HanabiKnown): string {
  const parts = [known.colour ? hanabiColourName(known.colour) : "", known.number !== undefined ? String(known.number) : ""].filter(Boolean);
  return parts.length ? parts.join(" · ") : "No hints";
}

function knownSentence(known: HanabiKnown): string {
  if (known.colour && known.number !== undefined) return `you know it is ${known.colour} and a ${known.number}`;
  if (known.colour) return `you know it is ${known.colour}`;
  if (known.number !== undefined) return `you know it is a ${known.number}`;
  return "no hints yet";
}

/**
 * The person's own Hanabi hand in play: face down to them, with what they have been told
 * under each card. Select a card, then play or discard it, or spend a clue on the partner.
 * Arrow keys move along the hand, Enter or Space selects, Escape clears.
 *
 * Hidden information: the person never sees their own cards, so this component has no prop
 * for their faces at all; it draws backs and the hints the host passes.
 */
export function HanabiHand({ told, actions, hints, partnerName, onAction, disabled = false, selected: selectedProp, onSelectedChange }: HanabiHandProps) {
  const [ownSelected, setOwnSelected] = useState<number | null>(null);
  const selected = selectedProp !== undefined ? selectedProp : ownSelected;
  const setSelected = (slot: number | null) => {
    if (selectedProp === undefined) setOwnSelected(slot);
    onSelectedChange?.(slot);
  };
  const [focusIndex, setFocusIndex] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const current = focusIndex < told.length ? focusIndex : 0;
  const move = (index: number) => {
    setFocusIndex(index);
    root.current?.querySelector<HTMLButtonElement>(`[data-slot-index="${index}"]`)?.focus();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const n = told.length;
    let next: number | undefined;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % n;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + n) % n;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = n - 1;
    else if (event.key === "Escape") { setSelected(null); return; }
    if (next === undefined) return;
    event.preventDefault();
    move(next);
  };
  const chosen = selected !== null ? actions.find((a) => a.slot === selected) : undefined;
  const fire = (token: string | undefined) => {
    if (!token || disabled) return;
    setSelected(null);
    onAction(token);
  };
  return (
    <div className="ui-hanabi-hand">
      <div className="ui-hanabi-hand__cards" role="group" aria-label="Your hand" ref={root}>
        {told.map((known, index) => {
          const isSelected = selected === index;
          return (
            <button
              key={index}
              type="button"
              className="ui-hanabi-hand__slot"
              aria-label={`Card ${index + 1}${isSelected ? ", selected" : ""}: ${knownSentence(known)}`}
              aria-pressed={isSelected}
              disabled={disabled}
              tabIndex={index === current ? 0 : -1}
              data-slot-index={index}
              onFocus={() => setFocusIndex(index)}
              onKeyDown={(event) => onKeyDown(event, index)}
              onClick={() => setSelected(isSelected ? null : index)}
            >
              <PlayingCard face="back" size="hand" selected={isSelected} decorative />
              <span>{hanabiKnownText(known)}</span>
            </button>
          );
        })}
      </div>
      {!disabled ? (
        <div className="ui-hanabi-hand__actions">
          {selected !== null ? (
            <div className="ui-board-acts" role="group" aria-label={`With card ${selected + 1}`}>
              <Button variant="primary" disabled={!chosen?.play} onClick={() => fire(chosen?.play)}>{`Play card ${selected + 1}`}</Button>
              <Button variant="secondary" disabled={!chosen?.discard} onClick={() => fire(chosen?.discard)}>{`Discard card ${selected + 1}`}</Button>
            </div>
          ) : null}
          {hints.length ? (
            <div className="ui-hanabi-hand__hints">
              <span className="ui-board-lab">{`Or spend a clue: tell ${partnerName} which of its cards are`}</span>
              <div className="ui-board-acts" role="group" aria-label="Give a hint">
                {hints.map((h) => <Button key={h.token} variant="secondary" onClick={() => fire(h.token)}>{h.label}</Button>)}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
