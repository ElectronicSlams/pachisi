"use client";

import { useId, type ReactNode } from "react";
import type { ModelIdentity } from "../../lib/model-identity";
import { Anchor } from "../anchor";
import { Button } from "../button";

/** Who the person plays and against whom. The component writes the sentence. */
export type PlaySeat =
  | { readonly kind: "side"; readonly side: string; readonly opponent: ModelIdentity }
  | { readonly kind: "order"; readonly order: "first" | "second"; readonly opponent: ModelIdentity }
  | { readonly kind: "team"; readonly partner: ModelIdentity }
  | { readonly kind: "table"; readonly seat: string; readonly others: readonly ModelIdentity[] };

export type PlayGameLink = {
  readonly name: string;
  /** Built by the host, e.g. `/arena/play?game=…&model=…&side=player_1`. */
  readonly href: string;
};

export type PlayActionGameProps = {
  /** Game page: the game is fixed. */
  readonly form: "game";
  readonly gameName: string;
  readonly href: string;
  readonly seat: PlaySeat;
  /** `ready` shows the button; `no-model` and `watch-only` show a statement and no button. */
  readonly status?: "ready" | "no-model" | "watch-only";
  /** Opens the side and model picker. "Change" is drawn only when supplied. */
  readonly onChange?: () => void;
  readonly pickerOpen?: boolean;
  /** The picker (ModelPicker and SidePicker), owned by the playing area. Rendered while `pickerOpen`. */
  readonly picker?: ReactNode;
  /** An ActiveGameNotice for a game already in progress; replaces the button when present. */
  readonly activeGame?: ReactNode;
  readonly className?: string;
};

export type PlayActionModelProps = {
  /** Model page: the model is fixed and the person picks a game. */
  readonly form: "model";
  readonly playable: boolean;
  /** The game the button names. Required when `playable`. */
  readonly defaultGame?: PlayGameLink;
  /** Every other game this model may be played at, each a plain link. */
  readonly otherGames?: readonly PlayGameLink[];
  /** Which games are not offered and why, as one sentence. */
  readonly closedNote?: string;
  /** Overrides the sentence shown when the model is not offered for play. */
  readonly notPlayableNote?: string;
  readonly className?: string;
};

export type PlayActionProps = PlayActionGameProps | PlayActionModelProps;

function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function playSeatSentence(seat: PlaySeat): string {
  switch (seat.kind) {
    case "side":
      return `You play ${seat.side} against ${seat.opponent.name}.`;
    case "order":
      return `You move ${seat.order} against ${seat.opponent.name}.`;
    case "team":
      return `You and ${seat.partner.name} play as one team.`;
    case "table": {
      const others = seat.others.map((model) => model.name);
      if (others.length === 0) return `You take ${seat.seat}.`;
      return `You take ${seat.seat}. ${joinNames(others)} ${others.length === 1 ? "fills the other seat" : "fill the other seats"}.`;
    }
  }
}

export function PlayAction(props: PlayActionProps) {
  return props.form === "model" ? <ModelForm {...props} /> : <GameForm {...props} />;
}

function GameForm({ gameName, href, seat, status = "ready", onChange, pickerOpen = false, picker, activeGame, className = "" }: PlayActionGameProps) {
  const label = `Play ${gameName}`;
  return (
    <div className={`ui-play-action ui-play-action--game ${className}`.trim()} data-status={activeGame ? "resume" : status}>
      {activeGame ? activeGame : status === "no-model" ? (
        <p className="ui-play-action__off"><b>{gameName} cannot be played right now</b>No model is available for this game at the moment. Every published match is still here to watch.</p>
      ) : status === "watch-only" ? (
        <p className="ui-play-action__off"><b>Watch only</b>{gameName} is played here by models. It is not open for people to play.</p>
      ) : (
        <>
          <Button className="ui-play-action__button" href={href} variant="primary" size="lg">{label}</Button>
          <p className="ui-play-action__line">
            {playSeatSentence(seat)}
            {onChange ? (
              <>
                {" "}
                <button className="ui-play-action__change" type="button" aria-expanded={pickerOpen} aria-haspopup="dialog" onClick={onChange}>Change</button>
              </>
            ) : null}
          </p>
          <p className="ui-play-action__note">Sign in when you start your game. Watching needs no account.</p>
          {pickerOpen && picker ? <div className="ui-play-action__picker">{picker}</div> : null}
        </>
      )}
    </div>
  );
}

function ModelForm({ playable, defaultGame, otherGames = [], closedNote, notPlayableNote, className = "" }: PlayActionModelProps) {
  const listId = useId();
  if (!playable || !defaultGame) {
    return (
      <aside className={`ui-play-action ui-play-action--model ${className}`.trim()} aria-label="Play this model" data-status="not-offered">
        <h2 className="ui-play-action__off-heading">Not offered for play now</h2>
        <p className="ui-play-action__closed">{notPlayableNote ?? "It is not in the roster at the moment. Its published matches stay here and stay watchable."}</p>
      </aside>
    );
  }
  return (
    <aside className={`ui-play-action ui-play-action--model ${className}`.trim()} aria-label="Play this model" data-status="ready">
      <p className="ui-play-action__heading">Play this model</p>
      <Button className="ui-play-action__button ui-play-action__button--full" href={defaultGame.href} variant="primary" size="lg">{`Play ${defaultGame.name}`}</Button>
      <p className="ui-play-action__sub">You choose your side on the next page. Sign-in is asked when the game starts.</p>
      {otherGames.length > 0 ? (
        <>
          <p className="ui-play-action__or" id={listId}>Or at another game</p>
          <ul className="ui-play-action__games" aria-labelledby={listId}>
            {otherGames.map((game) => (
              <li key={game.href}><Anchor href={game.href}>{game.name}</Anchor></li>
            ))}
          </ul>
        </>
      ) : null}
      {closedNote ? <p className="ui-play-action__closed">{closedNote}</p> : null}
    </aside>
  );
}
