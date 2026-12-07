"use client";
/* Single-game apps: the shared kit and the four game registries. See docs/apps.md. */
export * from "./kit/index";
export { screens as chessScreens } from "./chess/index";
export { screens as rpsScreens } from "./rps/index";
export { screens as holdemScreens } from "./holdem/index";
export { screens as goScreens } from "./go/index";
import type { AppGame } from "./kit/types";
import type { ScreenRegistry } from "./kit/screens";
import { screens as chess } from "./chess/index";
import { screens as rps } from "./rps/index";
import { screens as holdem } from "./holdem/index";
import { screens as go } from "./go/index";

/** Every game's registry by game. */
export const APP_SCREENS: Readonly<Record<AppGame, ScreenRegistry>> = { chess, rps, holdem, go };
