"use client";

import { TabBar } from "../kit/shell";
import type { GoMove } from "./rules";

/** Everything a person can do on a Go screen, reported to the host. Screens never act themselves. */
export type GoActionType =
  | "play" | "continue" | "start-different" | "confirm-replace" | "keep-game" | "have-account" | "send-code" | "resend-code"
  | "different-email" | "recovery-code" | "provider" | "shuffle-name" | "save-setup" | "swap-sides" | "change-opponent"
  | "change-visibility" | "choose-opponent" | "open-model" | "search" | "view" | "retry" | "read-last-game" | "cancel" | "back"
  | "point" | "place" | "clear-point" | "pass" | "confirm-pass" | "step-back" | "step-forward" | "open-record" | "close-record"
  | "coordinates" | "menu" | "close-menu" | "rules" | "copy-sgf" | "leave" | "resign" | "confirm-resign" | "keep-playing"
  | "keep-waiting" | "claim-win" | "back-to-game" | "retry-move" | "sign-in" | "replay" | "new-opponent" | "share"
  | "allow-notifications" | "not-now" | "seek" | "first" | "previous" | "next" | "last" | "toggle-play" | "next-words" | "more"
  | "close-more" | "read-rest" | "area" | "open-game" | "tab" | "setting" | "theme" | "switch" | "phone-settings" | "sign-out" | "open-notification";
export type GoAction = { readonly type: GoActionType; readonly value?: string | number | boolean };
export type GoActionHandler = (action: GoAction) => void;

export const noAction: GoActionHandler = () => {};

/** The three tabs. Labels only. */
export function GoTabs({ current, onAction = noAction }: { readonly current: "play" | "games" | "settings"; readonly onAction?: GoActionHandler }) {
  return (
    <TabBar
      label="Main"
      current={current}
      items={[
        { id: "play", label: "Play", onSelect: () => onAction({ type: "tab", value: "play" }) },
        { id: "games", label: "Games", onSelect: () => onAction({ type: "tab", value: "games" }) },
        { id: "settings", label: "Settings", onSelect: () => onAction({ type: "tab", value: "settings" }) },
      ]}
    />
  );
}

/** A position for a board: the 81 points, the move that led to it and the points it cleared. */
export type GoBoardState = {
  readonly board: string;
  readonly last?: GoMove | null;
  readonly removed?: readonly number[];
};

/** The last stone's point, or null after a pass or at the start. */
export const lastPoint = (state: GoBoardState): number | null => (typeof state.last === "number" ? state.last : null);
