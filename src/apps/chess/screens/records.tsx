"use client";

import { ConnectionRibbon, NotificationsScreen, ShareScreen } from "../../kit/compositions";
import { ViewSwitch } from "../../kit/controls";
import { APP_GAME_NAMES, NOTIFICATIONS_COPY, playLabel, shareSentence } from "../../kit/copy";
import { OpponentRow, recordText } from "../../kit/identity";
import { EmptyLine, RuledList, SectionHeader } from "../../kit/rows";
import { defineScreen } from "../../kit/screens";
import {
  AccountDetails, DeleteRequestLink, NOTIFICATION_STATE_LABELS, RulesList, SettingsRow, SignOutRow, SoundSwitch, SwitchRow, ThemePicker,
  type AccountDetail, type NotificationsState,
} from "../../kit/settings";
import { GameSummaryRow } from "../../kit/summary";
import { AppButton, AppShell, TopBar } from "../../kit/shell";
import {
  APP_THEME_LABELS, VISIBILITY_LABEL, VISIBILITY_OPTION_LABELS, type AppDate, type AppGameOutcome, type AppModel, type AppRecord,
  type AppThemeChoice, type AppThemeName, type AppVisibility,
} from "../../kit/types";
import { ChessBoard } from "../board";
import { CHESS_RULES, SIDE_LABELS, type ChessSide } from "../copy";
import { ChessTabs, noAction, type ChessActionHandler, type ChessBoardState } from "../shared";

/* Past games, settings, notifications, the rules page and the share image. */

const GAME = APP_GAME_NAMES.chess;

export type ChessGameRow = {
  readonly opponent: AppModel;
  readonly outcome: AppGameOutcome;
  readonly outcomeLabel?: string;
  readonly detail: string;
  readonly side: ChessSide;
  readonly date: AppDate;
  /** Not stored on the phone and the phone is offline. */
  readonly offline?: boolean;
};

export type ChessGamesProps = {
  readonly view: "newest" | "models";
  readonly rows: readonly ChessGameRow[];
  readonly models?: readonly { readonly model: AppModel; readonly record: AppRecord }[];
  /** Counts over every game. */
  readonly totals?: AppRecord | null;
  /** No connection: the ribbon; rows not on the phone cannot open. */
  readonly offline?: boolean;
  readonly onAction?: ChessActionHandler;
};

export function ChessGames({ view, rows, models = [], totals = null, offline = false, onAction = noAction }: ChessGamesProps) {
  return (
    <AppShell
      ribbon={offline ? <ConnectionRibbon state="offline" onRetry={() => onAction({ type: "retry" })} /> : undefined}
      top={<TopBar title="Games" subtitle={totals && rows.length ? recordText(totals) : undefined} />}
      tabs={<ChessTabs current="games" onAction={onAction} />}
      className="app-chess"
    >
      {rows.length ? (
        <>
          <div className="app-stack app-chess-stack--tight">
            <ViewSwitch label="Show" value={view} options={[{ value: "newest", label: "Newest first" }, { value: "models", label: "By model" }]} onChange={(value) => onAction({ type: "view", value })} />
          </div>
          {view === "newest" ? (
            <RuledList label="Your games">
              {rows.map((row, index) => (
                <GameSummaryRow key={index} opponent={row.opponent} outcome={row.outcome} outcomeLabel={row.outcomeLabel} detail={row.detail} side={SIDE_LABELS[row.side]} date={row.date} offline={row.offline} onPress={() => onAction({ type: "open-game", value: index })} />
              ))}
            </RuledList>
          ) : (
            <RuledList label="Your games by model">
              {models.map(({ model, record }) => <OpponentRow key={model.id} model={model} record={record} onPress={() => onAction({ type: "open-model", value: model.id })} />)}
            </RuledList>
          )}
        </>
      ) : <EmptyLine action={<AppButton size="sm" onPress={() => onAction({ type: "play" })}>{playLabel(GAME)}</AppButton>}>No games yet.</EmptyLine>}
    </AppShell>
  );
}

export type ChessSettingsProps = {
  readonly view: "list" | "appearance" | "account";
  readonly handle: string;
  readonly theme: AppThemeChoice;
  readonly sound: boolean;
  readonly haptics: boolean;
  readonly coordinates: boolean;
  readonly notifications: NotificationsState;
  readonly visibility: AppVisibility;
  readonly email: string;
  readonly signInMethods?: readonly AccountDetail[];
  readonly twoFactor?: { readonly on: boolean; readonly recoveryCodes: number };
  readonly onAction?: ChessActionHandler;
};

export function ChessSettings({ view, handle, theme, sound, haptics, coordinates, notifications, visibility, email, signInMethods = [], twoFactor, onAction = noAction }: ChessSettingsProps) {
  const top = view === "list"
    ? <TopBar title="Settings" subtitle={handle} />
    : <TopBar title={view === "appearance" ? "Appearance" : "Account"} back={{ label: "Back to settings", onBack: () => onAction({ type: "back" }) }} />;
  return (
    <AppShell top={top} tabs={<ChessTabs current="settings" onAction={onAction} />} className="app-chess">
      {view === "list" ? (
        <RuledList label="Settings">
          <SettingsRow label="Appearance" value={APP_THEME_LABELS[theme]} onPress={() => onAction({ type: "setting", value: "appearance" })} />
          <SoundSwitch checked={sound} onChange={(on) => onAction({ type: "switch", value: `sound:${on}` })} />
          <SwitchRow label="Haptics" checked={haptics} onChange={(on) => onAction({ type: "switch", value: `haptics:${on}` })} />
          <SwitchRow label="Board coordinates" checked={coordinates} onChange={(on) => onAction({ type: "switch", value: `coordinates:${on}` })} />
          <SettingsRow label={NOTIFICATIONS_COPY.title} value={NOTIFICATION_STATE_LABELS[notifications]} onPress={() => onAction({ type: "setting", value: "notifications" })} />
          <SettingsRow label={VISIBILITY_LABEL} value={VISIBILITY_OPTION_LABELS[visibility]} onPress={() => onAction({ type: "change-visibility" })} />
          <SettingsRow label="How chess works here" onPress={() => onAction({ type: "rules" })} />
          <SettingsRow label="Account" value={email} onPress={() => onAction({ type: "setting", value: "account" })} />
          <SettingsRow label="About, terms and privacy" onPress={() => onAction({ type: "setting", value: "about" })} />
          <DeleteRequestLink href="#delete-request" />
          <SignOutRow onSignOut={() => onAction({ type: "sign-out" })} />
        </RuledList>
      ) : null}
      {view === "appearance" ? <ThemePicker value={theme} onChange={(choice) => onAction({ type: "theme", value: choice })} /> : null}
      {view === "account" ? (
        <>
          <AccountDetails details={[
            { label: "Handle", value: handle, action: <AppButton variant="link" onPress={() => onAction({ type: "setting", value: "handle" })}>Change</AppButton> },
            { label: "Email", value: email, action: <AppButton variant="link" onPress={() => onAction({ type: "setting", value: "email" })}>Change</AppButton> },
          ]} />
          {signInMethods.length ? <AccountDetails title="Ways you sign in" details={signInMethods} /> : null}
          {twoFactor ? (
            <>
              <SectionHeader>Two-factor</SectionHeader>
              <RuledList>
                <SwitchRow label="Authenticator app" checked={twoFactor.on} onChange={(on) => onAction({ type: "switch", value: `two-factor:${on}` })} />
                {twoFactor.on ? <SettingsRow label="Recovery codes" value={`${twoFactor.recoveryCodes} unused`} onPress={() => onAction({ type: "setting", value: "recovery" })} /> : null}
              </RuledList>
            </>
          ) : null}
        </>
      ) : null}
    </AppShell>
  );
}

export type ChessNotificationsProps = {
  readonly state: NotificationsState;
  readonly preferences?: { readonly yourMove: boolean; readonly replayReady: boolean; readonly closing: boolean };
  /** The inbox: the server's lines, newest first. */
  readonly items?: readonly { readonly line: string; readonly date: AppDate }[];
  readonly onAction?: ChessActionHandler;
};

export function ChessNotifications({ state, preferences = { yourMove: true, replayReady: true, closing: false }, items = [], onAction = noAction }: ChessNotificationsProps) {
  return (
    <NotificationsScreen
      className="app-chess"
      state={state}
      preferences={preferences}
      items={items}
      tabs={<ChessTabs current="settings" onAction={onAction} />}
      onToggle={(preference, on) => onAction({ type: "switch", value: `${preference}:${on}` })}
      onOpenItem={(index) => onAction({ type: "open-notification", value: index })}
      onOpenPhoneSettings={() => onAction({ type: "phone-settings" })}
      onBack={() => onAction({ type: "back" })}
    />
  );
}

export function ChessRules({ onAction = noAction }: { readonly onAction?: ChessActionHandler }) {
  return (
    <AppShell top={<TopBar title="How chess works here" back={{ label: "Back", onBack: () => onAction({ type: "back" }) }} />} className="app-chess">
      <RulesList rules={CHESS_RULES} />
    </AppShell>
  );
}

export type ChessShareProps = {
  readonly outcome: "won" | "lost" | "drawn";
  /** The person's handle: the image leaves the app, so it names them instead of saying "You". */
  readonly handle: string;
  /** The opponent's display name, for the sentence. */
  readonly opponent: string;
  /** "Checkmate, move 22." */
  readonly detail: string;
  readonly date: AppDate;
  readonly side: ChessSide;
  readonly board?: ChessBoardState | null;
  /** Squares the quoted words name, marked on the board. */
  readonly named?: readonly string[];
  readonly quote?: { readonly words: string; readonly speaker: string } | null;
  /** The game is public: the image points to its replay. */
  readonly isPublic: boolean;
  /** Spoken name of the board in the image. */
  readonly boardLabel?: string;
  readonly imageTheme?: AppThemeName;
  readonly onAction?: ChessActionHandler;
};

export function ChessShare({ outcome, handle, opponent, detail, date, side, board, named = [], quote = null, isPublic, boardLabel = "Final position", imageTheme = "classic-light", onAction = noAction }: ChessShareProps) {
  return (
    <ShareScreen
      className="app-chess"
      gameName={GAME}
      outcome={outcome}
      sentence={shareSentence(outcome, handle, opponent)}
      detail={detail}
      date={date}
      handle={handle}
      isPublic={isPublic}
      theme={imageTheme}
      quote={quote}
      surfaceShape="square"
      surface={board ? <ChessBoard placement={board.placement} last={board.last} check={board.check} named={named} orientation={side} coordinates={false} labelSquares={false} label={boardLabel} /> : undefined}
      onShare={() => onAction({ type: "share" })}
      onBack={() => onAction({ type: "back" })}
    />
  );
}

export const gamesScreen = defineScreen<ChessGamesProps>({ id: "games", name: "Past games", group: "games", render: (props) => <ChessGames {...props} /> });
export const settingsScreen = defineScreen<ChessSettingsProps>({ id: "settings", name: "Settings", group: "settings", render: (props) => <ChessSettings {...props} /> });
export const notificationsScreen = defineScreen<ChessNotificationsProps>({ id: "notifications", name: "Notifications", group: "settings", render: (props) => <ChessNotifications {...props} /> });
export const rulesScreen = defineScreen<Record<string, never>>({ id: "rules", name: "How chess works here", group: "rules", render: () => <ChessRules /> });
export const shareScreen = defineScreen<ChessShareProps>({ id: "share", name: "Share image", group: "share", render: (props) => <ChessShare {...props} /> });
