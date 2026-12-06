"use client";
import { useRovingFocus } from "./use-playing-keys";

export type SideOption = {
  /** Host value, for example `player_1` to `player_4`. */
  readonly value: string;
  /** The game's own word: "White", "Seat 2", "You lead". */
  readonly label: string;
  /** Who moves first, said plainly: "White moves first. That is you." */
  readonly helper?: string;
  /** True for the side that moves first. */
  readonly starts?: boolean;
};

export type SidePickerProps = {
  /** Empty for simultaneous games: no picker, only "Nobody goes first." */
  readonly options: readonly SideOption[];
  readonly value: string | null;
  readonly onChange: (value: string) => void;
  /** Group name: "Your side", "Who leads", "Your seat". */
  readonly label?: string;
  readonly disabled?: boolean;
};

export function SidePicker({ options, value, onChange, label = "Your side", disabled = false }: SidePickerProps) {
  const roving = useRovingFocus(options.length);
  if (options.length === 0) return <p className="ui-side-picker ui-playing-dim">Nobody goes first.</p>;
  const checkedIndex = options.findIndex((option) => option.value === value);
  const focusIndex = checkedIndex >= 0 ? checkedIndex : 0;
  const current = checkedIndex >= 0 ? options[checkedIndex] : undefined;
  return (
    <div className="ui-side-picker">
      <div aria-label={label} className="ui-playing-seg" role="radiogroup">
        {options.map((option, index) => (
          <button
            aria-checked={option.value === value}
            disabled={disabled}
            key={option.value}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => roving.onKeyDown(event, index, (next) => {
              const target = options[next];
              if (target) onChange(target.value);
            })}
            ref={roving.register(index)}
            role="radio"
            tabIndex={index === focusIndex ? 0 : -1}
            type="button"
          >
            {option.label}
          </button>
        ))}
      </div>
      {current?.helper ? <p className="ui-playing-dim">{current.helper}</p> : null}
    </div>
  );
}
