/**
 * Motion, haptics and sound for the single-game apps. Types and timings only: the kit plays
 * nothing and ships no audio. Durations match the CSS tokens in styles/apps/tokens.css and
 * fall to zero under reduced motion.
 */
export const APP_MOTION = {
  /** A piece, stone, card or hand moving to its place. */
  move: 220,
  /** A simultaneous reveal (both picks, a showdown). */
  reveal: 300,
  /** A sheet or dialog rising. */
  sheet: 240,
  /** The result settling. */
  result: 520,
  /** One cycle of the open cell while the model is to move. */
  pending: 1200,
} as const;
export type AppMotionToken = keyof typeof APP_MOTION;

/** Shared transition classes in styles/apps/kit.css. Each respects reduced motion. */
export const APP_TRANSITIONS = {
  fadeIn: "app-fade-in",
  sheetRise: "app-sheet-rise",
  reveal: "app-reveal",
  pending: "app-pending",
  settle: "app-settle",
} as const;
export type AppTransition = (typeof APP_TRANSITIONS)[keyof typeof APP_TRANSITIONS];

/** Duration to use for a token, zero when the person asked for reduced motion. */
export function motionDuration(token: AppMotionToken, reducedMotion: boolean): number {
  return reducedMotion ? 0 : APP_MOTION[token];
}

/**
 * The three haptics. There are no others, and there is no confetti.
 * - "move-landed": the model's move lands on the board.
 * - "turn-after-wait": it is the person's turn after a long think.
 * - "result": the game ends.
 */
export type AppHaptic = "move-landed" | "turn-after-wait" | "result";
export const APP_HAPTICS: readonly AppHaptic[] = ["move-landed", "turn-after-wait", "result"];

/** Sound cues shared by every app. A game adds its own with the type parameter. */
export type AppBaseSoundCue = "move" | "start" | "win" | "loss" | "draw";
export type AppSoundCue<Extra extends string = never> = AppBaseSoundCue | Extra;
export const APP_BASE_SOUND_CUES: readonly AppBaseSoundCue[] = ["move", "start", "win", "loss", "draw"];

/** Host callbacks a screen may call. The host decides whether sound or haptics are on. */
export type AppFeedback<Extra extends string = never> = {
  readonly haptic?: (haptic: AppHaptic) => void;
  readonly sound?: (cue: AppSoundCue<Extra>) => void;
};
