"use client";
/* Single-game app kit. Presentational only: typed props, no fetching, no router, no auth. See docs/apps.md. */
export { APP_GAMES, APP_THEMES, APP_THEME_LABELS, APP_LIGHT_THEMES, VISIBILITY_LABEL, VISIBILITY_OPTION_LABELS } from "./types";
export type { AppGame, AppThemeName, AppThemeChoice, AppModel, AppRecord, AppGameOutcome, AppVisibility, AppDate } from "./types";
export { SCREEN_GROUP_ORDER, defineScreen, screenFixtures, renderScreenState } from "./screens";
export type { ScreenGroup, ScreenDefinition, ScreenRegistry, ScreenState, ScreenFixtures, FixtureSet } from "./screens";
export { APP_MOTION, APP_TRANSITIONS, APP_HAPTICS, APP_BASE_SOUND_CUES, motionDuration } from "./motion";
export type { AppMotionToken, AppTransition, AppHaptic, AppBaseSoundCue, AppSoundCue, AppFeedback } from "./motion";
export { BANNED_WORDS, DENIED_LINES, findCopyViolations, findMarkupViolations, collectCopy, type CopyViolation } from "./copy-rules";
export { AppIcon, type AppIconName } from "./icons";
export { AppShell, AppTheme, TopBar, TabBar, IconButton, BackButton, AppButton, ActionRow } from "./shell";
export type { AppShellProps, TopBarProps, TabBarProps, TabBarItem, IconButtonProps, BackButtonProps, AppButtonProps } from "./shell";
export { AppSheet, ConfirmDialog, Toast, copiedLine, type AppSheetProps, type ConfirmDialogProps } from "./overlays";
export { RuledList, RuledRow, SectionHeader, EmptyLine, ErrorLine, type RuledListProps, type RuledRowProps } from "./rows";
export { GameSummaryRow, OUTCOME_LABELS, type GameSummaryRowProps } from "./summary";
export { ModelAvatar, ModelIdentity, OpponentRow, ModelHeader, modelDisplayName, modelInitials, recordText, recordShowsDraws, UNKNOWN_MODEL_NAME, MODEL_STATUS_LABELS } from "./identity";
export type { ModelIdentityProps, OpponentRowProps, ModelHeaderProps } from "./identity";
export { NameBar, PlayArea, FitSurface, CapturedTray, StatusLine, WaitIndicator, WaitChoice, WakingState, OfflineRibbon, secondsText } from "./play";
export type { NameBarProps, PlayAreaProps, FitSurfaceProps, CapturedTrayProps, StatusLineProps, WaitIndicatorProps, WaitChoiceProps, WakingStateProps, OfflineRibbonProps } from "./play";
export { ResultBlock, CopyActions, ShareImageFrame } from "./result";
export type { ResultBlockProps, ResultAction, ResultOutcome, CopyAction, ShareImageFrameProps } from "./result";
export { ReplayControls, ReplayFooter, PositionStrip, ReasoningPanel, NamedToken, ReplayStepHeader, NotationList, NotationCell, noReasoningLine } from "./replay";
export type { ReplayControlsProps, ReplayFooterProps, PositionStripProps, ReasoningPanelProps, ReplayStepHeaderProps, NotationListProps, NotationCellProps } from "./replay";
export { ProviderButton, EmailStep, CodeEntry, DisplayNameStep, VisibilityChoice, LegalLine, TextField } from "./sign-in";
export type { SignInProvider, ProviderButtonProps, EmailStepProps, CodeEntryProps, DisplayNameStepProps, VisibilityChoiceProps, TextFieldProps } from "./sign-in";
export { SearchField, ViewSwitch } from "./controls";
export type { SearchFieldProps, ViewSwitchProps, ViewSwitchOption } from "./controls";
export { SettingsRow, SwitchRow, SoundSwitch, ThemePicker, NotificationsRow, NOTIFICATION_STATE_LABELS, AccountDetails, SignOutRow, DeleteRequestLink, RulesList } from "./settings";
export type { SettingsRowProps, SwitchRowProps, ThemePickerProps, NotificationsState, NotificationsRowProps, AccountDetail, Rule } from "./settings";
export {
  APP_GAME_NAMES, appName, playLabel, stepText, LEGAL_LINE_PARTS, LEGAL_LINE_TEXT, SIGN_IN_COPY, SIGN_IN_ERRORS, providerFailedLine,
  resendInLabel, replaceGameConfirm, RESIGN_CONFIRM, NOTIFICATION_ASK, WAKING_COPY, joinedLine, CONNECTION_LINES, CONNECTION_ACTIONS,
  unconfirmedLine, sendingLine, ENDED_BY_YOU, REPLAY_NOT_READY_LINE, REPLAY_SHEET_TITLE, REPLAY_SHARE_LABEL, READ_REPLAY_LABEL,
  REASONING_MORE_LABEL, SHARE_LABEL, SHARE_TITLE, SHARE_REPLAY_LINE, shareSentence, NOTIFICATIONS_COPY, RULE_TERMS, SHARED_RULE_LINES,
  ruleTerm, ONE_LINE_COPY, ALL_SHARED_COPY,
} from "./copy";
export type { ConfirmCopy, ConnectionState, RuleTermKey } from "./copy";
export {
  SignInLegalLine, WelcomeScreen, SignInMethodsScreen, SignInCodeScreen, AccountSetupScreen, NotificationsScreen, NotificationAskSheet,
  WakingScreen, connectionLine, ConnectionRibbon, ConnectionStatus, ConnectionAction, ShareCard, ShareScreen,
} from "./compositions";
export type {
  SignInLegalLineProps, WelcomeScreenProps, SignInProviderId, SignInMethodsScreenProps, SignInCodeScreenProps, AccountSetupScreenProps,
  NotificationPreference, NotificationsScreenProps, NotificationAskSheetProps, WakingScreenProps, ConnectionHandlers, ConnectionRibbonProps,
  ConnectionStatusProps, ConnectionActionProps, ShareCardProps, ShareScreenProps,
} from "./compositions";
