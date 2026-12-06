"use client";

import { useRef, type CSSProperties, type FocusEvent, type ReactNode } from "react";
import { Anchor as Link } from "../anchor";
import { useStageMotion, type StageMotion } from "./use-stage-motion";

/** Slab materials from the stage design: cream (chess), felt (card table), blue (Connect Four), kaya (Go). */
export type FloatingBoardMaterial = "cream" | "felt" | "blue" | "kaya";

/** Where one board sits. Positions are the board centre as a percentage of the set. */
export type FloatingBoardPlacement = {
  readonly x: number;
  readonly y: number;
  /** CSS width of the slab, e.g. "clamp(190px, 19cqi, 280px)". */
  readonly width: string;
  /** Rest tilt in degrees, [x, y, z]. Boards face the title: left boards positive y, right boards negative. Halved at 919px and below. */
  readonly tilt: readonly [number, number, number];
  /** Drift period and phase in seconds. */
  readonly drift: { readonly period: number; readonly phase: number };
  /** Pointer parallax depth multiplier. */
  readonly depth: number;
  /** brightness() for far boards, below 1. */
  readonly dim?: number;
  /** Centre and width at 919px and below, where boards cross the screen edges. */
  readonly compact: { readonly x: number; readonly y: number; readonly width: string };
};

export type FloatingBoardItem = {
  /** Stable key, normally the game slug. */
  readonly id: string;
  /** The game's display name, shown on the slab. */
  readonly name: string;
  /** The game page. */
  readonly href: string;
  readonly material?: FloatingBoardMaterial;
  /** Decorative board picture (for example a GameAnimation or LegalDemonstration). Without it the slab shows the label only. */
  readonly artwork?: ReactNode;
  /** Overrides the design slot for this position in the list. Required for a fifth board. */
  readonly placement?: FloatingBoardPlacement;
};

export type FloatingBoardSetProps = {
  readonly items: readonly FloatingBoardItem[];
  /** "off" (or prefers-reduced-motion): no drift, no parallax, boards lie flat. */
  readonly motion?: StageMotion;
  /** Draw the two decorative orbit lines the boards sit on. Default on. */
  readonly orbits?: boolean;
  readonly className?: string;
};

/** The four design slots, in order: upper left, upper right, lower left, lower right. */
export const FLOATING_BOARD_PLACEMENTS: readonly FloatingBoardPlacement[] = [
  { x: 15, y: 27.4, width: "clamp(190px, 19cqi, 280px)", tilt: [9, 16, -7], drift: { period: 18, phase: -4 }, depth: 1.05, compact: { x: 14, y: 17, width: "38cqi" } },
  { x: 84.5, y: 24.6, width: "clamp(200px, 20.5cqi, 300px)", tilt: [-7, -17, 8], drift: { period: 23, phase: -11 }, depth: 0.4, dim: 0.84, compact: { x: 84, y: 21, width: "42cqi" } },
  { x: 18, y: 79.4, width: "clamp(180px, 17.5cqi, 256px)", tilt: [-11, 13, 6], drift: { period: 21, phase: -8 }, depth: 0.7, dim: 0.92, compact: { x: 17, y: 81, width: "36cqi" } },
  { x: 84, y: 75.9, width: "clamp(170px, 16cqi, 232px)", tilt: [10, -15, -8], drift: { period: 25, phase: -6 }, depth: 1.25, compact: { x: 86, y: 83, width: "34cqi" } },
];

function placementStyle(placement: FloatingBoardPlacement): CSSProperties {
  const [rx, ry, rz] = placement.tilt;
  return {
    "--ui-board-x": `${placement.x}%`,
    "--ui-board-y": `${placement.y}%`,
    "--ui-board-w": placement.width,
    "--ui-board-cx": `${placement.compact.x}%`,
    "--ui-board-cy": `${placement.compact.y}%`,
    "--ui-board-cw": placement.compact.width,
    "--ui-board-rx": `${rx}deg`,
    "--ui-board-ry": `${ry}deg`,
    "--ui-board-rz": `${rz}deg`,
    "--ui-board-dur": `${placement.drift.period}s`,
    "--ui-board-delay": `${placement.drift.phase}s`,
    "--ui-board-depth": String(placement.depth),
    ...(placement.dim !== undefined ? { "--ui-board-dim": String(placement.dim) } : {}),
  } as CSSProperties;
}

function revealFocusedBoard(event: FocusEvent<HTMLAnchorElement>) {
  const link = event.currentTarget;
  if (typeof link.matches === "function" && !link.matches(":focus-visible")) return;
  const rect = link.getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > window.innerHeight) link.scrollIntoView({ block: "center", behavior: "instant" });
}

/**
 * Tilted game-board slabs floating in the stage, each a link to its game page. The games, names,
 * links and artwork all arrive as items; positions default to the design's four slots.
 * Hover or focus pauses a board and zeroes its parallax; a focused board scrolls fully into view.
 */
export function FloatingBoardSet({ items, motion = "on", orbits = true, className = "" }: FloatingBoardSetProps) {
  const root = useRef<HTMLDivElement>(null);
  const active = useStageMotion(root, motion);
  const placed = items.flatMap((item, index) => {
    const placement = item.placement ?? FLOATING_BOARD_PLACEMENTS[index];
    return placement ? [{ item, placement }] : [];
  });
  return (
    <div ref={root} className={`ui-floating-board-set ${className}`.trim()} data-motion={motion} data-active={active ? "true" : "false"}>
      {orbits ? (
        <>
          <svg className="ui-floating-board-set__orbits ui-floating-board-set__orbits--wide" aria-hidden="true" focusable="false" viewBox="0 0 100 100" preserveAspectRatio="none">
            <ellipse cx="50" cy="50" rx="38" ry="58" vectorEffect="non-scaling-stroke" />
            <ellipse cx="50" cy="50" rx="41" ry="47" vectorEffect="non-scaling-stroke" />
          </svg>
          <svg className="ui-floating-board-set__orbits ui-floating-board-set__orbits--compact" aria-hidden="true" focusable="false" viewBox="0 0 100 100" preserveAspectRatio="none">
            <ellipse cx="50" cy="50" rx="48" ry="49.9" vectorEffect="non-scaling-stroke" />
            <ellipse cx="50" cy="50" rx="40.3" ry="54" vectorEffect="non-scaling-stroke" />
          </svg>
        </>
      ) : null}
      {placed.map(({ item, placement }) => (
        <div className="ui-floating-board-set__board" key={item.id} style={placementStyle(placement)} data-board={item.id} data-dim={placement.dim !== undefined ? "" : undefined}>
          <Link
            className="ui-floating-board-set__slab"
            href={item.href}
            prefetch={false}
            aria-label={`${item.name}, game page`}
            data-material={item.material ?? "cream"}
            data-artwork={item.artwork ? "true" : "false"}
            onFocus={revealFocusedBoard}
          >
            {item.artwork ? <div className="ui-floating-board-set__art" aria-hidden="true">{item.artwork}</div> : null}
            <span className="ui-floating-board-set__label">{item.name}</span>
          </Link>
        </div>
      ))}
    </div>
  );
}
