"use client";

import { useId, useMemo, useRef, type ReactNode } from "react";
import { buildStarSky, SKY_HEIGHT, SKY_WIDTH, spikePath, STARFIELD_DEFAULTS, type Star, type StarTint } from "./starfield-sky";
import { useStageMotion, type StageMotion } from "./use-stage-motion";

export type StarfieldProps = {
  /** Seed for the whole sky. The same seed and counts always draw the same stars. */
  readonly seed?: number;
  readonly farCount?: number;
  readonly middleCount?: number;
  readonly nearCount?: number;
  /** Halos on the largest near stars. */
  readonly haloCount?: number;
  /** Four-point spikes on the largest near stars. */
  readonly spikeCount?: number;
  /** Leave a low-density ellipse at the centre for copy. Default on. */
  readonly clearing?: boolean;
  /** One denser band through the centre. Default on. */
  readonly band?: boolean;
  /** "off" (or prefers-reduced-motion) keeps the sky still: no drift, no pointer parallax. */
  readonly motion?: StageMotion;
  readonly className?: string;
  /** Content drawn above the sky. */
  readonly children?: ReactNode;
};

const TINTS: readonly StarTint[] = ["white", "blue", "warm"];

/**
 * The always-night space world, with no boards. Three seeded SVG star layers share one slow camera
 * drift; each layer moves by its own amplitude. No canvas loop, no clock, no data.
 */
export function Starfield({
  seed = STARFIELD_DEFAULTS.seed,
  farCount = STARFIELD_DEFAULTS.farCount,
  middleCount = STARFIELD_DEFAULTS.middleCount,
  nearCount = STARFIELD_DEFAULTS.nearCount,
  haloCount = STARFIELD_DEFAULTS.haloCount,
  spikeCount = STARFIELD_DEFAULTS.spikeCount,
  clearing = true,
  band = true,
  motion = "on",
  className = "",
  children,
}: StarfieldProps) {
  const root = useRef<HTMLDivElement>(null);
  const haloId = useId();
  const active = useStageMotion(root, motion);
  const layers = useMemo(
    () => buildStarSky({ seed, farCount, middleCount, nearCount, haloCount, spikeCount, clearing, band }),
    [seed, farCount, middleCount, nearCount, haloCount, spikeCount, clearing, band],
  );
  return (
    <div ref={root} className={`ui-starfield ${className}`.trim()} data-motion={motion} data-active={active ? "true" : "false"}>
      {layers.map(layer => (
        <div className={`ui-starfield__layer ui-starfield__layer--${layer.name}`} key={layer.name} aria-hidden="true" data-stars={layer.name}>
          <svg className="ui-starfield__sky" viewBox={`0 0 ${SKY_WIDTH} ${SKY_HEIGHT}`} preserveAspectRatio="xMidYMid slice" focusable="false">
            {layer.stars.some(star => star.halo) ? (
              <>
                <defs>
                  <radialGradient id={haloId}>
                    <stop offset="0" stopColor="currentColor" stopOpacity=".26" />
                    <stop offset=".35" stopColor="currentColor" stopOpacity=".09" />
                    <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <g>{layer.stars.filter(star => star.halo).map((star, index) => <circle key={index} cx={star.x} cy={star.y} r={Math.round(star.r * 450) / 100} fill={`url(#${haloId})`} />)}</g>
              </>
            ) : null}
            {layer.stars.some(star => star.spikes) ? (
              <g className="ui-starfield__spikes">{layer.stars.filter(star => star.spikes).map((star, index) => <path key={index} d={spikePath(star)} />)}</g>
            ) : null}
            {TINTS.map(tint => {
              const stars = layer.stars.filter(star => star.tint === tint);
              return stars.length ? <g className={`ui-starfield__stars ui-starfield__stars--${tint}`} key={tint}>{stars.map(renderStar)}</g> : null;
            })}
          </svg>
        </div>
      ))}
      {children}
    </div>
  );
}

function renderStar(star: Star, index: number) {
  return <circle key={index} cx={star.x} cy={star.y} r={star.r} opacity={star.o} />;
}
