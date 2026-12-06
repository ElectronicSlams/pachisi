"use client";
import type { KeyboardEvent } from "react";
import type { SeriesUnit } from "./format";
import { unitCount } from "./format";

export type SeriesLengthControlProps = {
  /** "hand" labels it "Number of hands"; "round" labels it "Number of rounds". */
  readonly unit: SeriesUnit;
  readonly value: number;
  readonly onChange: (value: number) => void;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly disabled?: boolean;
};

export function SeriesLengthControl({ unit, value, onChange, min = 3, max = 60, step = 3, disabled = false }: SeriesLengthControlProps) {
  const plural = `${unit}s`;
  const set = (next: number) => {
    const clamped = Math.min(max, Math.max(min, next));
    if (clamped !== value) onChange(clamped);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (disabled) return;
    const moves: Record<string, number> = { ArrowUp: value + step, ArrowRight: value + step, ArrowDown: value - step, ArrowLeft: value - step, Home: min, End: max };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    set(next);
  };
  return (
    <div aria-label={`Number of ${plural}`} className="ui-series-length" data-disabled={disabled || undefined} onKeyDown={onKeyDown} role="group">
      <button aria-label={`Fewer ${plural}`} disabled={disabled || value <= min} onClick={() => set(value - step)} type="button">−</button>
      <output aria-live="polite" className="mono">{unitCount(unit, value)}</output>
      <button aria-label={`More ${plural}`} disabled={disabled || value >= max} onClick={() => set(value + step)} type="button">+</button>
    </div>
  );
}
