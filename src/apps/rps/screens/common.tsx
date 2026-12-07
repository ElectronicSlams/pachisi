"use client";
/* Shared pieces of the Rock Paper Scissors screens: names, the tab bar, the one primary action. */
import { AppButton, AppShell, TabBar, type AppShellProps } from "../../kit/shell";
import type { AppModel } from "../../kit/types";
import { modelDisplayName } from "../../kit/identity";
import { APP_GAME_NAMES, appName, playLabel, type ConnectionState } from "../../kit/copy";

export const RPS_GAME_NAME = APP_GAME_NAMES.rps;
/** "eSlams Rock Paper Scissors": the home title and the share image head. */
export const RPS_APP_NAME = appName(RPS_GAME_NAME);
/** The one primary action label. */
export const RPS_PLAY_LABEL = playLabel(RPS_GAME_NAME);
/** The rules page title, wherever it is linked. */
export const RPS_RULES_TITLE = "How Rock Paper Scissors works here";
/** The step word in shared lines: "Your last round was not confirmed." */
export const RPS_UNIT = "round";

export const noop = () => {};

export type RpsTab = "play" | "games" | "settings";

export function RpsTabs({ current, onSelect }: { readonly current: RpsTab; readonly onSelect?: (tab: RpsTab) => void }) {
  return (
    <TabBar
      label="Main"
      current={current}
      items={[
        { id: "play", label: "Play", onSelect: () => onSelect?.("play") },
        { id: "games", label: "Games", onSelect: () => onSelect?.("games") },
        { id: "settings", label: "Settings", onSelect: () => onSelect?.("settings") },
      ]}
    />
  );
}

/** The primary action in the footer, within thumb reach. */
export function PlayFooter({ onPlay, disabled = false, busy = false, label = RPS_PLAY_LABEL }: { readonly onPlay?: () => void; readonly disabled?: boolean; readonly busy?: boolean; readonly label?: string }) {
  return <div className="app-footer-stack"><AppButton disabled={disabled} busy={busy} onPress={onPlay ?? noop}>{label}</AppButton></div>;
}

/** "online", or one of the kit's connection and session states. */
export type RpsConnection = "online" | ConnectionState;

export const nameOf = (model: AppModel) => modelDisplayName(model);

/** The kit shell with the game's scope class, so the game sheet can address its own screens. */
export function RpsShell({ className = "", ...props }: AppShellProps) {
  return <AppShell {...props} className={`app-rps ${className}`.trim()} />;
}
