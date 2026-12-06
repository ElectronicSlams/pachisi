"use client";
import { Button } from "../button";
import { clockText, durationInWords, thresholdText } from "./format";

export type TurnMoment =
  | "person"
  | "move-sent"
  | "opening"
  | "model-0"
  | "model-10s"
  | "model-30s"
  | "model-120s"
  | "seat"
  | "partner"
  | "confirm"
  | "other-device"
  | "offline"
  | "gone";

export type TurnStatusProps = {
  /** Supplied by the host, which owns the clock and the thresholds' meaning. */
  readonly moment: TurnMoment;
  /** Display name of the acting model (opponent, seat or partner). Never a raw id. */
  readonly modelName: string;
  /** The person's side in the game's own words. */
  readonly youSide?: string;
  /** The model's side in the game's own words. */
  readonly modelSide?: string;
  /** The person's last move in plain words, for example "Pawn to c3". */
  readonly sentMove?: string;
  /** Four-seat games: the acting seat, for example "Seat 3". */
  readonly seatLabel?: string;
  /** Seconds since the model's turn began. Drawn, never announced. */
  readonly elapsedSeconds?: number;
  /** At the limit: true lets the person claim the win; false (four-seat table) offers Resign instead. */
  readonly claimAllowed?: boolean;
  /** Wait thresholds in seconds, drawn as marks on the track. */
  readonly firstThreshold?: number;
  readonly secondThreshold?: number;
  readonly limit?: number;
  readonly onKeepWaiting?: () => void;
  readonly onLeave?: () => void;
  readonly onClaim?: () => void;
  readonly onResign?: () => void;
  readonly onRetry?: () => void;
  readonly onBackToSetup?: () => void;
  readonly headingLevel?: 2 | 3;
};

type Action = { readonly label: string; readonly variant: "primary" | "secondary" | "ghost" | "danger"; readonly onClick?: () => void };
type Copy = { readonly tone: "plain" | "mine" | "warn" | "bad"; readonly heading: string; readonly text: string; readonly timed: boolean; readonly actions: readonly Action[] };

const MODEL_MOMENTS: readonly TurnMoment[] = ["opening", "model-0", "model-10s", "model-30s", "model-120s", "seat", "partner"];

export function TurnStatus({
  moment,
  modelName,
  youSide = "",
  modelSide = "",
  sentMove = "Your move",
  seatLabel = "",
  elapsedSeconds,
  claimAllowed = true,
  firstThreshold = 10,
  secondThreshold = 30,
  limit = 120,
  onKeepWaiting,
  onLeave,
  onClaim,
  onResign,
  onRetry,
  onBackToSetup,
  headingLevel = 2,
}: TurnStatusProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const limitWords = durationInWords(limit);
  const leave: Action = { label: "Leave, the game stays open", variant: "ghost", onClick: onLeave };
  const copy: Copy = (() => {
    switch (moment) {
      case "person": return { tone: "mine", heading: "Your move", text: `${youSide ? `You are ${youSide}. ` : ""}Only legal moves can be played.`, timed: false, actions: [] };
      case "move-sent": return { tone: "plain", heading: "Sending your move", text: `${sentMove} is being confirmed. Nothing else can be played until it is.`, timed: false, actions: [] };
      case "opening": return { tone: "plain", heading: `${modelName} moves first`, text: `${modelSide ? `It plays ${modelSide}. ` : ""}Your turn comes after its opening move.`, timed: true, actions: [] };
      case "model-0": return { tone: "plain", heading: `${modelName} is thinking`, text: `${sentMove} is in. Its reply will appear on the board.`, timed: true, actions: [] };
      case "model-10s": return { tone: "plain", heading: `${modelName} is still thinking`, text: `The server confirms it is working on its move. A reply can take up to ${limitWords}.`, timed: true, actions: [] };
      case "model-30s": return { tone: "warn", heading: "Longer than usual. Keep waiting?", text: `${modelName} has ${limitWords} in all. You can also leave: the game stays open and nothing is lost.`, timed: true, actions: [{ label: "Keep waiting", variant: "secondary", onClick: onKeepWaiting }, leave] };
      case "model-120s": return claimAllowed
        ? { tone: "warn", heading: `${modelName} ran out of time`, text: `Its reply was stopped at the ${limitWords} limit, so this game is yours to claim.`, timed: true, actions: [{ label: "Claim the win", variant: "primary", onClick: onClaim }, leave] }
        : { tone: "warn", heading: `${modelName}’s turn was stopped`, text: `Its reply was stopped at the ${limitWords} limit. A win cannot be claimed at a table of four. Resign to end the game, or leave it open.`, timed: true, actions: [{ label: "Resign", variant: "danger", onClick: onResign }, leave] };
      case "seat": return { tone: "plain", heading: `${seatLabel || "Another seat"} is acting: ${modelName}`, text: "One more seat acts before you.", timed: true, actions: [] };
      case "partner": return { tone: "plain", heading: `Your partner ${modelName} is playing`, text: "You are on the same team. Your turn is next.", timed: true, actions: [] };
      case "confirm": return { tone: "warn", heading: "Your last move needs confirming", text: "The previous move still needs confirmation. Retry the same move before choosing another.", timed: false, actions: [{ label: `Retry ${sentMove}`, variant: "secondary", onClick: onRetry }] };
      case "other-device": return { tone: "plain", heading: "Updated from another device", text: "The match changed on another device. The latest position is now loaded.", timed: false, actions: [] };
      case "offline": return { tone: "warn", heading: "Connection lost", text: "This position may be out of date. Reconnecting. Your game is not affected.", timed: false, actions: [] };
      case "gone": return { tone: "bad", heading: "This game is no longer available", text: "It ended on another device, or was left idle for seven days.", timed: false, actions: [{ label: "Back to setup", variant: "secondary", onClick: onBackToSetup }] };
    }
  })();
  const showTrack = copy.timed && MODEL_MOMENTS.includes(moment) && elapsedSeconds !== undefined;
  const elapsed = Math.max(0, elapsedSeconds ?? 0);
  const percent = (seconds: number) => `${Math.min(100, (seconds / limit) * 100)}%`;
  const actions = copy.actions.filter((action) => action.onClick);
  return (
    <div aria-live="polite" className="ui-turn-status" data-moment={moment} data-tone={copy.tone} role="status">
      <div className="ui-turn-status__top">
        <Heading className="ui-turn-status__heading">{copy.heading}</Heading>
        {showTrack ? <span aria-hidden="true" className="ui-turn-status__clock">{clockText(elapsed)}</span> : null}
      </div>
      <p className="ui-turn-status__text">{copy.text}</p>
      {showTrack ? (
        <div aria-hidden="true" className="ui-turn-status__wait">
          <div className="ui-turn-status__track" />
          <div className="ui-turn-status__fill" style={{ width: percent(elapsed) }} />
          <div className="ui-turn-status__tick" style={{ left: percent(firstThreshold) }}><span>{thresholdText(firstThreshold)}</span></div>
          <div className="ui-turn-status__tick" style={{ left: percent(secondThreshold) }}><span>{thresholdText(secondThreshold)}</span></div>
          <div className="ui-turn-status__tick ui-turn-status__tick--end" style={{ left: "100%" }}><span>{thresholdText(limit)} limit</span></div>
        </div>
      ) : null}
      {actions.length ? (
        <div className="ui-turn-status__actions">
          {actions.map((action) => (
            <Button className={action.variant === "danger" ? "ui-playing-danger" : undefined} key={action.label} onClick={action.onClick} variant={action.variant === "danger" ? "secondary" : action.variant}>{action.label}</Button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
