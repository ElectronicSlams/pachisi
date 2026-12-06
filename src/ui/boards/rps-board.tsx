export type RpsThrow = "rock" | "paper" | "scissors";

export type RpsHand =
  | { readonly id: string; readonly name: string; readonly state: "waiting" }
  | { readonly id: string; readonly name: string; readonly state: "sealed" }
  | { readonly id: string; readonly name: string; readonly state: "revealed"; readonly throw: RpsThrow };

export type RpsPosition = {
  readonly hands: readonly RpsHand[];
  /** Index of the round winner once both throws are revealed; null is a draw. */
  readonly winner?: number | null;
};

export type RpsBoardProps = {
  readonly position: RpsPosition;
  readonly label?: string;
};

const WORD: Record<RpsThrow, string> = { rock: "Rock", paper: "Paper", scissors: "Scissors" };

/** True only when every hand is revealed: the joint reveal. */
function allRevealed(position: RpsPosition): boolean {
  return position.hands.length > 0 && position.hands.every((h) => h.state === "revealed");
}

export function describeRps(position: RpsPosition): string {
  const open = allRevealed(position);
  const parts = position.hands.map((h) => {
    if (open && h.state === "revealed") return `${h.name} threw ${h.throw}`;
    return h.state === "waiting" ? `${h.name} has not thrown yet` : `${h.name}'s throw is sealed`;
  });
  return `Rock Paper Scissors. ${parts.join(". ")}.`;
}

/**
 * Rock Paper Scissors: sealed throws until the joint reveal.
 *
 * Hidden information: a throw is drawn only when the host passes it (state "revealed") AND
 * every hand is revealed. Until then a made throw shows as "Sealed" and no throw is ever
 * shown that has not been made.
 */
export function RpsBoard({ position, label }: RpsBoardProps) {
  const open = allRevealed(position);
  return (
    <div className="ui-rps-board" role="group" aria-label={label ?? describeRps(position)}>
      {position.hands.map((h, i) => {
        if (open && h.state === "revealed") {
          const won = position.winner === i;
          const sub = position.winner === null || position.winner === undefined ? (position.winner === null ? "Draws the round" : "Thrown") : won ? "Wins the round" : "Loses the round";
          return (
            <div key={h.id} className="ui-rps-board__hand" data-won={won ? "" : undefined}>
              <small><b>{h.name}</b></small>
              <span className="ui-rps-board__word">{WORD[h.throw]}</span>
              <small>{sub}</small>
            </div>
          );
        }
        const made = h.state !== "waiting";
        return (
          <div key={h.id} className="ui-rps-board__hand" data-sealed={made ? "" : undefined}>
            <small><b>{h.name}</b></small>
            <span className="ui-rps-board__word">{made ? "Sealed" : ""}</span>
            <small>{made ? "Thrown. Hidden until both have thrown." : "Yet to throw"}</small>
          </div>
        );
      })}
    </div>
  );
}
