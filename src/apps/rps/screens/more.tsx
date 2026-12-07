"use client";
/* Past games, settings, notifications, the rules page and the share image. */
import { defineScreen } from "../../kit/screens";
import { AppButton, TopBar } from "../../kit/shell";
import { EmptyLine, RuledList } from "../../kit/rows";
import { NotificationsScreen, ShareScreen, type NotificationsScreenProps } from "../../kit/compositions";
import { NOTIFICATIONS_COPY, RULE_TERMS, SHARED_RULE_LINES, shareSentence } from "../../kit/copy";
import { AccountDetails, DeleteRequestLink, NOTIFICATION_STATE_LABELS, RulesList, SettingsRow, SignOutRow, SoundSwitch, SwitchRow, ThemePicker, type NotificationsState, type Rule } from "../../kit/settings";
import { APP_THEME_LABELS, VISIBILITY_LABEL, VISIBILITY_OPTION_LABELS, type AppDate, type AppModel, type AppThemeChoice, type AppVisibility } from "../../kit/types";
import { RpsPair, RpsTape, lengthText } from "../components";
import { RpsGameRows, RpsRibbon, type RpsGameRow } from "./choose";
import { scoreText, seriesOutcome, tally, verdictLine, type RpsRound } from "../rules";
import { RPS_GAME_NAME, RPS_RULES_TITLE, RpsTabs, nameOf, noop, type RpsConnection, RpsShell } from "./common";

/* ---------- Games ---------- */

export type RpsGamesProps = { readonly rows: readonly RpsGameRow[]; readonly connection?: RpsConnection };

export function RpsGames({ rows, connection = "online" }: RpsGamesProps) {
  return (
    <RpsShell ribbon={<RpsRibbon connection={connection} />} top={<TopBar title="Games" />} tabs={<RpsTabs current="games" />}>
      {rows.length ? <RuledList label="Your games"><RpsGameRows rows={rows} /></RuledList> : <EmptyLine>No games yet.</EmptyLine>}
    </RpsShell>
  );
}

export const gamesScreen = defineScreen<RpsGamesProps>({ id: "games", name: "Past games", group: "games", render: (props) => <RpsGames {...props} /> });

/* ---------- Settings ---------- */

export type RpsSettingsProps = {
  readonly view: "list" | "appearance" | "account";
  readonly handle: string;
  readonly email: string;
  readonly theme: AppThemeChoice;
  readonly sound: boolean;
  readonly haptics: boolean;
  readonly notifications: NotificationsState;
  readonly visibility: AppVisibility;
};

export function RpsSettings({ view, handle, email, theme, sound, haptics, notifications, visibility }: RpsSettingsProps) {
  const top = view === "list"
    ? <TopBar title="Settings" subtitle={handle} />
    : <TopBar title={view === "appearance" ? "Appearance" : "Account"} back={{ label: "Back to settings", onBack: noop }} />;
  return (
    <RpsShell top={top} tabs={<RpsTabs current="settings" />}>
      {view === "list" ? (
        <RuledList>
          <SettingsRow label="Appearance" value={APP_THEME_LABELS[theme]} onPress={noop} />
          <SoundSwitch checked={sound} onChange={noop} />
          <SwitchRow label="Haptics" checked={haptics} onChange={noop} />
          <SettingsRow label={NOTIFICATIONS_COPY.title} value={NOTIFICATION_STATE_LABELS[notifications]} onPress={noop} />
          <SettingsRow label={VISIBILITY_LABEL} value={VISIBILITY_OPTION_LABELS[visibility]} onPress={noop} />
          <SettingsRow label={RPS_RULES_TITLE} onPress={noop} />
          <SettingsRow label="Account" value={email} onPress={noop} />
          <SettingsRow label="About, terms and privacy" onPress={noop} />
          <DeleteRequestLink href="#delete-request" />
          <SignOutRow onSignOut={noop} />
        </RuledList>
      ) : null}
      {view === "appearance" ? <ThemePicker value={theme} onChange={noop} /> : null}
      {view === "account" ? (
        <>
          <AccountDetails details={[{ label: "Handle", value: handle, action: <AppButton variant="link" onPress={noop}>Change</AppButton> }, { label: "Email", value: email, action: <AppButton variant="link" onPress={noop}>Change</AppButton> }]} />
          <AccountDetails title="Ways you sign in" details={[{ label: "Email code", value: "On" }, { label: "Google", value: "Linked", action: <AppButton variant="link" onPress={noop}>Unlink</AppButton> }, { label: "GitHub", value: "Not linked", action: <AppButton variant="link" onPress={noop}>Link</AppButton> }]} />
        </>
      ) : null}
    </RpsShell>
  );
}

export const settingsScreen = defineScreen<RpsSettingsProps>({ id: "settings", name: "Settings", group: "settings", render: (props) => <RpsSettings {...props} /> });

/* ---------- Notifications ---------- */

export type RpsNotificationsProps = Omit<NotificationsScreenProps, "className" | "tabs">;

export const notificationsScreen = defineScreen<RpsNotificationsProps>({
  id: "notifications",
  name: "Notifications",
  group: "settings",
  render: (props) => <NotificationsScreen className="app-rps" tabs={<RpsTabs current="settings" />} {...props} />,
});

/* ---------- Rules ---------- */

/** Rules only, one sentence each. Shared terms and lines come from the kit. */
export const RPS_RULES: readonly Rule[] = [
  { term: RULE_TERMS.game, line: "Rock beats scissors, scissors beats paper and paper beats rock, and the same pick is a draw." },
  { term: "Picks.", line: "Both picks are shown together, and a sealed pick cannot change." },
  { term: RULE_TERMS.length, line: "1 round, or 3 to 60 rounds in steps of 3, every round played." },
  { term: RULE_TERMS.score, line: "A win is 1 point and a draw ½ each, and the higher total wins." },
  { term: RULE_TERMS.resigning, line: SHARED_RULE_LINES.resigning },
  { term: RULE_TERMS.longWaits, line: "After two minutes without a pick from the model you may claim the win." },
  { term: RULE_TERMS.oneGame, line: SHARED_RULE_LINES.oneGame },
  { term: RULE_TERMS.reasoning, line: SHARED_RULE_LINES.reasoning },
];

export function RpsRules() {
  return (
    <RpsShell top={<TopBar title={RPS_RULES_TITLE} back={{ label: "Back to settings", onBack: noop }} />}>
      <RulesList rules={RPS_RULES} />
    </RpsShell>
  );
}

export const rulesScreen = defineScreen<Record<string, never>>({ id: "rules", name: "Rules page", group: "rules", render: () => <RpsRules /> });

/* ---------- Share image ---------- */

export type RpsShareProps = {
  readonly model: AppModel;
  readonly date: AppDate;
  readonly length: number;
  readonly rounds: readonly RpsRound[];
  /** The person's handle: the image leaves the app, so it never says "You". */
  readonly handle: string;
  /** The game is public: the image carries the replay line. */
  readonly isPublic: boolean;
  /** A model's own words from the replay, verbatim. */
  readonly quote?: { readonly words: string; readonly speaker: string } | null;
  readonly imageTheme?: AppThemeChoice;
};

/** "9 rounds, 5–4." or "1 round, 1–0, Paper covers rock." The score is the handle's first, as in the sentence. */
export function shareDetail(length: number, rounds: readonly RpsRound[]): string {
  const score = scoreText(tally(rounds));
  return length === 1 && rounds[0] ? `${lengthText(1)}, ${score}. ${verdictLine(rounds[0])}` : `${lengthText(length)}, ${score}.`;
}

export function RpsShare({ model, date, length, rounds, handle, isPublic, quote = null, imageTheme = "classic-light" }: RpsShareProps) {
  const name = nameOf(model);
  const outcome = seriesOutcome(tally(rounds));
  const surface = length === 1 && rounds[0]
    ? <RpsPair fill first={{ name: handle, pick: rounds[0].you }} second={{ name, pick: rounds[0].model }} />
    : <RpsTape rounds={rounds} personName={handle} modelName={name} />;
  return (
    <ShareScreen
      className="app-rps"
      gameName={RPS_GAME_NAME}
      outcome={outcome}
      sentence={shareSentence(outcome, handle, name)}
      detail={shareDetail(length, rounds)}
      date={date}
      surface={surface}
      surfaceShape="fill"
      quote={quote}
      handle={handle}
      isPublic={isPublic}
      theme={imageTheme}
    />
  );
}

export const shareScreen = defineScreen<RpsShareProps>({ id: "share", name: "Share image", group: "share", render: (props) => <RpsShare {...props} /> });

