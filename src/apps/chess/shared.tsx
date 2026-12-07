"use client";

import { TabBar } from "../kit/shell";
import type { AppModel } from "../kit/types";
import type { ChessSide } from "./copy";

/** Everything a person can do on a chess screen, reported to the host. Screens never act themselves. */
export type ChessActionType =
  | "play" | "continue" | "start-different" | "confirm-replace" | "keep-game" | "have-account" | "send-code" | "resend-code"
  | "different-email" | "recovery-code" | "provider" | "shuffle-name" | "save-setup" | "swap-sides" | "change-opponent"
  | "change-visibility" | "choose-opponent" | "open-model" | "search" | "view" | "retry" | "read-last-game" | "cancel" | "back"
  | "square" | "drag-start" | "drag-over" | "drop" | "promote" | "unpromote" | "step-back" | "step-forward" | "open-score"
  | "close-score" | "flip" | "menu" | "close-menu" | "rules" | "copy-pgn" | "copy-fen" | "leave" | "resign" | "confirm-resign"
  | "keep-playing" | "keep-waiting" | "claim-win" | "claim-draw" | "back-to-game" | "retry-move" | "sign-in" | "replay"
  | "new-opponent" | "share" | "allow-notifications" | "not-now" | "seek" | "first" | "previous" | "next" | "last"
  | "toggle-play" | "next-words" | "read-more" | "more" | "close-more" | "open-game" | "tab" | "setting" | "theme" | "switch" | "phone-settings"
  | "sign-out" | "open-notification";
export type ChessAction = { readonly type: ChessActionType; readonly value?: string | number | boolean };
export type ChessActionHandler = (action: ChessAction) => void;

export const noAction: ChessActionHandler = () => {};

/** The three tabs. Labels only. */
export function ChessTabs({ current, onAction = noAction }: { readonly current: "play" | "games" | "settings"; readonly onAction?: ChessActionHandler }) {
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

/** A position for a board: placement, the move that led to it, and a king in check. */
export type ChessBoardState = {
  readonly placement: string;
  readonly last?: { readonly from: string; readonly to: string } | null;
  readonly check?: string | null;
};

/** One of the person's games as the screens need it. */
export type ChessGameRef = {
  readonly opponent: AppModel;
  /** The person's side. */
  readonly side: ChessSide;
};
