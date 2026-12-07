/*
 * Shared copy for the four apps: every line that more than one game says, said one way. Chess wording
 * is the reference wherever chess already had a line (it went through founder review). Games import
 * these instead of writing their own. Every constant passes findCopyViolations, and every line marked
 * "one line" is a single sentence (tests/apps-copy.test.tsx). Move numbers are digits: "move 12".
 */
import type { AppGame } from "./types";

/** The name of each game as the apps print it. */
export const APP_GAME_NAMES: Readonly<Record<AppGame, string>> = {
  chess: "Chess",
  rps: "Rock Paper Scissors",
  holdem: "Hold'em",
  go: "Go",
};

/** The app's own name and wordmark line: "eSlams Chess". */
export function appName(gameName: string): string {
  return `eSlams ${gameName}`;
}

/** The one primary action: "Play Chess". */
export function playLabel(gameName: string): string {
  return `Play ${gameName}`;
}

/** A step in spoken text, always with digits: "move 12", "round 3", "hand 2". */
export function stepText(unit: string, number: number): string {
  return `${unit} ${Math.max(0, Math.floor(number))}`;
}

/* Legal line at sign-in. One wording for all four apps. Needs Legal confirmation before release. */

/** The legal line in pieces, so the host can put its own links on "Terms" and "Privacy notice". */
export const LEGAL_LINE_PARTS = {
  before: "Going on means you accept the ",
  terms: "Terms",
  between: " and the ",
  privacy: "Privacy notice",
  after: ".",
} as const;
/** The legal line as plain text. */
export const LEGAL_LINE_TEXT = `${LEGAL_LINE_PARTS.before}${LEGAL_LINE_PARTS.terms}${LEGAL_LINE_PARTS.between}${LEGAL_LINE_PARTS.privacy}${LEGAL_LINE_PARTS.after}`;

/* Welcome and sign-in. */

export const SIGN_IN_COPY = {
  /** Second button on the welcome. */
  haveAccount: "I already have an account",
  /** Title of the methods screen. */
  title: "Sign in",
  back: "Back",
  emailLabel: "Email",
  emailSubmit: "Send me a code",
  google: "Continue with Google",
  github: "Continue with GitHub",
  apple: "Continue with Apple",
  /** Title of the email code screen. */
  codeTitle: "Enter the code",
  /** Title of the authenticator code screen. */
  authenticatorTitle: "Two-factor code",
  codeLabel: "Code from your email",
  authenticatorLabel: "Code from your authenticator app",
  resend: "Send a new code",
  differentEmail: "Use a different email",
  recoveryCode: "Use a recovery code",
  /** Title of the account setup screen. */
  setupTitle: "Your account",
  handleLabel: "Your handle",
  shuffleHandle: "Another handle",
  bioLabel: "Bio",
  locationLabel: "Location",
  optional: "optional",
  setupSubmit: "Save and go on",
} as const;

/** Sign-in errors. One line each. */
export const SIGN_IN_ERRORS = {
  email: "That does not look like an email address.",
  tooManyTries: "Too many tries for now.",
  code: "That code is wrong or has run out.",
  authenticator: "That code did not match.",
  handleTaken: "That handle is taken.",
  visibility: "Choose who can see your games.",
} as const;

/** "Google sign-in did not finish." One line. */
export function providerFailedLine(provider: string): string {
  return `${provider} sign-in did not finish.`;
}

/** "Send another in 42 seconds", while a new email code cannot be sent yet. */
export function resendInLabel(seconds: number): string {
  const whole = Math.max(0, Math.ceil(seconds));
  return whole === 1 ? "Send another in 1 second" : `Send another in ${whole} seconds`;
}

/* Confirmations. One wording per confirmation, the same in all four apps. */

export type ConfirmCopy = { readonly question: string; readonly confirmLabel: string; readonly cancelLabel: string };

/**
 * Starting a game while another is open. The question names what closes:
 * replaceGameConfirm("Atlas 2", "move 7") asks "Close your game against Atlas 2 at move 7?".
 * Pass the progress with digits (stepText): "move 7", "round 3", "hand 2".
 */
export function replaceGameConfirm(opponent: string, progress: string): ConfirmCopy {
  return {
    question: `Close your game against ${opponent} at ${progress}?`,
    confirmLabel: "Close it and start a new one",
    cancelLabel: "Go back to that game",
  };
}

/** Resigning, in every game (a series is a game). */
export const RESIGN_CONFIRM: ConfirmCopy = { question: "Resign this game?", confirmLabel: "Resign", cancelLabel: "Keep playing" };

/** The notification ask, after the first finished game. */
export const NOTIFICATION_ASK: ConfirmCopy = { question: "Want to know when it is your move?", confirmLabel: "Allow notifications", cancelLabel: "Not now" };

/* Waking: between "Play <Game>" and the first position. One line each. */

export const WAKING_COPY = {
  waking: "Setting up the game.",
  failed: "The game would not start.",
  retry: "Try again",
  readLastGame: "Read your last game instead",
  cancel: "Cancel",
} as const;

/** "Atlas 2 has joined."; several opponents: "Atlas 2, Orion and Lyra have joined." One line. */
export function joinedLine(opponent: string | readonly string[]): string {
  if (typeof opponent === "string") return `${opponent} has joined.`;
  if (opponent.length <= 1) return `${opponent[0] ?? ""} has joined.`;
  return `${opponent.slice(0, -1).join(", ")} and ${opponent[opponent.length - 1]} have joined.`;
}

/* Connection and session states. One line each; never the word "match". */

export type ConnectionState = "offline" | "reconnecting" | "signed-out" | "changed" | "unconfirmed";

export const CONNECTION_LINES: Readonly<Record<ConnectionState, string>> = {
  offline: "No connection.",
  reconnecting: "Reconnecting.",
  "signed-out": "You have been signed out.",
  changed: "This game changed on another device.",
  unconfirmed: "Your last move was not confirmed.",
};

/** The one control each state offers. "reconnecting" and "changed" need none. */
export const CONNECTION_ACTIONS = {
  retry: "Try again",
  signIn: "Sign in",
  sendAgain: "Send it again",
} as const;

/** "Your last round was not confirmed.", for games whose step is not a move. One line. */
export function unconfirmedLine(unit = "move"): string {
  return `Your last ${unit} was not confirmed.`;
}

/** "Sending your move." One line. */
export function sendingLine(unit = "move"): string {
  return `Sending your ${unit}.`;
}

/* Results and replays. */

/** The result sentence when the person closed a game before it finished. */
export const ENDED_BY_YOU = "You ended it.";
/** One line on a result before its replay exists. */
export const REPLAY_NOT_READY_LINE = "The replay is not ready yet.";
/** Title of the replay's share and copy sheet. */
export const REPLAY_SHEET_TITLE = "This game";
/** Spoken label of the replay's share control. */
export const REPLAY_SHARE_LABEL = "Share or copy";
/** The replay action on results and home. */
export const READ_REPLAY_LABEL = "Read the replay";
/** Spoken label of the cue under clipped reasoning in a fitted replay. */
export const REASONING_MORE_LABEL = "Read the rest";
/** The control that shares the image. */
export const SHARE_LABEL = "Share";
/** Title of the share screen. */
export const SHARE_TITLE = "Share";
/** The line on a public share image that points to its replay. */
export const SHARE_REPLAY_LINE = "Replay on eslams.com";

/**
 * The share image sentence, with the person's handle in place of "You" (the image leaves the app):
 * "brisk-bishop-204 beat Atlas 2.", "Atlas 2 beat brisk-bishop-204.", "brisk-bishop-204 and Atlas 2 drew.",
 * and for a shared pot "brisk-bishop-204 and Atlas 2 split the pot." (the opponent may be a list: "Atlas 2 and Orion").
 */
export function shareSentence(outcome: "won" | "lost" | "drawn" | "split", handle: string, opponent: string): string {
  if (outcome === "won") return `${handle} beat ${opponent}.`;
  if (outcome === "lost") return `${opponent} beat ${handle}.`;
  if (outcome === "split") return `${handle} and ${opponent} split the pot.`;
  return `${handle} and ${opponent} drew.`;
}

/* Notifications. */

export const NOTIFICATIONS_COPY = {
  title: "Notifications",
  yourMove: "It is your move",
  replayReady: "A replay is ready",
  closing: "A game is about to close",
  recent: "Recent",
  empty: "Nothing to show.",
  openPhoneSettings: "Open phone settings",
} as const;

/* Rules page. Term labels only, one name each; games supply their own rule text. */

export const RULE_TERMS = {
  game: "The game.",
  endings: "Endings.",
  /** The platform's cap on moves in one game (chess half-moves, Go moves). Never "Move cap" or "Length." for this. */
  moveLimit: "Move limit.",
  /** How many rounds or hands a series runs. */
  length: "Length.",
  score: "Score.",
  resigning: "Resigning.",
  longWaits: "Long waits.",
  closing: "Closing.",
  oneGame: "One game.",
  notHere: "Not here.",
  reasoning: "Reasoning.",
} as const;

export type RuleTermKey = keyof typeof RULE_TERMS;

/**
 * A game's own rule term, written the way RULE_TERMS are: trimmed, a capital first letter, one full stop
 * ("captures" gives "Captures."). Use RULE_TERMS for every shared concept; use this only for terms no other
 * game has, so a rules page reads as one list.
 */
export function ruleTerm(term: string): string {
  const trimmed = term.trim().replace(/[.\s]+$/u, "");
  return trimmed ? `${trimmed.charAt(0).toUpperCase()}${trimmed.slice(1)}.` : "";
}

/** Rule lines that are the same in every game. Use them with the matching term. */
export const SHARED_RULE_LINES = {
  resigning: "Resigning loses the game.",
  oneGame: "Starting another game closes the one you have.",
  reasoning: "Shown in the replay, after the game.",
} as const;

/* Every shared line, for the copy test. */

/** Lines that must be one sentence: errors, empty and state lines, confirm questions, waking lines. */
export const ONE_LINE_COPY: readonly string[] = [
  LEGAL_LINE_TEXT,
  ...Object.values(SIGN_IN_ERRORS),
  providerFailedLine("Google"),
  RESIGN_CONFIRM.question,
  NOTIFICATION_ASK.question,
  replaceGameConfirm("Atlas 2", stepText("move", 7)).question,
  WAKING_COPY.waking,
  WAKING_COPY.failed,
  joinedLine("Atlas 2"),
  joinedLine(["Atlas 2", "Orion", "Lyra"]),
  ...Object.values(CONNECTION_LINES),
  unconfirmedLine("round"),
  sendingLine("move"),
  ENDED_BY_YOU,
  REPLAY_NOT_READY_LINE,
  NOTIFICATIONS_COPY.empty,
  shareSentence("won", "brisk-bishop-204", "Atlas 2"),
  shareSentence("lost", "brisk-bishop-204", "Atlas 2"),
  shareSentence("drawn", "brisk-bishop-204", "Atlas 2"),
  shareSentence("split", "brisk-bishop-204", "Atlas 2"),
  ...Object.values(SHARED_RULE_LINES),
];

/** Every shared string: labels, terms and lines. */
export const ALL_SHARED_COPY: readonly string[] = [
  ...ONE_LINE_COPY,
  ...Object.values(APP_GAME_NAMES),
  ...Object.values(APP_GAME_NAMES).flatMap((name) => [appName(name), playLabel(name)]),
  ...Object.values(SIGN_IN_COPY),
  resendInLabel(42),
  RESIGN_CONFIRM.confirmLabel, RESIGN_CONFIRM.cancelLabel,
  NOTIFICATION_ASK.confirmLabel, NOTIFICATION_ASK.cancelLabel,
  replaceGameConfirm("Atlas 2", "move 7").confirmLabel, replaceGameConfirm("Atlas 2", "move 7").cancelLabel,
  ...Object.values(WAKING_COPY),
  ...Object.values(CONNECTION_ACTIONS),
  REPLAY_SHEET_TITLE, REPLAY_SHARE_LABEL, READ_REPLAY_LABEL, REASONING_MORE_LABEL, SHARE_LABEL, SHARE_TITLE, SHARE_REPLAY_LINE,
  ...Object.values(NOTIFICATIONS_COPY),
  ...Object.values(RULE_TERMS),
];
