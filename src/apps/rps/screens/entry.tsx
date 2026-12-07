"use client";
/* Before sign-in: the welcome, the sign-in methods, the code steps and the one account setup page.
   All composed by the kit; this game supplies its name and the welcome's round. */
import { defineScreen } from "../../kit/screens";
import {
  AccountSetupScreen, SignInCodeScreen, SignInMethodsScreen, WelcomeScreen,
  type AccountSetupScreenProps, type SignInCodeScreenProps, type SignInMethodsScreenProps,
} from "../../kit/compositions";
import type { AppDate } from "../../kit/types";
import { RpsPair } from "../components";
import { verdictLine, type RpsPick } from "../rules";
import { RPS_GAME_NAME } from "./common";

/** One real revealed round between two models, for the welcome. Names only beside their own picks; no words. */
export type RpsShowcaseRound = {
  readonly first: { readonly name: string; readonly pick: RpsPick };
  readonly second: { readonly name: string; readonly pick: RpsPick };
  readonly date: AppDate;
};

export function RpsShowcase({ round }: { readonly round: RpsShowcaseRound }) {
  return <RpsPair first={round.first} second={round.second} />;
}

export type RpsWelcomeProps = {
  readonly showcase: RpsShowcaseRound;
  readonly offline?: boolean;
};

export function RpsWelcome({ showcase, offline = false }: RpsWelcomeProps) {
  return (
    <WelcomeScreen
      className="app-rps"
      gameName={RPS_GAME_NAME}
      offline={offline}
      surface={<RpsShowcase round={showcase} />}
      facts={{ primary: verdictLine({ you: showcase.first.pick, model: showcase.second.pick }), secondary: "1 round", date: showcase.date }}
    />
  );
}

export type RpsSignInProps = Omit<SignInMethodsScreenProps, "className">;
export type RpsCodeProps = Omit<SignInCodeScreenProps, "className">;
export type RpsSetupProps = Omit<AccountSetupScreenProps, "className">;

export const welcomeScreen = defineScreen<RpsWelcomeProps>({ id: "welcome", name: "Welcome, signed out", group: "entry", render: (props) => <RpsWelcome {...props} /> });
export const signInScreen = defineScreen<RpsSignInProps>({ id: "sign-in", name: "Sign-in methods", group: "sign-in", render: (props) => <SignInMethodsScreen className="app-rps" {...props} /> });
export const codeScreen = defineScreen<RpsCodeProps>({ id: "sign-in-code", name: "Sign-in code", group: "sign-in", render: (props) => <SignInCodeScreen className="app-rps" {...props} /> });
export const setupScreen = defineScreen<RpsSetupProps>({ id: "setup", name: "New account setup", group: "sign-in", render: (props) => <AccountSetupScreen className="app-rps" {...props} /> });
