"use client";

/*
 * Shared screens, composed once from kit parts so the four apps stop hand-building them differently.
 * Each takes the game's name and slots; presentational only (props in, callbacks out). The words come
 * from ./copy.ts. Screens return a whole <AppShell>; pass `className` for the game's own class.
 */
import type { ReactNode } from "react";
import {
  CONNECTION_ACTIONS, CONNECTION_LINES, LEGAL_LINE_PARTS, NOTIFICATION_ASK, NOTIFICATIONS_COPY, SHARE_LABEL,
  SHARE_REPLAY_LINE, SHARE_TITLE, SIGN_IN_COPY, SIGN_IN_ERRORS, WAKING_COPY, appName, joinedLine, playLabel,
  providerFailedLine, resendInLabel, unconfirmedLine, type ConnectionState,
} from "./copy";
import { ConfirmDialog } from "./overlays";
import { FitSurface, OfflineRibbon, StatusLine, WakingState } from "./play";
import { ShareImageFrame } from "./result";
import { EmptyLine, ErrorLine, RuledList, RuledRow, SectionHeader } from "./rows";
import { NotificationsRow, SwitchRow, type NotificationsState } from "./settings";
import { ActionRow, AppButton, AppShell, TopBar } from "./shell";
import { CodeEntry, DisplayNameStep, EmailStep, LegalLine, ProviderButton, VisibilityChoice } from "./sign-in";
import type { AppDate, AppThemeChoice, AppVisibility } from "./types";

const noop = () => {};

/* Sign-in */

export type SignInLegalLineProps = { readonly termsHref: string; readonly privacyHref: string };

/** The one legal line, with the host's links on "Terms" and "Privacy notice". Needs Legal confirmation. */
export function SignInLegalLine({ termsHref, privacyHref }: SignInLegalLineProps) {
  const p = LEGAL_LINE_PARTS;
  return <LegalLine>{p.before}<a href={termsHref}>{p.terms}</a>{p.between}<a href={privacyHref}>{p.privacy}</a>{p.after}</LegalLine>;
}

export type WelcomeScreenProps = {
  /** "Chess": the title becomes "eSlams Chess" and the button "Play Chess". */
  readonly gameName: string;
  /** The game's board or surface, drawn without any reasoning. It fills its box's width and keeps its own aspect ratio. */
  readonly surface?: ReactNode;
  /**
   * Width over height of the surface. Given, the surface shrinks (centred) to the height the name, Play and
   * the facts leave, never below 40% of the body. Omitted, the surface keeps its own size at the top of the
   * body, which scrolls under it.
   */
  readonly surfaceRatio?: number;
  /** Facts under the surface, as plain strings: the move or round, who played it, the date. No words of a model. */
  readonly facts?: { readonly primary: string; readonly secondary?: string; readonly date?: AppDate };
  readonly offline?: boolean;
  readonly onPlay?: () => void;
  readonly onHaveAccount?: () => void;
  readonly termsHref?: string;
  readonly privacyHref?: string;
  readonly className?: string;
};

/**
 * The signed-out welcome: the app's name, a surface, Play, "I already have an account" and the legal line.
 * Small-screen layout (AppShell fit): Play alone in the footer; the surface shrinks so the name, the surface
 * and Play are on screen together at any text size.
 */
export function WelcomeScreen({ gameName, surface, surfaceRatio, facts, offline = false, onPlay = noop, onHaveAccount = noop, termsHref = "#terms", privacyHref = "#privacy", className }: WelcomeScreenProps) {
  return (
    <AppShell
      fit
      className={`app-welcome${className ? ` ${className}` : ""}`}
      top={<TopBar title={appName(gameName)} />}
      footer={(
        <div className="app-footer-stack">
          {offline ? <ErrorLine>{CONNECTION_LINES.offline}</ErrorLine> : null}
          <AppButton disabled={offline} onPress={() => onPlay()}>{playLabel(gameName)}</AppButton>
        </div>
      )}
    >
      {surface && surfaceRatio ? <FitSurface className="app-welcome__surface" ratio={surfaceRatio}>{surface}</FitSurface> : null}
      {surface && !surfaceRatio ? <div className="app-welcome__surface">{surface}</div> : null}
      {facts ? (
        <p className="app-welcome__facts">
          <span className="app-mono">{facts.primary}</span>
          {facts.secondary || facts.date ? (
            <span>
              {facts.secondary}{facts.secondary && facts.date ? ", " : null}
              {facts.date ? <time dateTime={facts.date.iso}>{facts.date.label}</time> : null}
            </span>
          ) : null}
        </p>
      ) : null}
      <div className="app-welcome__more">
        <AppButton variant="link" disabled={offline} onPress={() => onHaveAccount()}>{SIGN_IN_COPY.haveAccount}</AppButton>
        <SignInLegalLine termsHref={termsHref} privacyHref={privacyHref} />
      </div>
    </AppShell>
  );
}

export type SignInProviderId = "apple" | "google" | "github";
const PROVIDER_LABELS: Readonly<Record<SignInProviderId, string>> = { apple: SIGN_IN_COPY.apple, google: SIGN_IN_COPY.google, github: SIGN_IN_COPY.github };

export type SignInMethodsScreenProps = {
  /** Providers in order. Apple is offered on iPhone only. Default Google and GitHub. */
  readonly providers?: readonly SignInProviderId[];
  readonly email: string;
  readonly onEmailChange?: (value: string) => void;
  readonly onSendCode?: () => void;
  readonly onProvider?: (provider: SignInProviderId) => void;
  readonly error?: "email" | "too-many" | "provider" | null;
  /** The provider that failed, for the provider error: "Google". */
  readonly failedProvider?: string;
  readonly busy?: boolean;
  readonly onBack?: () => void;
  readonly className?: string;
};

/** Sign in: email first, then the providers. Errors are one line each. */
export function SignInMethodsScreen({ providers = ["google", "github"], email, onEmailChange = noop, onSendCode = noop, onProvider = noop, error = null, failedProvider = "Google", busy = false, onBack = noop, className }: SignInMethodsScreenProps) {
  return (
    <AppShell className={className} top={<TopBar title={SIGN_IN_COPY.title} back={{ label: SIGN_IN_COPY.back, onBack }} />}>
      <div className="app-stack">
        <EmailStep
          label={SIGN_IN_COPY.emailLabel}
          value={email}
          onChange={onEmailChange}
          error={error === "email" ? SIGN_IN_ERRORS.email : error === "too-many" ? SIGN_IN_ERRORS.tooManyTries : null}
          submitLabel={SIGN_IN_COPY.emailSubmit}
          busy={busy}
          onSubmit={onSendCode}
        />
        {error === "provider" ? <ErrorLine>{providerFailedLine(failedProvider)}</ErrorLine> : null}
        {providers.map((provider) => <ProviderButton key={provider} provider={provider} label={PROVIDER_LABELS[provider]} onPress={() => onProvider(provider)} />)}
      </div>
    </AppShell>
  );
}

export type SignInCodeScreenProps = {
  readonly mode: "email" | "authenticator";
  readonly code: string;
  readonly onCodeChange?: (value: string) => void;
  readonly onComplete?: (code: string) => void;
  /** The address the email code went to, under the title. */
  readonly email?: string;
  /** true: the code was wrong. "too-many": too many tries. */
  readonly error?: boolean | "too-many";
  /** Seconds until another email code can be sent. */
  readonly resendIn?: number;
  readonly busy?: boolean;
  readonly onResend?: () => void;
  readonly onDifferentEmail?: () => void;
  readonly onRecoveryCode?: () => void;
  readonly onBack?: () => void;
  readonly className?: string;
};

/** The six-digit code: from the email, or from an authenticator app. */
export function SignInCodeScreen({ mode, code, onCodeChange = noop, onComplete, email, error = false, resendIn = 0, busy = false, onResend = noop, onDifferentEmail = noop, onRecoveryCode = noop, onBack = noop, className }: SignInCodeScreenProps) {
  const emailMode = mode === "email";
  const errorLine = error === "too-many" ? SIGN_IN_ERRORS.tooManyTries : error ? (emailMode ? SIGN_IN_ERRORS.code : SIGN_IN_ERRORS.authenticator) : null;
  return (
    <AppShell className={className} top={<TopBar title={emailMode ? SIGN_IN_COPY.codeTitle : SIGN_IN_COPY.authenticatorTitle} subtitle={emailMode ? email : undefined} back={{ label: SIGN_IN_COPY.back, onBack }} />}>
      <div className="app-stack">
        <CodeEntry
          label={emailMode ? SIGN_IN_COPY.codeLabel : SIGN_IN_COPY.authenticatorLabel}
          value={code}
          busy={busy}
          onChange={onCodeChange}
          onComplete={onComplete}
          error={errorLine}
          action={emailMode ? (
            <div className="app-links">
              <AppButton variant="link" disabled={resendIn > 0} onPress={() => onResend()}>{resendIn > 0 ? resendInLabel(resendIn) : SIGN_IN_COPY.resend}</AppButton>
              {error ? <AppButton variant="link" onPress={() => onDifferentEmail()}>{SIGN_IN_COPY.differentEmail}</AppButton> : null}
            </div>
          ) : <div className="app-links"><AppButton variant="link" onPress={() => onRecoveryCode()}>{SIGN_IN_COPY.recoveryCode}</AppButton></div>}
        />
      </div>
    </AppShell>
  );
}

export type AccountSetupScreenProps = {
  readonly handle: string;
  readonly onHandleChange?: (value: string) => void;
  readonly onShuffle?: () => void;
  /** One line under the handle: SIGN_IN_ERRORS.handleTaken. */
  readonly handleError?: string | null;
  /** Never preset: the default is a privacy decision. */
  readonly visibility: AppVisibility | null;
  readonly onVisibilityChange?: (value: AppVisibility) => void;
  /** Set only after the person tried to go on without choosing. */
  readonly visibilityError?: boolean;
  /** Optional fields after the visibility choice (bio, location), drawn by the host. */
  readonly extra?: ReactNode;
  readonly busy?: boolean;
  readonly onSave?: () => void;
  readonly className?: string;
};

/** The one setup page of a new account: handle, who can see your games, then "Save and go on". */
export function AccountSetupScreen({ handle, onHandleChange = noop, onShuffle = noop, handleError = null, visibility, onVisibilityChange = noop, visibilityError = false, extra, busy = false, onSave = noop, className }: AccountSetupScreenProps) {
  return (
    <AppShell
      className={className}
      top={<TopBar title={SIGN_IN_COPY.setupTitle} />}
      footer={<div className="app-footer-stack"><AppButton busy={busy} onPress={() => onSave()}>{SIGN_IN_COPY.setupSubmit}</AppButton></div>}
    >
      <div className="app-stack">
        <DisplayNameStep label={SIGN_IN_COPY.handleLabel} shuffleLabel={SIGN_IN_COPY.shuffleHandle} value={handle} onChange={onHandleChange} onShuffle={onShuffle} error={handleError} onSubmit={onSave} showSubmit={false} />
        <VisibilityChoice value={visibility} onChange={onVisibilityChange} error={visibilityError ? SIGN_IN_ERRORS.visibility : null} />
        {extra}
      </div>
    </AppShell>
  );
}

/* Notifications */

export type NotificationPreference = "yourMove" | "replayReady" | "closing";
export type NotificationsScreenProps = {
  readonly state: NotificationsState;
  /** The three switches, shown while notifications are on. */
  readonly preferences?: Readonly<Record<NotificationPreference, boolean>>;
  /** The inbox: the server's lines, newest first. */
  readonly items?: readonly { readonly line: string; readonly date: AppDate }[];
  readonly onToggle?: (preference: NotificationPreference, on: boolean) => void;
  readonly onOpenItem?: (index: number) => void;
  readonly onOpenPhoneSettings?: () => void;
  readonly onBack?: () => void;
  /** Spoken label of the back control. Default "Back to settings". */
  readonly backLabel?: string;
  /** The app's <TabBar>. */
  readonly tabs?: ReactNode;
  readonly className?: string;
};

/** Notifications: the state, the three switches while on, and the recent lines. */
export function NotificationsScreen({ state, preferences = { yourMove: true, replayReady: true, closing: false }, items = [], onToggle = noop, onOpenItem = noop, onOpenPhoneSettings = noop, onBack = noop, backLabel = "Back to settings", tabs, className }: NotificationsScreenProps) {
  const c = NOTIFICATIONS_COPY;
  return (
    <AppShell className={className} top={<TopBar title={c.title} back={{ label: backLabel, onBack }} />} tabs={tabs}>
      <RuledList label={c.title}>
        <NotificationsRow state={state} label={c.title} openLabel={c.openPhoneSettings} onOpenPhoneSettings={onOpenPhoneSettings} />
        {state === "on" ? (
          <>
            <SwitchRow label={c.yourMove} checked={preferences.yourMove} onChange={(on) => onToggle("yourMove", on)} />
            <SwitchRow label={c.replayReady} checked={preferences.replayReady} onChange={(on) => onToggle("replayReady", on)} />
            <SwitchRow label={c.closing} checked={preferences.closing} onChange={(on) => onToggle("closing", on)} />
          </>
        ) : null}
      </RuledList>
      {state === "on" ? (
        <>
          <SectionHeader id="app-notifications-recent">{c.recent}</SectionHeader>
          {items.length ? (
            <RuledList labelledBy="app-notifications-recent">
              {items.map((item, index) => (
                <RuledRow key={index} onPress={() => onOpenItem(index)}>
                  <span>{item.line}</span>
                  <span className="app-row__meta"><time dateTime={item.date.iso}>{item.date.label}</time></span>
                </RuledRow>
              ))}
            </RuledList>
          ) : <EmptyLine>{c.empty}</EmptyLine>}
        </>
      ) : null}
    </AppShell>
  );
}

export type NotificationAskSheetProps = {
  readonly open?: boolean;
  readonly onAllow?: () => void;
  readonly onNotNow?: () => void;
  readonly busy?: boolean;
  /** Draw inside the nearest <AppShell overlay> (walls). */
  readonly inline?: boolean;
};

/** The notification ask, once, after the first finished game. A question and two buttons. */
export function NotificationAskSheet({ open = true, onAllow = noop, onNotNow = noop, busy = false, inline = false }: NotificationAskSheetProps) {
  return <ConfirmDialog open={open} inline={inline} busy={busy} question={NOTIFICATION_ASK.question} confirmLabel={NOTIFICATION_ASK.confirmLabel} cancelLabel={NOTIFICATION_ASK.cancelLabel} onConfirm={onAllow} onCancel={onNotNow} />;
}

/* Waking */

export type WakingScreenProps = {
  readonly phase: "waking" | "joined" | "failed";
  /** The opponent's display name: the title, and "Atlas 2 has joined.". */
  readonly opponentName: string;
  /** Several opponents (Hold'em): the joined line names them all, "Atlas 2, Orion and Lyra have joined.". */
  readonly opponentNames?: readonly string[];
  /** One fact under the title: "You play White". */
  readonly subtitle?: string;
  /** Seconds since "Play <Game>", while waking. */
  readonly seconds?: number;
  /** A line from the server, verbatim. */
  readonly serverLine?: string;
  /** The person has a finished game to read instead. */
  readonly hasLastGame?: boolean;
  readonly onRetry?: () => void;
  readonly onReadLastGame?: () => void;
  readonly onCancel?: () => void;
  /** The game's start surface, dimmed by the game. */
  readonly surface?: ReactNode;
  /** Who plays: usually a <RuledList> of sides or seats in order. */
  readonly players?: ReactNode;
  readonly className?: string;
};

/** Between "Play <Game>" and the first position: setting up, joined, or would not start. */
export function WakingScreen({ phase, opponentName, opponentNames, subtitle, seconds, serverLine, hasLastGame = false, onRetry = noop, onReadLastGame = noop, onCancel = noop, surface, players, className }: WakingScreenProps) {
  const title = phase === "waking" ? WAKING_COPY.waking : phase === "joined" ? joinedLine(opponentNames?.length ? opponentNames : opponentName) : WAKING_COPY.failed;
  return (
    <AppShell className={className} top={<TopBar title={opponentName} subtitle={subtitle} back={{ label: WAKING_COPY.cancel, onBack: onCancel }} />}>
      <WakingState
        phase={phase}
        title={title}
        seconds={seconds}
        serverLine={serverLine}
        actions={phase === "failed" ? (
          <>
            <AppButton onPress={() => onRetry()}>{WAKING_COPY.retry}</AppButton>
            {hasLastGame ? <AppButton variant="secondary" onPress={() => onReadLastGame()}>{WAKING_COPY.readLastGame}</AppButton> : null}
          </>
        ) : undefined}
      />
      {surface ? <div className="app-waking__surface">{surface}</div> : null}
      {players}
    </AppShell>
  );
}

/* Connection and session states */

/** The one line for a state. "unconfirmed" takes the game's step word: "move", "round", "action". */
export function connectionLine(state: ConnectionState, unit = "move"): string {
  return state === "unconfirmed" ? unconfirmedLine(unit) : CONNECTION_LINES[state];
}

export type ConnectionHandlers = {
  readonly onRetry?: () => void;
  readonly onSignIn?: () => void;
  /** "unconfirmed": send the same step again. */
  readonly onSendAgain?: () => void;
};

export type ConnectionRibbonProps = ConnectionHandlers & { readonly state: ConnectionState; readonly unit?: string };

/** Offline, reconnecting, signed out, changed elsewhere or unconfirmed, across the top, with its one control. */
export function ConnectionRibbon({ state, unit, ...handlers }: ConnectionRibbonProps) {
  return <OfflineRibbon action={<ConnectionControl state={state} variant="link" {...handlers} />}>{connectionLine(state, unit)}</OfflineRibbon>;
}

export type ConnectionStatusProps = { readonly state: ConnectionState; readonly unit?: string; readonly secondary?: ReactNode };

/** The state as the status line (for <AppShell footerStatus>). Alert tone where something needs the person. */
export function ConnectionStatus({ state, unit, secondary }: ConnectionStatusProps) {
  const alert = state === "offline" || state === "signed-out" || state === "unconfirmed";
  return <StatusLine primary={connectionLine(state, unit)} secondary={secondary} tone={alert ? "alert" : "default"} />;
}

export type ConnectionActionProps = ConnectionHandlers & { readonly state: ConnectionState };

/** The state's one control as a compact footer row; nothing for "reconnecting" and "changed". */
export function ConnectionAction({ state, ...handlers }: ConnectionActionProps) {
  const control = <ConnectionControl state={state} variant="primary" {...handlers} />;
  return state === "reconnecting" || state === "changed" ? null : <ActionRow compact>{control}</ActionRow>;
}

function ConnectionControl({ state, variant, onRetry, onSignIn, onSendAgain }: ConnectionHandlers & { readonly state: ConnectionState; readonly variant: "primary" | "link" }) {
  const size = variant === "primary" ? "sm" : "md";
  if (state === "offline") return <AppButton variant={variant === "primary" ? "secondary" : "link"} size={size} grow={variant === "primary"} onPress={onRetry ? () => onRetry() : undefined}>{CONNECTION_ACTIONS.retry}</AppButton>;
  if (state === "signed-out") return <AppButton variant={variant} size={size} grow={variant === "primary"} onPress={onSignIn ? () => onSignIn() : undefined}>{CONNECTION_ACTIONS.signIn}</AppButton>;
  if (state === "unconfirmed") return <AppButton variant={variant} size={size} grow={variant === "primary"} onPress={onSendAgain ? () => onSendAgain() : undefined}>{CONNECTION_ACTIONS.sendAgain}</AppButton>;
  return null;
}

/* Share image */

export type ShareCardProps = {
  /** "Chess": the image says "eSlams Chess". */
  readonly gameName: string;
  readonly outcome: "won" | "lost" | "drawn";
  /** shareSentence(outcome, handle, opponent): the image leaves the app, so never "You". */
  readonly sentence: string;
  /** How it ended, or who played: "Checkmate, move 22." */
  readonly detail: string;
  readonly date: AppDate;
  /** The board or surface. */
  readonly surface?: ReactNode;
  readonly surfaceShape?: "square" | "fill";
  /** A model's own words from the replay, and whose they are. */
  readonly quote?: { readonly words: string; readonly speaker: string } | null;
  /** The person's handle, on its own line. */
  readonly handle?: string;
  /** The game is public: the image carries the replay line. Not public: no replay line. */
  readonly isPublic: boolean;
  /** Extra facts under the detail line: several players' counts, a series score. */
  readonly extra?: ReactNode;
  readonly theme?: AppThemeChoice;
};

/** The share image for any game: win, loss or draw, public or not, with the handle and the app's name. */
export function ShareCard({ gameName, outcome, sentence, detail, date, surface, surfaceShape = "square", quote, handle, isPublic, extra, theme = "classic-light" }: ShareCardProps) {
  return (
    <ShareImageFrame
      gameName={appName(gameName)}
      outcome={outcome}
      sentence={sentence}
      players={detail}
      date={date}
      board={surface}
      boardShape={surfaceShape}
      quote={quote ?? undefined}
      detail={extra}
      handle={handle}
      theme={theme}
      foot={isPublic ? <span className="app-share__replay">{SHARE_REPLAY_LINE}</span> : undefined}
    />
  );
}

export type ShareScreenProps = ShareCardProps & { readonly onShare?: () => void; readonly onBack?: () => void; readonly className?: string };

/** The share screen: the image, as large as the space allows and never under the button, and one Share control. */
export function ShareScreen({ onShare = noop, onBack = noop, className, ...card }: ShareScreenProps) {
  return (
    <AppShell
      className={className}
      top={<TopBar title={SHARE_TITLE} back={{ label: SIGN_IN_COPY.back, onBack }} />}
      footer={<div className="app-footer-stack"><AppButton onPress={() => onShare()}>{SHARE_LABEL}</AppButton></div>}
    >
      <div className="app-share-preview"><ShareCard {...card} /></div>
    </AppShell>
  );
}
