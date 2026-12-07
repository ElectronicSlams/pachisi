"use client";

/* Original flat stones for eSlams Go, drawn for this repo (see assets/apps/go/README.md). Colours come from the kit's piece
   tokens, so the black stone is the theme's dark piece and the white stone its light piece. */
import type { GoColour } from "./rules";

/** The stone circle in a 40-unit box: a 1.5-unit gap to the box edge, so neighbouring stones never touch. */
export const STONE_GEOMETRY = { box: 40, centre: 20, radius: 18.5 } as const;

export type GoStoneProps = {
  readonly colour: GoColour;
  /** "board" fills a point; "small" sits in a name bar or the record. */
  readonly size?: "board" | "small";
  /** A stone about to be placed: drawn faint with a firm ring. */
  readonly ghost?: boolean;
  readonly className?: string;
};

/** One stone. Always decorative: the point or the control carries the spoken label. */
export function GoStone({ colour, size = "board", ghost = false, className = "" }: GoStoneProps) {
  const { box, centre, radius } = STONE_GEOMETRY;
  return (
    <svg
      className={`app-go-stone app-go-stone--${colour} app-go-stone--${size}${ghost ? " app-go-stone--ghost" : ""} ${className}`.trim()}
      viewBox={`0 0 ${box} ${box}`}
      aria-hidden="true"
      focusable="false"
      data-stone={colour === "black" ? "B" : "W"}
    >
      <circle className="app-go-stone__body" cx={centre} cy={centre} r={radius} />
    </svg>
  );
}
