/* The three picks and the sealed back, drawn for this app. Original vector work (see
   assets/apps/rps/README.md); the standalone SVG files carry the same paths.
   Each pick is told apart by its silhouette alone: a compact fist (rock), a tall open hand with
   four fingers and a thumb (paper), two fingers in a V over a fist (scissors). Colour is never the cue. */
import type { ReactNode } from "react";
import type { RpsPick } from "./rules";

/** Path data on a 24 by 24 grid, shared with assets/apps/rps/*.svg. */
export const RPS_GLYPH_PATHS = {
  rock: {
    outline: "M5.5 12.5V9.75a1.75 1.75 0 0 1 3.5 0a1.75 1.75 0 0 1 3.5 0a1.75 1.75 0 0 1 3.5 0a1.75 1.75 0 0 1 3.5 0V16.5c0 2.6-1.9 4.5-4.5 4.5H10c-2.6 0-4.5-1.9-4.5-4.5Z",
    detail: "M9 9.75V12.5M12.5 9.75V12.5M16 9.75V12.5M5.5 14.5H12a1.5 1.5 0 0 1 0 3H8.5",
  },
  paper: {
    outline: "M9.5 21C7.6 21 6.4 19.9 5.8 18.4L3.3 12.6a1.3 1.3 0 0 1 2.3-1.2L7.8 14.6V6a1.3 1.3 0 0 1 2.6 0V4.3a1.3 1.3 0 0 1 2.6 0V5.3a1.3 1.3 0 0 1 2.6 0V7.8a1.3 1.3 0 0 1 2.6 0V16c0 2.9-1.8 5-4.6 5Z",
    detail: "M10.4 7.2V12M13 6.6V12M15.6 9V12",
  },
  scissors: {
    fingers: [
      { x: -1.4, y: -9.6, width: 2.8, height: 11, transform: "translate(9.6 13.2) rotate(-20)" },
      { x: -1.4, y: -10.2, width: 2.8, height: 11.6, transform: "translate(13.2 13.2) rotate(18)" },
    ],
    outline: "M7.2 12.5H17a2 2 0 0 1 2 2V16.8c0 2.5-1.9 4.2-4.4 4.2H10.2c-2.5 0-4.2-1.7-4.2-4.2V13.7a1.2 1.2 0 0 1 1.2-1.2Z",
    detail: "M16.2 12.5V15.2M6 15.6H11.6a1.5 1.5 0 0 1 0 3H8.4",
  },
  sealed: {
    outline: "M5 3.5H19a1 1 0 0 1 1 1V19.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z",
    detail: "M4 9.5L10 3.5M4 15.5L16 3.5M7 20.5L20 7.5M13 20.5L20 13.5",
    seal: { cx: 12, cy: 12, r: 3.4 },
  },
} as const;

export type RpsGlyphVariant = "outline" | "solid";

export type RpsGlyphProps = {
  readonly pick: RpsPick;
  /** "solid": filled in ink (the round's winner). "outline": drawn in line (the default). */
  readonly variant?: RpsGlyphVariant;
  /** Spoken name; omit when the text beside it already says the pick. */
  readonly label?: string;
  readonly className?: string;
};

function frame(children: ReactNode, className: string, label?: string) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** One pick as a drawing. Sized in em by the surrounding text, or by the class. */
export function RpsGlyph({ pick, variant = "outline", label, className = "" }: RpsGlyphProps) {
  const css = `app-rps-glyph app-rps-glyph--${variant} app-rps-glyph--${pick} ${className}`.trim();
  if (pick === "scissors") {
    const shape = RPS_GLYPH_PATHS.scissors;
    return frame(
      <>
        {shape.fingers.map((finger, index) => <rect key={index} className="app-rps-glyph__body" rx={1.4} {...finger} />)}
        <path className="app-rps-glyph__body" d={shape.outline} />
        <path className="app-rps-glyph__detail" d={shape.detail} />
      </>,
      css,
      label,
    );
  }
  const shape = RPS_GLYPH_PATHS[pick];
  return frame(
    <>
      <path className="app-rps-glyph__body" d={shape.outline} />
      <path className="app-rps-glyph__detail" d={shape.detail} />
    </>,
    css,
    label,
  );
}

/** The back of a sealed pick: a hatched card with a seal. Never carries the pick. */
export function RpsSealedGlyph({ label, className = "" }: { readonly label?: string; readonly className?: string }) {
  const shape = RPS_GLYPH_PATHS.sealed;
  return frame(
    <>
      <path className="app-rps-glyph__body" d={shape.outline} />
      <path className="app-rps-glyph__hatch" d={shape.detail} />
      <circle className="app-rps-glyph__seal" {...shape.seal} />
    </>,
    `app-rps-glyph app-rps-glyph--sealed ${className}`.trim(),
    label,
  );
}
