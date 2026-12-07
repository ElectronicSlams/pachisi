"use client";

import { ConnectionRibbon, NotificationsScreen, ShareCard, type NotificationPreference } from "../../kit/compositions";
import { APP_GAME_NAMES, SHARE_LABEL, SHARE_TITLE, SIGN_IN_COPY, playLabel } from "../../kit/copy";
import { FitSurface } from "../../kit/play";
import { ViewSwitch } from "../../kit/controls";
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
import { GoBoard } from "../board";
import { GO_RULES, SIDE_LABELS } from "../copy";
import type { GoColour } from "../rules";
import { areaOf } from "../parts";
import { GoTabs, noAction, type GoActionHandler, type GoBoardState, lastPoint } from "../shared";

/* Past games, settings, notifications, the rules page and the share image. */

export type GoGameRow = {
  readonly opponent: AppModel;
  readonly outcome: AppGameOutcome;
  readonly outcomeLabel?: string;
  readonly detail: string;
  readonly side: GoColour;
  readonly date: AppDate;
  /** Not stored on the phone and the phone is offline. */
  readonly offline?: boolean;
};

export type GoGamesProps = {
  readonly view: "newest" | "models";
  readonly rows: readonly GoGameRow[];
  readonly models?: readonly { readonly model: AppModel; readonly record: AppRecord }[];
  /** Counts over every game. */
  readonly totals?: AppRecord | null;
  readonly offline?: boolean;
  readonly onAction?: GoActionHandler;
};

export function GoGames({ view, rows, models = [], totals = null, offline = false, onAction = noAction }: GoGamesProps) {
  return (
    <AppShell
      ribbon={offline ? <ConnectionRibbon state="offline" onRetry={() => onAction({ type: "retry" })} /> : undefined}
      top={<TopBar title="Games" subtitle={totals && rows.length ? recordText(totals, undefined, { draws: false }) : undefined} />}
      tabs={<GoTabs current="games" onAction={onAction} />}
      className="app-go"
    >
      {rows.length ? (
        <>
          <div className="app-stack app-go-stack--tight">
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
              {models.map(({ model, record }) => <OpponentRow key={model.id} model={model} record={record} draws={false} onPress={() => onAction({ type: "open-model", value: model.id })} />)}
            </RuledList>
          )}
        </>
      ) : <EmptyLine action={<AppButton size="sm" onPress={() => onAction({ type: "play" })}>{playLabel(APP_GAME_NAMES.go)}</AppButton>}>No games yet.</EmptyLine>}
    </AppShell>
  );
}

export type GoSettingsProps = {
  readonly view: "list" | "appearance" | "account";
  readonly handle: string;
  readonly theme: AppThemeChoice;
  readonly sound: boolean;
  readonly haptics: boolean;
  readonly coordinates: boolean;
  /** A chosen point waits for "Place at" (default); off, one tap places the stone. */
  readonly confirmStones: boolean;
  readonly notifications: NotificationsState;
  readonly visibility: AppVisibility;
  readonly email: string;
  readonly signInMethods?: readonly AccountDetail[];
  readonly twoFactor?: { readonly on: boolean; readonly recoveryCodes: number };
  readonly onAction?: GoActionHandler;
};

export function GoSettings({ view, handle, theme, sound, haptics, coordinates, confirmStones, notifications, visibility, email, signInMethods = [], twoFactor, onAction = noAction }: GoSettingsProps) {
  const top = view === "list"
    ? <TopBar title="Settings" subtitle={handle} />
    : <TopBar title={view === "appearance" ? "Appearance" : "Account"} back={{ label: "Back to settings", onBack: () => onAction({ type: "back" }) }} />;
  return (
    <AppShell top={top} tabs={<GoTabs current="settings" onAction={onAction} />} className="app-go">
      {view === "list" ? (
        <RuledList label="Settings">
          <SettingsRow label="Appearance" value={APP_THEME_LABELS[theme]} onPress={() => onAction({ type: "setting", value: "appearance" })} />
          <SoundSwitch checked={sound} onChange={(on) => onAction({ type: "switch", value: `sound:${on}` })} />
          <SwitchRow label="Haptics" checked={haptics} onChange={(on) => onAction({ type: "switch", value: `haptics:${on}` })} />
          <SwitchRow label="Board coordinates" checked={coordinates} onChange={(on) => onAction({ type: "switch", value: `coordinates:${on}` })} />
          <SwitchRow label="Confirm each stone" checked={confirmStones} onChange={(on) => onAction({ type: "switch", value: `confirm-stones:${on}` })} />
          <SettingsRow label="Notifications" value={NOTIFICATION_STATE_LABELS[notifications]} onPress={() => onAction({ type: "setting", value: "notifications" })} />
          <SettingsRow label={VISIBILITY_LABEL} value={VISIBILITY_OPTION_LABELS[visibility]} onPress={() => onAction({ type: "change-visibility" })} />
          <SettingsRow label="How Go works here" onPress={() => onAction({ type: "rules" })} />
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

export type GoNotificationsProps = {
  readonly state: NotificationsState;
  readonly preferences?: Readonly<Record<NotificationPreference, boolean>>;
  /** The inbox: the server's lines, newest first. */
  readonly items?: readonly { readonly line: string; readonly date: AppDate }[];
  readonly onAction?: GoActionHandler;
};

export function GoNotifications({ state, preferences, items = [], onAction = noAction }: GoNotificationsProps) {
  return (
    <NotificationsScreen
      className="app-go"
      state={state}
      preferences={preferences}
      items={items}
      tabs={<GoTabs current="settings" onAction={onAction} />}
      onToggle={(preference, on) => onAction({ type: "switch", value: `${preference}:${on}` })}
      onOpenItem={(index) => onAction({ type: "open-notification", value: index })}
      onOpenPhoneSettings={() => onAction({ type: "phone-settings" })}
      onBack={() => onAction({ type: "back" })}
    />
  );
}

export function GoRules({ onAction = noAction }: { readonly onAction?: GoActionHandler }) {
  return (
    <AppShell top={<TopBar title="How Go works here" back={{ label: "Back", onBack: () => onAction({ type: "back" }) }} />} className="app-go">
      <RulesList rules={GO_RULES} />
    </AppShell>
  );
}

export type GoShareProps = {
  /** Go has no draws. */
  readonly outcome: "won" | "lost";
  /** shareSentence(outcome, handle, opponent): "quiet-tesuji-81 beat GPT-5.4." Never "You". */
  readonly sentence: string;
  /** How it ended: "Won by 5.5, two passes, move 57." */
  readonly detail: string;
  readonly date: AppDate;
  /** The person's handle, on its own line. */
  readonly handle?: string;
  readonly board?: GoBoardState | null;
  /** The board shows who each point counts for. */
  readonly area?: boolean;
  /** Points the quoted words name, marked on the board. */
  readonly named?: readonly number[];
  readonly quote?: { readonly words: string; readonly speaker: string } | null;
  /** The game is public: the image carries the replay line. */
  readonly isPublic: boolean;
  /** Spoken name of the board in the image. */
  readonly boardLabel?: string;
  readonly imageTheme?: AppThemeName;
  readonly onAction?: GoActionHandler;
};

/**
 * The share screen: the kit's share image, shown whole as a preview that fits the screen at any text size (the image is a
 * picture, so its text scales with it), and one Share control.
 */
export function GoShare({ outcome, sentence, detail, date, handle, board, area = false, named = [], quote = null, isPublic, boardLabel = "Final position", imageTheme = "classic-light", onAction = noAction }: GoShareProps) {
  return (
    <AppShell
      fit
      className="app-go app-go-share"
      top={<TopBar title={SHARE_TITLE} back={{ label: SIGN_IN_COPY.back, onBack: () => onAction({ type: "back" }) }} />}
      footer={<div className="app-footer-stack"><AppButton onPress={() => onAction({ type: "share" })}>{SHARE_LABEL}</AppButton></div>}
    >
      <FitSurface ratio={0.8} min="12rem">
        <ShareCard
          gameName={APP_GAME_NAMES.go}
          outcome={outcome}
          sentence={sentence}
          detail={detail}
          date={date}
          handle={handle}
          isPublic={isPublic}
          theme={imageTheme}
          quote={quote}
          surfaceShape="square"
          surface={board ? <GoBoard board={board.board} last={lastPoint(board)} named={named} area={area ? areaOf(board.board) : null} coordinates={false} labelPoints={false} label={boardLabel} /> : undefined}
        />
      </FitSurface>
    </AppShell>
  );
}

export const gamesScreen = defineScreen<GoGamesProps>({ id: "games", name: "Past games", group: "games", render: (props) => <GoGames {...props} /> });
export const settingsScreen = defineScreen<GoSettingsProps>({ id: "settings", name: "Settings", group: "settings", render: (props) => <GoSettings {...props} /> });
export const notificationsScreen = defineScreen<GoNotificationsProps>({ id: "notifications", name: "Notifications", group: "settings", render: (props) => <GoNotifications {...props} /> });
export const rulesScreen = defineScreen<Record<string, never>>({ id: "rules", name: "How Go works here", group: "rules", render: () => <GoRules /> });
export const shareScreen = defineScreen<GoShareProps>({ id: "share", name: "Share image", group: "share", render: (props) => <GoShare {...props} /> });
