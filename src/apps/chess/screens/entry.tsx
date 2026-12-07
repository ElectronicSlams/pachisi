"use client";

import { AccountSetupScreen, SignInCodeScreen, SignInMethodsScreen, WelcomeScreen, type SignInProviderId } from "../../kit/compositions";
import { APP_GAME_NAMES, SIGN_IN_COPY } from "../../kit/copy";
import { defineScreen } from "../../kit/screens";
import type { AppDate, AppVisibility } from "../../kit/types";
import { ChessBoard } from "../board";
import { moveLabel } from "../copy";
import { ChessOptionalField } from "../parts";
import { noAction, type ChessActionHandler, type ChessBoardState } from "../shared";

/* Before sign-in: the welcome, the sign-in methods, the code steps and the one setup page. All four are the kit's
   shared screens; chess supplies the board and the facts under it. */

const GAME = APP_GAME_NAMES.chess;

export type ChessWelcomeProps = {
  /** A real position from a finished game: the move and who played it. Never the model's words. */
  readonly featured: { readonly board: ChessBoardState; readonly ply: number; readonly san: string; readonly speaker: string; readonly date: AppDate };
  readonly offline?: boolean;
  readonly onAction?: ChessActionHandler;
};

export function ChessWelcome({ featured, offline = false, onAction = noAction }: ChessWelcomeProps) {
  const label = moveLabel(featured.ply, featured.san);
  return (
    <WelcomeScreen
      className="app-chess"
      gameName={GAME}
      offline={offline}
      surface={<ChessBoard placement={featured.board.placement} last={featured.board.last} check={featured.board.check} coordinates={false} labelSquares={false} label={`Chess board after ${label}`} />}
      facts={{ primary: label, secondary: featured.speaker, date: featured.date }}
      onPlay={() => onAction({ type: "play" })}
      onHaveAccount={() => onAction({ type: "have-account" })}
    />
  );
}

export type ChessSignInProps = {
  /** Apple sign-in is offered on iPhone only. */
  readonly platform: "ios" | "android";
  readonly email: string;
  readonly error?: "email" | "too-many" | "provider" | null;
  /** Which provider failed, for the provider error. */
  readonly provider?: "Google" | "GitHub" | "Apple";
  readonly busy?: boolean;
  readonly onAction?: ChessActionHandler;
};

export function ChessSignIn({ platform, email, error = null, provider = "Google", busy = false, onAction = noAction }: ChessSignInProps) {
  const providers: readonly SignInProviderId[] = platform === "ios" ? ["apple", "google", "github"] : ["google", "github"];
  return (
    <SignInMethodsScreen
      className="app-chess"
      providers={providers}
      email={email}
      error={error}
      failedProvider={provider}
      busy={busy}
      onEmailChange={(value) => onAction({ type: "send-code", value })}
      onSendCode={() => onAction({ type: "send-code" })}
      onProvider={(value) => onAction({ type: "provider", value })}
      onBack={() => onAction({ type: "back" })}
    />
  );
}

export type ChessCodeProps = {
  readonly mode: "email" | "authenticator";
  readonly code: string;
  /** The address the code went to. */
  readonly email?: string;
  readonly error?: boolean | "too-many";
  /** Seconds until another email code can be sent. */
  readonly resendIn?: number;
  readonly busy?: boolean;
  readonly onAction?: ChessActionHandler;
};

export function ChessCode({ mode, code, email, error = false, resendIn = 0, busy = false, onAction = noAction }: ChessCodeProps) {
  return (
    <SignInCodeScreen
      className="app-chess"
      mode={mode}
      code={code}
      email={email}
      error={error}
      resendIn={resendIn}
      busy={busy}
      onCodeChange={(value) => onAction({ type: "send-code", value })}
      onResend={() => onAction({ type: "resend-code" })}
      onDifferentEmail={() => onAction({ type: "different-email" })}
      onRecoveryCode={() => onAction({ type: "recovery-code" })}
      onBack={() => onAction({ type: "back" })}
    />
  );
}

export type ChessSetupProps = {
  readonly handle: string;
  /** Never preset: the default is a privacy decision. */
  readonly visibility: AppVisibility | null;
  readonly bio?: string;
  readonly location?: string;
  /** Set only after the person tried to go on without choosing. */
  readonly visibilityError?: boolean;
  readonly handleError?: string | null;
  readonly busy?: boolean;
  readonly onAction?: ChessActionHandler;
};

export function ChessSetup({ handle, visibility, bio = "", location = "", visibilityError = false, handleError = null, busy = false, onAction = noAction }: ChessSetupProps) {
  return (
    <AccountSetupScreen
      className="app-chess"
      handle={handle}
      handleError={handleError}
      visibility={visibility}
      visibilityError={visibilityError}
      busy={busy}
      onHandleChange={(value) => onAction({ type: "shuffle-name", value })}
      onShuffle={() => onAction({ type: "shuffle-name" })}
      onVisibilityChange={(value) => onAction({ type: "change-visibility", value })}
      onSave={() => onAction({ type: "save-setup" })}
      extra={(
        <>
          <ChessOptionalField label={SIGN_IN_COPY.bioLabel} optionalLabel={SIGN_IN_COPY.optional} value={bio} onChange={(value) => onAction({ type: "setting", value })} />
          <ChessOptionalField label={SIGN_IN_COPY.locationLabel} optionalLabel={SIGN_IN_COPY.optional} value={location} onChange={(value) => onAction({ type: "setting", value })} />
        </>
      )}
    />
  );
}

export const welcomeScreen = defineScreen<ChessWelcomeProps>({ id: "welcome", name: "Welcome, signed out", group: "entry", render: (props) => <ChessWelcome {...props} /> });
export const signInScreen = defineScreen<ChessSignInProps>({ id: "sign-in", name: "Sign-in methods", group: "sign-in", render: (props) => <ChessSignIn {...props} /> });
export const codeScreen = defineScreen<ChessCodeProps>({ id: "sign-in-code", name: "Sign-in code", group: "sign-in", render: (props) => <ChessCode {...props} /> });
export const setupScreen = defineScreen<ChessSetupProps>({ id: "setup", name: "New account setup", group: "sign-in", render: (props) => <ChessSetup {...props} /> });
