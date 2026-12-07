/** The four single-game apps. Each owns its folder under src/apps/<game>/. */
export type AppGame = "chess" | "rps" | "holdem" | "go";
export const APP_GAMES: readonly AppGame[] = ["chess", "rps", "holdem", "go"];

/** The six themes from the chess app design, in picker order. */
export type AppThemeName = "classic-light" | "classic-dark" | "neon" | "club" | "arcade" | "midnight";
/** A theme choice: one of the six, or "system" (Classic Light or Classic Dark, following the phone). */
export type AppThemeChoice = AppThemeName | "system";
export const APP_THEMES: readonly AppThemeName[] = ["classic-light", "classic-dark", "neon", "club", "arcade", "midnight"];
export const APP_THEME_LABELS: Readonly<Record<AppThemeChoice, string>> = {
  system: "Match my phone",
  "classic-light": "Classic Light",
  "classic-dark": "Classic Dark",
  neon: "Neon",
  club: "Club",
  arcade: "Arcade",
  midnight: "Midnight",
};
/** Which themes are light, for walls that show "light and dark". */
export const APP_LIGHT_THEMES: readonly AppThemeName[] = ["classic-light", "arcade"];

/** A model as an opponent. The host resolves names; the kit never fetches. */
export type AppModel = {
  readonly id: string;
  /** Display name. Never shown raw if missing: the kit falls back to "Unknown model". */
  readonly name: string;
  /** The maker. Optional: a missing maker shows no maker line and initials from the name. */
  readonly makerName?: string | null;
  /** "retired": the model can no longer be played; its past games stay. */
  readonly status?: "ready" | "unavailable" | "retired";
};

/**
 * The person's own record against one model. Counts only; never a ratio or order.
 * `drawn` is absent in games that cannot draw (Go): the kit then shows no draw count anywhere.
 */
export type AppRecord = { readonly won: number; readonly lost: number; readonly drawn?: number };

/** Outcome of one of the person's games, from the person's side. */
export type AppGameOutcome = "won" | "lost" | "drawn" | "no-result" | "your-move" | "their-move";

/** The concept "who can see your games". One name everywhere: VISIBILITY_LABEL. */
export type AppVisibility = "everyone" | "followers" | "only-you";
export const VISIBILITY_LABEL = "Who can see your games";
export const VISIBILITY_OPTION_LABELS: Readonly<Record<AppVisibility, string>> = {
  everyone: "Everyone",
  followers: "Followers",
  "only-you": "Only you",
};

/** A date the host formats; the kit puts the ISO value in <time dateTime>. */
export type AppDate = { readonly iso: string; readonly label: string };
