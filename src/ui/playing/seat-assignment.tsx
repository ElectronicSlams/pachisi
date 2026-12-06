"use client";
import type { ReactNode } from "react";
import { Button } from "../button";
import type { PlayModel } from "./format";
import { PersonMark, PlayingMark } from "./playing-mark";

export type SeatParticipant = { readonly kind: "person" } | { readonly kind: "model"; readonly model: PlayModel };

export type Seat = {
  readonly seatId: string;
  /** "Seat 2". */
  readonly label: string;
  readonly participant: SeatParticipant;
  /** Extra words after the seat label, for example "acts first when the table opens". */
  readonly note?: string;
};

export type SeatAssignmentProps = {
  readonly seats: readonly Seat[];
  /** Opens the ModelPicker for one seat. */
  readonly onChange: (seatId: string) => void;
  readonly onShuffle?: () => void;
  /** False when fewer models can play the game than there are model seats. */
  readonly canShuffle?: boolean;
  /** The seat whose picker is open, and that picker (supplied by the host). */
  readonly openSeatId?: string | null;
  readonly picker?: ReactNode;
  /** Announcement of the last change, for example "Seat 2 is now GPT-4.1 Mini." */
  readonly announcement?: string;
  readonly disabled?: boolean;
  readonly renderMark?: (model: PlayModel) => ReactNode;
};

export function SeatAssignment({ seats, onChange, onShuffle, canShuffle = true, openSeatId = null, picker, announcement, disabled = false, renderMark }: SeatAssignmentProps) {
  const firstSeatOf = new Map<string, string>();
  for (const seat of seats) {
    if (seat.participant.kind === "model" && !firstSeatOf.has(seat.participant.model.id)) firstSeatOf.set(seat.participant.model.id, seat.label);
  }
  return (
    <div className="ui-seat-assignment">
      <div aria-label="Who sits where" className="ui-seat-assignment__seats" role="group">
        {seats.map((seat) => {
          const participant = seat.participant;
          if (participant.kind === "person") {
            return (
              <div className="ui-playing-seat" key={seat.seatId}>
                <PersonMark />
                <div className="ui-playing-grow">
                  <div className="ui-playing-name">You</div>
                  <div className="ui-playing-plate-sub">{seat.note ? `${seat.label} · ${seat.note}` : seat.label}</div>
                </div>
              </div>
            );
          }
          const firstSeat = firstSeatOf.get(participant.model.id);
          const repeat = firstSeat && firstSeat !== seat.label ? ` · also in ${firstSeat}` : "";
          return (
            <div className="ui-seat-assignment__slot" key={seat.seatId}>
              <div className="ui-playing-seat">
                <PlayingMark model={participant.model} renderMark={renderMark} />
                <div className="ui-playing-grow">
                  <div className="ui-playing-name">{participant.model.name}</div>
                  <div className="ui-playing-plate-sub">{seat.label} · {participant.model.providerName}{repeat}{seat.note ? ` · ${seat.note}` : ""}</div>
                </div>
                <Button aria-expanded={openSeatId === seat.seatId} aria-label={`Change the model in ${seat.label}`} disabled={disabled} onClick={() => onChange(seat.seatId)} size="sm" variant="ghost">Change</Button>
              </div>
              {openSeatId === seat.seatId && picker ? <div className="ui-seat-assignment__picker">{picker}</div> : null}
            </div>
          );
        })}
      </div>
      {onShuffle ? (
        <div className="ui-seat-assignment__shuffle">
          <Button disabled={disabled || !canShuffle} onClick={onShuffle} size="sm" variant="secondary"><span aria-hidden="true" className="ui-playing-icon-shuffle" />Shuffle the models</Button>
          <span className="ui-playing-dim">{canShuffle ? "A model may sit in more than one seat." : "Too few models can play this game to shuffle."}</span>
        </div>
      ) : null}
      <p aria-live="polite" className="sr-only">{announcement ?? ""}</p>
    </div>
  );
}
