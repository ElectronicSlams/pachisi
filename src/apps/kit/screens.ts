import type { ReactElement } from "react";
import type { AppThemeName } from "./types";

/** Where a screen sits in the app. Walls group screens in this order. */
export type ScreenGroup =
  | "entry" | "sign-in" | "home" | "opponents" | "model" | "waking" | "play"
  | "result" | "replay" | "games" | "settings" | "rules" | "share";

export const SCREEN_GROUP_ORDER: readonly ScreenGroup[] = [
  "entry", "sign-in", "home", "opponents", "model", "waking", "play",
  "result", "replay", "games", "settings", "rules", "share",
];

/**
 * One screen of a game app. `render` is pure: props in, element out. No fetching, no router,
 * no auth. It should return a whole screen (usually an <AppShell>), sized by its container.
 */
export type ScreenDefinition<P = unknown> = {
  /** Stable kebab-case id, unique within the game: "play-turn", "replay-words". */
  readonly id: string;
  /** Caption on the catalogue wall. Not shown in the app. */
  readonly name: string;
  readonly group: ScreenGroup;
  render(props: P): ReactElement;
};

/** The registry each game exports as `screens`. Empty is valid. */
export type ScreenRegistry = readonly ScreenDefinition<unknown>[];

/** One state of a screen for the wall and the copy test. */
export type ScreenState<P = unknown> = {
  /** Stable kebab-case id within the screen: "check", "long-name", "offline". */
  readonly id: string;
  /** Caption on the wall. Not shown in the app. */
  readonly label: string;
  readonly props: P;
  /** Pin the state to one theme (for example a theme-specific contrast case). Default: every wall theme. */
  readonly theme?: AppThemeName;
};

/** Fixtures for one screen, tied to it by id. */
export type ScreenFixtures<P = unknown> = {
  readonly screenId: string;
  readonly states: readonly ScreenState<P>[];
};

/** The fixture file each game exports from catalogue/apps-fixtures/<game>.ts(x). */
export type FixtureSet = readonly ScreenFixtures<unknown>[];

/** Declares a screen with its props type inferred from `render`. */
export function defineScreen<P>(screen: ScreenDefinition<P>): ScreenDefinition<P> {
  return screen;
}

/** Declares fixtures for a screen; states are type-checked against the screen's props. */
export function screenFixtures<P>(screen: ScreenDefinition<P>, states: readonly ScreenState<P>[]): ScreenFixtures<P> {
  return { screenId: screen.id, states };
}

/** Renders one state through its screen. Used by walls and the copy test. */
export function renderScreenState(screen: ScreenDefinition<unknown>, state: ScreenState<unknown>): ReactElement {
  return screen.render(state.props);
}
