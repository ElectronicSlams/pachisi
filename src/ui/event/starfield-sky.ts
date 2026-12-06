// Pure, deterministic star generation for Starfield. No React, no DOM, no clock.
// Same seeded LCG as the original GrandSlamsStage layers; the parameters are the
// Grand Slams stage specification (December 2026).

export type StarLayerName = "far" | "middle" | "near";
export type StarTint = "white" | "blue" | "warm";

export type Star = {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  /** Per-star opacity, 0 to 1. */
  readonly o: number;
  readonly tint: StarTint;
  readonly halo: boolean;
  readonly spikes: boolean;
};

export type StarLayer = {
  readonly name: StarLayerName;
  readonly stars: readonly Star[];
};

export type StarSkyOptions = {
  /** Base seed. The far layer uses it as is, the middle layer seed + 26, the near layer seed + 72 (17, 43, 89 by default). */
  readonly seed?: number;
  readonly farCount?: number;
  readonly middleCount?: number;
  readonly nearCount?: number;
  /** Halos go on the largest near stars, up to the near count. */
  readonly haloCount?: number;
  /** Four-point spikes go on the largest near stars, up to the near count. */
  readonly spikeCount?: number;
  /** A low-density ellipse at the centre where copy sits. */
  readonly clearing?: boolean;
  /** One denser band through the centre at -24 degrees. */
  readonly band?: boolean;
};

export const STARFIELD_DEFAULTS = {
  seed: 17,
  farCount: 620,
  middleCount: 170,
  nearCount: 22,
  haloCount: 22,
  spikeCount: 5,
} as const;

/** The SVG coordinate space every layer is drawn in (sliced to cover). */
export const SKY_WIDTH = 1440;
export const SKY_HEIGHT = 900;
const CENTRE_X = SKY_WIDTH / 2;
const CENTRE_Y = SKY_HEIGHT / 2;
const BAND_ANGLE = (-24 * Math.PI) / 180;
const BAND_SIGMA = 170;
const CLEARING_RX = 400;
const CLEARING_RY = 170;
const NEAR_MIN_DISTANCE = 90;

function seeded(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function bandDensity(x: number, y: number) {
  const distance = -(x - CENTRE_X) * Math.sin(BAND_ANGLE) + (y - CENTRE_Y) * Math.cos(BAND_ANGLE);
  // 0.55 outside the band to 2 on its axis.
  return 0.55 + 1.45 * Math.exp(-(distance * distance) / (2 * BAND_SIGMA * BAND_SIGMA));
}

function clearingDistance(x: number, y: number) {
  return Math.hypot((x - CENTRE_X) / CLEARING_RX, (y - CENTRE_Y) / CLEARING_RY);
}

function clearingDensity(distance: number, floor: number) {
  if (distance >= 1.5) return 1;
  if (distance <= 1) return floor;
  return floor + ((1 - floor) * (distance - 1)) / 0.5;
}

const round = (value: number, places: number) => {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
};

const safeCount = (value: number | undefined, fallback: number) => {
  const count = value ?? fallback;
  return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
};

type LayerRecipe = {
  readonly name: StarLayerName;
  readonly seed: number;
  readonly count: number;
  readonly radius: (u: number) => number;
  readonly opacity: readonly [number, number];
  readonly floor: number;
  readonly tint: (u: number) => StarTint;
  readonly excludeInside?: number;
  readonly minDistance?: number;
};

function buildLayer(recipe: LayerRecipe, clearing: boolean, band: boolean) {
  const random = seeded(recipe.seed);
  const stars: { x: number; y: number; r: number; o: number; tint: StarTint }[] = [];
  const maxAttempts = recipe.count * 400;
  for (let attempt = 0; stars.length < recipe.count && attempt < maxAttempts; attempt += 1) {
    const x = random() * SKY_WIDTH;
    const y = random() * SKY_HEIGHT;
    const keep = random();
    const radiusU = random();
    const opacityU = random();
    const tintU = random();
    const distance = clearingDistance(x, y);
    if (clearing && recipe.excludeInside !== undefined && distance < recipe.excludeInside) continue;
    const probability = (band ? bandDensity(x, y) / 2 : 0.5) * (clearing ? clearingDensity(distance, recipe.floor) : 1);
    if (keep >= probability) continue;
    if (recipe.minDistance !== undefined && stars.some(star => Math.hypot(star.x - x, star.y - y) < recipe.minDistance!)) continue;
    const [low, high] = recipe.opacity;
    stars.push({ x, y, r: recipe.radius(radiusU), o: low + (high - low) * opacityU, tint: recipe.tint(tintU) });
  }
  return stars;
}

/** Builds the three star layers. The same options always give the same sky. */
export function buildStarSky(options: StarSkyOptions = {}): readonly StarLayer[] {
  const seed = Math.floor(options.seed ?? STARFIELD_DEFAULTS.seed);
  const clearing = options.clearing ?? true;
  const band = options.band ?? true;
  const nearCount = safeCount(options.nearCount, STARFIELD_DEFAULTS.nearCount);
  const haloCount = Math.min(nearCount, safeCount(options.haloCount, STARFIELD_DEFAULTS.haloCount));
  const spikeCount = Math.min(nearCount, safeCount(options.spikeCount, STARFIELD_DEFAULTS.spikeCount));
  const recipes: readonly LayerRecipe[] = [
    { name: "far", seed, count: safeCount(options.farCount, STARFIELD_DEFAULTS.farCount), radius: u => 0.35 + 0.6 * u ** 2.2, opacity: [0.28, 0.68], floor: 0.12, tint: () => "white" },
    { name: "middle", seed: seed + 26, count: safeCount(options.middleCount, STARFIELD_DEFAULTS.middleCount), radius: u => 0.7 + 0.9 * u ** 1.8, opacity: [0.5, 0.85], floor: 0.08, tint: u => (u < 0.12 ? "blue" : u < 0.18 ? "warm" : "white") },
    { name: "near", seed: seed + 72, count: nearCount, radius: u => 1.2 + 1.3 * u ** 1.5, opacity: [0.92, 0.92], floor: 0, tint: () => "white", excludeInside: 1.3, minDistance: NEAR_MIN_DISTANCE },
  ];
  return recipes.map(recipe => {
    const raw = buildLayer(recipe, clearing, band);
    const bySize = raw.map((star, index) => ({ index, r: star.r })).sort((a, b) => b.r - a.r || a.index - b.index);
    const haloed = new Set(recipe.name === "near" ? bySize.slice(0, haloCount).map(entry => entry.index) : []);
    const spiked = new Set(recipe.name === "near" ? bySize.slice(0, spikeCount).map(entry => entry.index) : []);
    return {
      name: recipe.name,
      stars: raw.map((star, index) => ({
        x: round(star.x, 1),
        y: round(star.y, 1),
        r: round(star.r, 2),
        o: round(star.o, 2),
        tint: star.tint,
        halo: haloed.has(index),
        spikes: spiked.has(index),
      })),
    };
  });
}

/** SVG path for a four-point spike: length r x 9, half-width r x 0.34. */
export function spikePath(star: Pick<Star, "x" | "y" | "r">) {
  const length = round(star.r * 9, 2);
  const width = round(star.r * 0.34, 2);
  const { x, y } = star;
  const p = (a: number, b: number) => `${round(a, 2)} ${round(b, 2)}`;
  return `M${p(x - length, y)}L${p(x, y - width)}L${p(x + length, y)}L${p(x, y + width)}Z`
    + `M${p(x, y - length)}L${p(x + width, y)}L${p(x, y + length)}L${p(x - width, y)}Z`;
}
