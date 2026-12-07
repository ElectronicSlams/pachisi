"use client";

import { useId, type ChangeEvent } from "react";
import { AccountSetupScreen, SignInCodeScreen, SignInMethodsScreen, WelcomeScreen, type SignInProviderId } from "../../kit/compositions";
import { APP_GAME_NAMES, SIGN_IN_COPY } from "../../kit/copy";
import { defineScreen } from "../../kit/screens";
import type { AppDate, AppVisibility } from "../../kit/types";
import { GoBoard } from "../board";
import { moveText } from "../copy";
import type { GoMove } from "../rules";
import { lastPoint, noAction, type GoActionHandler, type GoBoardState } from "../shared";

/* Before sign-in: the welcome, the sign-in methods, the code steps and the one setup page, all kit compositions. */

const GAME = APP_GAME_NAMES.go;

export type GoWelcomeProps = {
  /** A real position from a finished game: the board, the move that led to it, who played it and when. No words. */
  readonly featured: { readonly board: GoBoardState; readonly ply: number; readonly move: GoMove; readonly player: string; readonly date: AppDate };
  readonly offline?: boolean;
  readonly onAction?: GoActionHandler;
};

export function GoWelcome({ featured, offline = false, onAction = noAction }: GoWelcomeProps) {
  return (
    <WelcomeScreen
      className="app-go"
      gameName={GAME}
      offline={offline}
      onPlay={() => onAction({ type: "play" })}
      onHaveAccount={() => onAction({ type: "have-account" })}
      surface={<GoBoard board={featured.board.board} last={lastPoint(featured.board)} coordinates labelPoints={false} label={`Go board after move ${featured.ply}, ${moveText(featured.move)}`} />}
      facts={{ primary: `${featured.ply} ${moveText(featured.move)}`, secondary: featured.player, date: featured.date }}
    />
  );
}

export type GoSignInProps = {
  /** Apple sign-in is offered on iPhone only. */
  readonly platform: "ios" | "android";
  readonly email: string;
  readonly error?: "email" | "too-many" | "provider" | null;
  /** Which provider failed, for the provider error. */
  readonly provider?: "Google" | "GitHub" | "Apple";
  readonly busy?: boolean;
  readonly onAction?: GoActionHandler;
};

export function GoSignIn({ platform, email, error = null, provider = "Google", busy = false, onAction = noAction }: GoSignInProps) {
  const providers: readonly SignInProviderId[] = platform === "ios" ? ["apple", "google", "github"] : ["google", "github"];
  return (
    <SignInMethodsScreen
      className="app-go"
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

export type GoCodeProps = {
  readonly mode: "email" | "authenticator";
  readonly code: string;
  /** The address the code went to. */
  readonly email?: string;
  readonly error?: boolean | "too-many";
  /** Seconds until another email code can be sent. */
  readonly resendIn?: number;
  readonly busy?: boolean;
  readonly onAction?: GoActionHandler;
};

export function GoCode({ mode, code, email, error = false, resendIn = 0, busy = false, onAction = noAction }: GoCodeProps) {
  return (
    <SignInCodeScreen
      className="app-go"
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

/** An optional text field for the setup page (bio, location). The kit has no plain field yet; built on its classes. */
function OptionalField({ label, value, onChange }: { readonly label: string; readonly value: string; readonly onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div className="app-form">
      <label className="app-label" htmlFor={id}>{label} <span className="app-go-optional">{SIGN_IN_COPY.optional}</span></label>
      <input id={id} className="app-input" type="text" value={value} autoCapitalize="sentences" onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)} />
    </div>
  );
}

export type GoSetupProps = {
  readonly handle: string;
  /** Never preset: the default is a privacy decision. */
  readonly visibility: AppVisibility | null;
  readonly bio?: string;
  readonly location?: string;
  /** Set only after the person tried to go on without choosing. */
  readonly visibilityError?: boolean;
  readonly handleError?: string | null;
  readonly busy?: boolean;
  readonly onAction?: GoActionHandler;
};

export function GoSetup({ handle, visibility, bio = "", location = "", visibilityError = false, handleError = null, busy = false, onAction = noAction }: GoSetupProps) {
  return (
    <AccountSetupScreen
      className="app-go"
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
          <OptionalField label={SIGN_IN_COPY.bioLabel} value={bio} onChange={(value) => onAction({ type: "setting", value })} />
          <OptionalField label={SIGN_IN_COPY.locationLabel} value={location} onChange={(value) => onAction({ type: "setting", value })} />
        </>
      )}
    />
  );
}

export const welcomeScreen = defineScreen<GoWelcomeProps>({ id: "welcome", name: "Welcome, signed out", group: "entry", render: (props) => <GoWelcome {...props} /> });
export const signInScreen = defineScreen<GoSignInProps>({ id: "sign-in", name: "Sign-in methods", group: "sign-in", render: (props) => <GoSignIn {...props} /> });
export const codeScreen = defineScreen<GoCodeProps>({ id: "sign-in-code", name: "Sign-in code", group: "sign-in", render: (props) => <GoCode {...props} /> });
export const setupScreen = defineScreen<GoSetupProps>({ id: "setup", name: "New account setup", group: "sign-in", render: (props) => <GoSetup {...props} /> });
