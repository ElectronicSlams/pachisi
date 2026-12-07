"use client";
/* Hold'em past games, settings, the rules pages and the share image. */
import {
  AccountDetails, AppButton, AppShell, CONNECTION_LINES, DeleteRequestLink, EmptyLine, NotificationsRow, NotificationsScreen, OfflineRibbon,
  RULE_TERMS, RuledList, RuledRow, RulesList, SHARED_RULE_LINES, SettingsRow, ShareScreen, SignOutRow, SoundSwitch, SwitchRow, ThemePicker,
  TopBar, defineScreen,
  type AppDate, type AppGameOutcome, type AppModel, type AppThemeChoice, type NotificationsScreenProps, type NotificationsState,
} from "../../kit/index";
import type { CardCode } from "../../../ui/boards/cards";
import { BoardCards, HoleCards } from "../cards";
import { GAME_NAME, HoldemGameRow, HoldemTabs, noop } from "../parts";

/* Past games */
export type GamesProps = {
  readonly rows: readonly { readonly opponents: readonly AppModel[]; readonly outcome: AppGameOutcome; readonly detail: string; readonly date: AppDate; readonly offline?: boolean }[];
  readonly offline?: boolean;
};
export const gamesScreen = defineScreen<GamesProps>({
  id: "games", name: "Past games", group: "games",
  render: ({ rows, offline = false }) => (
    <AppShell className="app-holdem" ribbon={offline ? <OfflineRibbon>{CONNECTION_LINES.offline}</OfflineRibbon> : undefined} top={<TopBar title="Games" />} tabs={<HoldemTabs current="games" />}>
      {rows.length ? (
        <RuledList label="Your games">
          {rows.map((row, index) => <HoldemGameRow key={index} opponents={row.opponents} outcome={row.outcome} detail={row.detail} date={row.date} offline={row.offline} />)}
        </RuledList>
      ) : <EmptyLine>No games yet.</EmptyLine>}
    </AppShell>
  ),
});

/* Settings */
export type SettingsProps = { readonly view: "list" | "appearance" | "account"; readonly notifications: NotificationsState; readonly handle: string; readonly theme?: AppThemeChoice };
export const settingsScreen = defineScreen<SettingsProps>({
  id: "settings", name: "Settings", group: "settings",
  render: ({ view, notifications, handle, theme = "system" }) => (
    <AppShell className="app-holdem" top={view === "list" ? <TopBar title="Settings" subtitle={handle} /> : <TopBar title={view === "appearance" ? "Appearance" : "Account"} back={{ label: "Back to settings", onBack: noop }} />} tabs={<HoldemTabs current="settings" />}>
      {view === "list" ? (
        <RuledList>
          <SettingsRow label="Appearance" value="Match my phone" onPress={noop} />
          <SoundSwitch checked={false} onChange={noop} />
          <SwitchRow label="Haptics" checked onChange={noop} />
          <NotificationsRow state={notifications} onOpenPhoneSettings={noop} />
          <SettingsRow label="Who can see your games" value="Everyone" onPress={noop} />
          <SettingsRow label="How Hold'em works here" onPress={noop} />
          <SettingsRow label={HAND_NAMES_TITLE} onPress={noop} />
          <SettingsRow label="Account" value="you@example.com" onPress={noop} />
          <SettingsRow label="About, terms and privacy" onPress={noop} />
          <DeleteRequestLink href="#delete-request" />
          <SignOutRow onSignOut={noop} />
        </RuledList>
      ) : null}
      {view === "appearance" ? <ThemePicker value={theme} onChange={noop} /> : null}
      {view === "account" ? (
        <>
          <AccountDetails details={[{ label: "Name", value: handle, action: <AppButton variant="link" onPress={noop}>Change</AppButton> }, { label: "Email", value: "a.very.long.address.for.testing@example-domain-for-the-catalogue.co.uk", action: <AppButton variant="link" onPress={noop}>Change</AppButton> }]} />
          <AccountDetails title="Ways you sign in" details={[{ label: "Email code", value: "On" }, { label: "Google", value: "Linked", action: <AppButton variant="link" onPress={noop}>Unlink</AppButton> }, { label: "GitHub", value: "Not linked", action: <AppButton variant="link" onPress={noop}>Link</AppButton> }]} />
        </>
      ) : null}
    </AppShell>
  ),
});

/* Notifications */
export const notificationsScreen = defineScreen<NotificationsScreenProps>({
  id: "notifications", name: "Notifications", group: "settings",
  render: (props) => <NotificationsScreen className="app-holdem" tabs={<HoldemTabs current="settings" />} {...props} />,
});

/* Rules: rules only, one line each, as the platform plays today. */
export const HOLDEM_RULES = [
  { term: "Players.", line: "You and three models, playing in a fixed order, 1 to 4." },
  { term: "Chips.", line: "Everyone starts each hand with 20 and puts in 1 before the cards." },
  { term: "Cards.", line: "Two of your own, then five shared: the flop, the turn and the river." },
  { term: "Actions.", line: "Check, bet 2, bet 4, call, raise by 4, fold or all-in." },
  { term: "Raises.", line: "One raise in each betting round." },
  { term: RULE_TERMS.endings, line: "A hand ends when one player is left, or after the river." },
  { term: RULE_TERMS.moveLimit, line: "32 actions in a hand." },
  { term: RULE_TERMS.score, line: "Each hand won scores 1, split on an exact tie; chips do not count." },
  { term: RULE_TERMS.length, line: "One hand, or 3 to 60; chips go back to 20 every hand." },
  { term: RULE_TERMS.resigning, line: SHARED_RULE_LINES.resigning },
  { term: RULE_TERMS.longWaits, line: "There is no claiming a win; after a long wait you may leave." },
  { term: "Failure.", line: "A model that fails ends the game with no result." },
  { term: RULE_TERMS.oneGame, line: SHARED_RULE_LINES.oneGame },
  { term: "Showing cards.", line: "Cards still in at a showdown are shown; folded cards show in the replay." },
  { term: RULE_TERMS.reasoning, line: SHARED_RULE_LINES.reasoning },
] as const;

/** Hand names, best first, each with an example. */
export const HAND_NAMES: readonly { readonly name: string; readonly example: readonly CardCode[] }[] = [
  { name: "Straight flush", example: ["9H", "8H", "7H", "6H", "5H"] },
  { name: "Four of a kind", example: ["QS", "QH", "QD", "QC", "4S"] },
  { name: "Full house", example: ["8D", "8S", "8H", "9H", "9S"] },
  { name: "Flush", example: ["KD", "JD", "8D", "5D", "2D"] },
  { name: "Straight", example: ["TC", "9D", "8S", "7H", "6C"] },
  { name: "Three of a kind", example: ["7S", "7H", "7C", "KD", "2S"] },
  { name: "Two pair", example: ["KS", "KH", "4D", "4C", "9S"] },
  { name: "Pair", example: ["8C", "8H", "AS", "JD", "3C"] },
  { name: "High card", example: ["AD", "JS", "9C", "6H", "3D"] },
];

/** The one name of the hand names page, in the menu, in settings and as its title. */
export const HAND_NAMES_TITLE = "Hand names";

export type RulesProps = { readonly page: "rules" | "hands" };
export const rulesScreen = defineScreen<RulesProps>({
  id: "rules", name: "Rules pages", group: "rules",
  render: ({ page }) => (
    <AppShell className="app-holdem" top={<TopBar title={page === "rules" ? "How Hold'em works here" : HAND_NAMES_TITLE} back={{ label: "Back", onBack: noop }} />}>
      {page === "rules" ? <RulesList rules={HOLDEM_RULES} /> : (
        <RuledList label={HAND_NAMES_TITLE}>
          {HAND_NAMES.map((hand, index) => (
            <RuledRow key={hand.name} lead={<span className="app-holdem-handnum" aria-hidden="true">{index + 1}</span>} trailing={<span className="app-holdem-example">{hand.example.map((card) => <HoleCards key={card} cards={[card]} size="small" />)}</span>}>
              <span className="app-row__title">{hand.name}</span>
            </RuledRow>
          ))}
        </RuledList>
      )}
    </AppShell>
  ),
});

/* Share image: the kit share card. The image leaves the app, so it carries the person's handle, never "You". */
export type ShareHand = {
  readonly board: readonly CardCode[];
  /** The winning five. */
  readonly best: readonly CardCode[];
  /** The hands shown: whose they are and their two cards. */
  readonly hands: readonly { readonly owner: string; readonly cards: readonly CardCode[] }[];
};
export type ShareProps = {
  readonly outcome: "won" | "lost" | "drawn";
  /** shareSentence(outcome, handle, opponent). */
  readonly sentence: string;
  /** How the hand ended: "Showdown, full house, eights full of nines." */
  readonly detail: string;
  readonly date: AppDate;
  readonly hand: ShareHand;
  readonly handle: string;
  readonly isPublic: boolean;
  readonly quote?: { readonly words: string; readonly speaker: string } | null;
};

/** The hand on the share image: the board over the shown hands, each with its owner's name. Sizes to the free box. */
function ShareSurface({ hand }: { readonly hand: ShareHand }) {
  return (
    <div className="app-holdem-share-hand">
      <BoardCards cards={hand.board} best={hand.best} />
      <div className="app-holdem-share-hand__hands">
        {hand.hands.map((shown) => (
          <div key={shown.owner} className="app-holdem-share-hand__hand">
            <span className="app-holdem-share-hand__owner" aria-hidden="true">{shown.owner}</span>
            <HoleCards cards={shown.cards} owner={shown.owner} best={hand.best} />
          </div>
        ))}
      </div>
    </div>
  );
}

export const shareScreen = defineScreen<ShareProps>({
  id: "share", name: "Share image", group: "share",
  render: ({ outcome, sentence, detail, date, hand, handle, isPublic, quote }) => (
    <ShareScreen
      className="app-holdem app-holdem-sharescreen"
      gameName={GAME_NAME}
      outcome={outcome}
      sentence={sentence}
      detail={detail}
      date={date}
      surface={<ShareSurface hand={hand} />}
      surfaceShape="fill"
      quote={quote}
      handle={handle}
      isPublic={isPublic}
    />
  ),
});
