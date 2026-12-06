export type BattleshipCell = { readonly row: number; readonly col: number };

export type BattleshipShot = BattleshipCell & { readonly hit: boolean };

export type BattleshipWaters = {
  /** Whose fleet sits in these waters. */
  readonly owner: string;
  /** Who fired the shots on this grid. */
  readonly shooter: string;
  readonly shots: readonly BattleshipShot[];
  readonly shipsAfloat: number;
  readonly shipsTotal: number;
  /** The newest shot on this grid. */
  readonly last?: BattleshipCell | null;
  /**
   * Ship cells. Pass ONLY for the person's own fleet in play mode. Spectators never receive
   * fleets, and nothing about ship positions is drawn without this.
   */
  readonly ships?: readonly BattleshipCell[];
};

export type BattleshipPosition = {
  /** Grid size; the recorded variant is 5 x 5. */
  readonly size?: number;
  /** Two grids, kept apart: one per firing player. */
  readonly waters: readonly BattleshipWaters[];
};

export type BattleshipBoardProps = {
  readonly position: BattleshipPosition;
  readonly label?: string;
};

/** "You" reads as "Your waters" and "shots by you"; any other name takes "'s". */
function watersOf(owner: string): string {
  return owner === "You" ? "Your waters" : `${owner}'s waters`;
}

function shooterWord(shooter: string): string {
  return shooter === "You" ? "you" : shooter;
}

function watersName(w: BattleshipWaters): string {
  const hits = w.shots.filter((s) => s.hit).length;
  const misses = w.shots.length - hits;
  return `${watersOf(w.owner)}, shots by ${shooterWord(w.shooter)}: ${hits} ${hits === 1 ? "hit" : "hits"}, ${misses} ${misses === 1 ? "miss" : "misses"}. ${w.shipsAfloat} of ${w.shipsTotal} ships afloat.`;
}

export function describeBattleship(position: BattleshipPosition): string {
  return `Battleship. ${position.waters.map(watersName).join(" ")}`;
}

/**
 * Battleship: two public grids kept apart, each showing one player's shots (hit or miss)
 * and the ships still afloat.
 *
 * Hidden information: ships are never drawn unless the host passes `ships` for a grid,
 * which it does only for the person's own fleet in play. A spectator sees shots only.
 */
export function BattleshipBoard({ position, label }: BattleshipBoardProps) {
  const size = position.size ?? 5;
  return (
    <div className="ui-battleship-board" role="group" aria-label={label ?? describeBattleship(position)} style={{ ["--ui-bs-size" as string]: size }}>
      {position.waters.map((w, gi) => (
        <div key={gi} className="ui-battleship-board__waters">
          <div className="ui-battleship-board__title"><b>{watersOf(w.owner)}</b><span>{`Shots by ${shooterWord(w.shooter)}`}</span></div>
          <div className="ui-battleship-board__grid" role="img" aria-label={watersName(w)}>
            {Array.from({ length: size * size }, (_, i) => {
              const row = Math.floor(i / size);
              const col = i % size;
              const shot = w.shots.find((s) => s.row === row && s.col === col);
              const isLast = w.last ? w.last.row === row && w.last.col === col : false;
              const ship = w.ships ? w.ships.some((s) => s.row === row && s.col === col) : false;
              return (
                <div key={i} className="ui-battleship-board__cell" data-last={isLast ? "" : undefined} data-ship={ship ? "" : undefined}>
                  {shot ? (shot.hit ? <span className="ui-battleship-board__hit">HIT</span> : <span className="ui-battleship-board__miss" />) : null}
                </div>
              );
            })}
          </div>
          <div className="ui-battleship-board__afloat">{`${w.shipsAfloat} of ${w.shipsTotal} ships afloat`}</div>
        </div>
      ))}
    </div>
  );
}
