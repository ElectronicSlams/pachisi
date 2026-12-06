"use client";
import { useEffect, useId, useRef } from "react";
import { Anchor } from "../anchor";
import { Button } from "../button";
import type { Audience } from "./format";

export type PlayResult =
  | "win"
  | "loss"
  | "draw"
  | "resigned"
  | "timeout-award"
  | "abandoned"
  | "model-unavailable"
  | "team"
  | "table-win"
  | "table-loss";

export type PlaySaveStatus = "pending" | "saved" | "failed";

export type PlayResultPanelProps = {
  readonly result: PlayResult;
  /** The opponent or partner by display name ("the models" at a four-seat table). */
  readonly modelName: string;
  readonly gameName: string;
  /** How it ended, in plain words: "Checkmate on move 4, queen takes on f7." */
  readonly how?: string;
  /** Cooperative score, Hanabi only: "3 of 6". */
  readonly score?: string;
  readonly save: PlaySaveStatus;
  /** The game's real stored audience, stated as text. */
  readonly audience: Audience;
  /** True when the stored audience is the account default. */
  readonly audienceIsDefault?: boolean;
  readonly replayHref?: string;
  readonly onAgain: () => void;
  readonly onChangeModel?: () => void;
  readonly onChangeGame?: () => void;
  readonly onSwitchSide?: () => void;
  readonly onShare?: () => void;
  /** Move focus to the result heading when the panel appears. Default true. */
  readonly focusOnMount?: boolean;
  readonly headingLevel?: 1 | 2;
};

function resultCopy(result: PlayResult, model: string, game: string, score: string): readonly [string, "win" | "loss" | "draw" | "none", string] {
  switch (result) {
    case "win": return ["You won.", "win", `You beat ${model} at ${game}.`];
    case "loss": return ["You lost.", "loss", `${model} won this game of ${game}.`];
    case "draw": return ["A draw.", "draw", `You and ${model} finished level.`];
    case "resigned": return ["You resigned.", "loss", `${model} takes the game.`];
    case "timeout-award": return ["You won on time.", "win", `${model} did not reply within two minutes, so the game was awarded to you.`];
    case "abandoned": return ["Game ended.", "none", `Your game against ${model} was ended before it finished. No winner is recorded.`];
    case "model-unavailable": return ["No result.", "none", `${model} could not finish the game.`];
    case "team": return [`${score}.`, "draw", `You and ${model} scored ${score} together. ${game} has one team and no loser.`];
    case "table-win": return ["You won the table.", "win", `You finished ahead of the three models at ${game}.`];
    case "table-loss": return ["You lost the table.", "loss", `A model finished ahead of you at ${game}.`];
  }
}

const SAVE_TEXT: Record<PlaySaveStatus, string> = {
  saved: "Saved to your profile.",
  pending: "Saving the result…",
  failed: "The game could not be saved.",
};

function audienceText(audience: Audience, isDefault: boolean): string {
  if (audience === "public") return isDefault ? "Anyone can watch this game. It is public, your account default." : "Anyone can watch this game. It is public.";
  if (audience === "followers") return "Only your followers can watch this game.";
  return "Only you can watch this game.";
}

export function PlayResultPanel({
  result,
  modelName,
  gameName,
  how,
  score = "",
  save,
  audience,
  audienceIsDefault = true,
  replayHref,
  onAgain,
  onChangeModel,
  onChangeGame,
  onSwitchSide,
  onShare,
  focusOnMount = true,
  headingLevel = 2,
}: PlayResultPanelProps) {
  const id = useId();
  const sectionRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (focusOnMount) sectionRef.current?.focus();
  }, [focusOnMount]);
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const [word, bar, line] = resultCopy(result, modelName, gameName, score);
  const secondary = [
    onSwitchSide ? { label: "Switch sides", onClick: onSwitchSide } : null,
    onChangeModel ? { label: "Another model", onClick: onChangeModel } : null,
    onChangeGame ? { label: "Another game", onClick: onChangeGame } : null,
  ].filter((action): action is { label: string; onClick: () => void } => action !== null);
  return (
    <section aria-labelledby={`${id}-h`} className="ui-play-result" data-result={result} ref={sectionRef} tabIndex={-1}>
      <div className="ui-play-result__head">
        <Heading className="ui-play-result__word" id={`${id}-h`}>{word}</Heading>
        <div aria-hidden="true" className="ui-play-result__bar" data-outcome={bar} />
        <p className="ui-play-result__line">{line}</p>
        {how ? <p className="ui-playing-sub">{how}</p> : null}
      </div>
      <dl className="ui-playing-facts">
        <dt>Saved</dt>
        <dd data-save={save} role={save === "failed" ? "alert" : undefined}>{SAVE_TEXT[save]}</dd>
        <dt>Who can watch</dt>
        <dd>{audienceText(audience, audienceIsDefault)}</dd>
        {replayHref && save !== "failed" ? (
          <>
            <dt>Replay</dt>
            <dd><Anchor className="ui-playing-text-btn ui-play-result__replay" href={replayHref}>Watch your replay</Anchor></dd>
          </>
        ) : null}
      </dl>
      <div className="ui-play-result__actions">
        <Button className="ui-play-result__again" onClick={onAgain} size="lg" variant="primary">{`Play ${gameName} again`}</Button>
        {secondary.length ? (
          <div className="ui-play-result__changes" data-count={secondary.length}>
            {secondary.map((action) => <Button key={action.label} onClick={action.onClick} variant="secondary">{action.label}</Button>)}
          </div>
        ) : null}
        {onShare && save !== "failed" ? (
          <div className="ui-play-result__share">
            <button className="ui-playing-text-btn" onClick={onShare} type="button">Share this game</button>
            <span className="ui-playing-dim">Sharing a link does not change who can watch.</span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
