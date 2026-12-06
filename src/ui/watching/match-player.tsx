"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Anchor } from "../anchor";
import { Button } from "../button";
import { MoveLabel, moveLabelText } from "./move-label";
import { MoveList } from "./move-list";
import { ParticipantPlate, SideMarkGlyph } from "./participant-plate";
import { ReasoningTranscript } from "./reasoning-transcript";
import { handleReplayKey, reasoningGaps, ReplayTransport } from "./replay-transport";
import { ResultStatement, resultSentence, type MatchResult } from "./result-statement";
import { participantLabel, type ParticipantResult, type PlateFigure, type ReplayEntry, type WatchParticipant } from "./types";
import { replayDelay, useReplayState, type ReplayPace } from "./use-replay-state";

export type MatchPlayerStatus = "ready" | "loading" | "failed" | "unpublished";

/** What the board slot receives when it is a render prop. */
export type MatchPlayerBoardContext = {
  readonly step: number;
  /** The move that produced this position, or undefined at the start. */
  readonly entry: ReplayEntry | undefined;
  readonly final: boolean;
};

export type MatchPlayerProps = {
  /** "full" is the match viewer stage; "compact" is the home player (reasoning typed beside each move, result withheld until reached). */
  readonly variant?: "full" | "compact";
  readonly participants: readonly WatchParticipant[];
  /** Public moves in order; entry n is step n. */
  readonly entries: readonly ReplayEntry[];
  /** The game's own board, owned by the boards area. A render prop receives the current step. */
  readonly board?: ReactNode | ((context: MatchPlayerBoardContext) => ReactNode);
  readonly gameName: string;
  readonly gameHref?: string;
  /** "Played" date, already formatted by the host (or a StadiumDate node). */
  readonly played?: ReactNode;
  /** Link for the "Play <Game>" button. No button without it. */
  readonly playHref?: string;
  /** The full match page (compact) and the step-link base. */
  readonly matchHref?: string;
  /** Link to the full match at a step. */
  readonly stepHref?: (step: number) => string;
  /** The recorded result. Shown only once the final step is reached. */
  readonly result?: MatchResult;
  /** One more line under the result in the compact form. */
  readonly resultNote?: string;
  readonly resultFigures?: readonly PlateFigure[];
  /** Per-participant results, shown on the plates only at the final step. */
  readonly participantResults?: readonly (ParticipantResult | undefined)[];
  /** Figures per participant read from the public state of a step. */
  readonly plateFigures?: (step: number) => readonly (readonly PlateFigure[] | undefined)[];
  /** "split" puts the second participant above the board and the first below (grid boards, two seats). */
  readonly platesLayout?: "top" | "split";
  /** Wider board column for tables (Hold'em, backgammon, battleship). */
  readonly stageWidth?: "standard" | "wide";
  /** Off on the play page before a person's own game: moves only, no reasoning. */
  readonly showReasoning?: boolean;
  /** What the game never shows (hands, hole cards). */
  readonly hiddenNote?: string;
  /** Text for the starting position. */
  readonly intro?: string;
  /** Compact form showing part of a match: moves before it, the whole match length, and the bar text ("Showing moves 34 to 43 of 43"). */
  readonly excerpt?: { readonly offset: number; readonly matchLength: number; readonly label?: string };
  readonly status?: MatchPlayerStatus;
  readonly onRetry?: () => void;
  /** Accessible name of the replay region. */
  readonly label?: string;
  /** Show the lanes transcript under the full stage. */
  readonly showTranscript?: boolean;
  /** A step to mark as "linked" on the track. */
  readonly linkedStep?: number | null;
  /** Controlled step; leave undefined for internal state. */
  readonly step?: number;
  readonly defaultStep?: number;
  readonly onStepChange?: (step: number) => void;
  /** Controlled playing flag. The replay opens paused. */
  readonly playing?: boolean;
  readonly onPlayingChange?: (playing: boolean) => void;
  readonly speed?: number;
  readonly defaultSpeed?: number;
  readonly onSpeedChange?: (speed: number) => void;
  readonly speeds?: readonly number[];
  /** Synthetic pacing; never presented as how long a model took. */
  readonly pace?: ReplayPace;
  readonly className?: string;
};

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const update = () => setReduced(query.matches);
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  return reduced;
}

/** True while the element is off-screen or the tab is hidden: anything moving pauses. */
function useOutOfView(element: HTMLElement | null): boolean {
  const [offscreen, setOffscreen] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (typeof document === "undefined") return;
    const update = () => setHidden(document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  useEffect(() => {
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((records) => setOffscreen(!(records[0]?.isIntersecting ?? true)), { threshold: 0.2 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return offscreen || hidden;
}

function uniqueNames(participants: readonly WatchParticipant[]): string[] {
  const names: string[] = [];
  for (const participant of participants) if (!names.includes(participant.name)) names.push(participant.name);
  return names;
}

const DEAD_BOARD: Record<Exclude<MatchPlayerStatus, "ready">, { readonly title: string; readonly text: string }> = {
  loading: { title: "Preparing the replay", text: "The moves are loading. The board follows." },
  failed: { title: "The replay could not load", text: "Check your connection and try again. The match itself is fine: only the moves failed to arrive." },
  unpublished: { title: "This replay is not published yet", text: "The match is finished and its result is recorded. The move-by-move replay appears once it has been verified." },
};

const DEAD_NOW: Record<Exclude<MatchPlayerStatus, "ready">, { readonly title: string; readonly text: string }> = {
  loading: { title: "Loading the moves", text: "Each move arrives with the model’s own explanation." },
  failed: { title: "Could not load the replay", text: "The match record loaded; its moves did not. Retry, or open another match." },
  unpublished: { title: "Awaiting publication", text: "Nothing is wrong with this page. The replay for this match has not been published; when it is, it opens here at this address." },
};

/** Plays one finished match step by step on the game's own board, with the move in words and each model's reasoning. */
export function MatchPlayer(props: MatchPlayerProps) {
  const {
    variant = "full",
    participants,
    entries,
    board,
    gameName,
    status = "ready",
    showReasoning = true,
    className = "",
  } = props;
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const outOfView = useOutOfView(root);
  const replay = useReplayState({
    entries,
    step: props.step,
    defaultStep: props.defaultStep,
    onStepChange: props.onStepChange,
    playing: props.playing,
    onPlayingChange: props.onPlayingChange,
    speed: props.speed,
    defaultSpeed: props.defaultSpeed,
    onSpeedChange: props.onSpeedChange,
    pace: props.pace,
    suspended: outOfView || status !== "ready",
  });
  const { step, stepCount, playing, speed } = replay;
  const entry = step > 0 ? entries[step - 1] : undefined;
  const final = stepCount > 0 && step === stepCount;
  const dead = status !== "ready";

  // Compact form types the reasoning beside each move while playing; a manual step shows it whole.
  const reasoning = showReasoning ? entry?.reasoning ?? null : null;
  const [typed, setTyped] = useState<{ readonly step: number; readonly chars: number } | null>(null);
  const typing = variant === "compact" && playing && replay.advancedByPlayback && !reduced && reasoning != null;
  const latestDelay = useRef(0);
  latestDelay.current = replayDelay(props.pace, entry, speed);
  useEffect(() => {
    if (!typing || !reasoning) { setTyped(null); return; }
    setTyped({ step, chars: 0 });
    const perTick = Math.max(2 * speed, reasoning.length / Math.max(1, (latestDelay.current * 0.7) / 50));
    const id = setInterval(() => {
      setTyped((value) => {
        if (!value || value.step !== step) return value;
        const chars = Math.min(reasoning.length, value.chars + perTick);
        if (chars >= reasoning.length) clearInterval(id);
        return { step, chars };
      });
    }, 50);
    return () => clearInterval(id);
  }, [typing, reasoning, step, speed]);
  const shownChars = typing && typed && typed.step === step ? Math.floor(typed.chars) : reasoning?.length ?? 0;
  const typedComplete = !reasoning || shownChars >= reasoning.length;

  const actor = entry ? participants[entry.actor] : undefined;
  const actorLabel = actor ? participantLabel(actor, participants) : "";
  const covered = entries.filter((item) => item.reasoning).length;
  const regionLabel = props.label ?? `Replay of a ${gameName} match`;
  const playDisabled = reduced && variant === "full";
  const onKeyDown = (event: Parameters<typeof handleReplayKey>[0]) => {
    if (dead) return;
    handleReplayKey(event, { step, stepCount, onStep: replay.goTo, onPlayToggle: playDisabled ? undefined : replay.togglePlay });
  };
  const boardNode = typeof board === "function" ? board({ step, entry, final }) : board;
  const figuresAt = props.plateFigures ? props.plateFigures(step) : [];

  const offset = props.excerpt?.offset ?? 0;
  const matchLength = props.excerpt?.matchLength ?? stepCount;
  const resultShown = final && (variant === "full" || typedComplete);

  const caption = dead ? "" : step === 0
    ? `${variant === "compact" && offset > 0 ? `After move ${offset} of ${matchLength}` : "Start"}.`
    : `Move ${offset + step} of ${matchLength}. ${actorLabel}${actor ? `, ${actor.sideName}` : ""}: ${entry ? moveLabelText(entry, step) : ""}.${resultShown && props.result ? ` ${resultSentence(props.result)}` : ""}`;

  const plate = (index: number, compact: boolean) => {
    const participant = participants[index];
    if (!participant) return null;
    const result = resultShown ? props.participantResults?.[index] : undefined;
    const nextActor = !final ? entries[step]?.actor : undefined;
    const note = compact ? (resultShown && result === "won" ? "won" : nextActor === index ? "to move" : undefined) : undefined;
    return (
      <ParticipantPlate
        figures={compact ? undefined : figuresAt[index]}
        key={`${participant.key}-${index}`}
        label={participantLabel(participant, participants)}
        note={note}
        participant={participant}
        result={compact ? undefined : result}
        variant={compact ? "compact" : "line"}
      />
    );
  };

  if (variant === "compact") {
    const earlier = entries.slice(Math.max(0, step - 3), Math.max(0, step - 1));
    const fullHref = step > 0 && props.stepHref ? props.stepHref(offset + step) : props.matchHref;
    const pair = participants.length > 2 ? uniqueNames(participants).join(" and ") : participants.map((participant) => participant.name).join(" v ");
    return (
      <section aria-label={`${regionLabel}. Left and right arrows step, space plays or pauses.`} className={`ui-match-player ui-match-player--compact ${className}`.trim()} onKeyDown={onKeyDown} ref={setRoot} tabIndex={0}>
        <header className="ui-match-player__bar">
          <span>
            {props.gameHref ? <Anchor className="ui-match-player__game" href={props.gameHref}>{gameName}</Anchor> : <span className="ui-match-player__game">{gameName}</span>}
            Replay of a finished match.{props.played != null ? <> Played {props.played}.</> : null}
          </span>
          {props.excerpt?.label ? <span>{props.excerpt.label}</span> : null}
        </header>
        {status === "failed" ? (
          <div className="ui-match-player__fail" role="alert">
            <h2>This replay did not load.</h2>
            <p>The match itself is fine: {gameName}, {pair}{props.played != null ? <>, played {props.played}</> : null}. You can try again here or open it on its own page.</p>
            <div className="ui-match-player__links">
              {props.onRetry ? <Button onClick={props.onRetry} type="button" variant="secondary">Try again</Button> : null}
              {props.matchHref ? <Anchor className="ui-match-player__link" href={props.matchHref}>Open the full match</Anchor> : null}
            </div>
          </div>
        ) : status !== "ready" ? (
          <div className="ui-match-player__grid">
            <div className="ui-match-player__stage-col">
              <div className="ui-match-player__seats"><span>{pair}</span></div>
              <div className="ui-match-player__wait" role="status"><span aria-hidden="true" className="ui-match-player__spin" /><span>{status === "loading" ? "Loading the moves of this match." : DEAD_BOARD.unpublished.title}</span></div>
            </div>
            <div className="ui-match-player__side">
              <div className="ui-match-player__move"><p className="ui-match-player__none">{status === "loading" ? "The match is finished and published. Its moves and the models’ explanations are on their way." : DEAD_BOARD.unpublished.text}</p></div>
              {props.matchHref ? <div className="ui-match-player__links"><Anchor className="ui-match-player__link" href={props.matchHref}>Open the full match</Anchor></div> : null}
            </div>
          </div>
        ) : (
          <div className="ui-match-player__grid">
            <div className="ui-match-player__stage-col">
              <div className="ui-match-player__seats">{participants.map((_, index) => plate(index, true))}</div>
              {boardNode}
            </div>
            <div className="ui-match-player__side">
              <ol aria-label="Earlier moves" className="ui-match-player__earlier">
                {earlier.map((item) => {
                  const who = participants[item.actor];
                  return (
                    <li key={item.step}>
                      <span className="ui-match-player__earlier-head"><span className="mono">{offset + item.step}</span> {who ? participantLabel(who, participants) : ""}: {moveLabelText(item, step)}.</span>
                      {showReasoning ? ` ${item.reasoning ?? "No reasoning recorded."}` : null}
                    </li>
                  );
                })}
              </ol>
              <div className="ui-match-player__move">
                {step === 0 || !entry ? (
                  <>
                    <div className="ui-match-player__move-head"><span>{offset > 0 ? `After move ${offset} of ${matchLength}` : "Before the first move"}</span></div>
                    <p className="ui-match-player__move-label">{props.intro ?? `${participants.map((participant) => participant.name).slice(0, 2).join(" and ")}. Press play to watch.`}</p>
                  </>
                ) : (
                  <>
                    <div className="ui-match-player__move-head"><span className="mono">{offset + step}</span><span className="ui-match-player__who">{actorLabel}</span><span>{actor?.sideName}</span></div>
                    <p className="ui-match-player__move-label"><MoveLabel currentStep={step} entry={entry} /></p>
                    {showReasoning && reasoning ? (
                      <>
                        <p aria-hidden="true" className="ui-match-player__why">{reasoning.slice(0, shownChars)}{!typedComplete ? <span className="ui-match-player__caret" /> : null}</p>
                        <p className="ui-match-player__by">{actor?.name}’s own explanation of this move, as recorded.</p>
                      </>
                    ) : null}
                    {showReasoning && !reasoning ? <p className="ui-match-player__none">No reasoning was recorded for this move.</p> : null}
                  </>
                )}
                {resultShown && props.result ? (
                  <div className="ui-match-player__result">
                    <p className="ui-match-player__result-text"><ResultStatement result={props.result} variant="inline" /></p>
                    {props.resultNote ? <p className="ui-match-player__result-note">{props.resultNote}</p> : null}
                  </div>
                ) : null}
              </div>
              <p aria-live="polite" className="sr-only">{caption}{showReasoning && reasoning && !playing ? ` ${reasoning}` : ""}</p>
              <ReplayTransport
                keyboard={false}
                matchLength={matchLength}
                onPlayToggle={replay.togglePlay}
                onSpeedChange={replay.setSpeed}
                onStep={replay.goTo}
                playing={playing}
                speed={speed}
                speeds={props.speeds}
                step={step}
                stepCount={stepCount}
                stepOffset={offset}
                variant="compact"
              />
              <div className="ui-match-player__links">
                {props.playHref ? <Button href={props.playHref} variant={resultShown ? "primary" : "secondary"}>Play {gameName}</Button> : null}
                {fullHref ? <Anchor className="ui-match-player__link" href={fullHref}>{step > 0 ? "Open the full match at this move" : "Open the full match"}</Anchor> : null}
              </div>
            </div>
          </div>
        )}
      </section>
    );
  }

  const split = props.platesLayout === "split" && participants.length === 2;
  const topPlates = split ? [1] : participants.map((_, index) => index);
  const long = (reasoning?.length ?? 0) > 900;
  const noReasonWhy = entry?.reconstructed
    ? `This move was carried over from an earlier run of the same game, which kept no reasoning.${(() => { const firstRecorded = entries.find((item) => !item.reconstructed); return firstRecorded ? ` Reasoning starts at move ${firstRecorded.step}.` : ""; })()}`
    : covered === 0
      ? "This match was played without recorded reasoning. Nothing is missing from the page."
      : "The model returned a move without an explanation.";
  const intro = props.intro ?? (participants.length === 2 && !participants.some((participant) => participant.team)
    ? `${participants[0]?.name} moves first, as ${participants[0]?.sideName}.${showReasoning ? " Every move comes with the model’s own explanation, shown when the board reaches it." : ""}`
    : showReasoning ? "Every move comes with the model’s own explanation, shown when the table reaches it." : "Step through the moves as they were played.");

  return (
    <div aria-label={regionLabel} className={`ui-match-player ui-match-player--full ${className}`.trim()} onKeyDown={onKeyDown} ref={setRoot} role="region" tabIndex={0}>
      <div className="ui-match-player__stage" data-width={props.stageWidth === "wide" ? "wide" : undefined}>
        <div className="ui-match-player__board-col">
          <div className="ui-match-player__plates" data-seats={participants.length > 2 ? "many" : undefined}>{topPlates.map((index) => plate(index, false))}</div>
          {dead ? (
            <div className="ui-match-player__placeholder">
              <div aria-hidden="true" className="ui-match-player__placeholder-grid" />
              <b>{status === "loading" ? <><span aria-hidden="true" className="ui-match-player__spin" /> </> : null}{DEAD_BOARD[status].title}</b>
              <p>{DEAD_BOARD[status].text}</p>
              {status === "failed" && props.onRetry ? <div><Button onClick={props.onRetry} type="button">Retry replay</Button></div> : null}
            </div>
          ) : boardNode}
          {split ? <div className="ui-match-player__plates">{plate(0, false)}</div> : null}
          {props.hiddenNote && !dead ? (
            <p className="ui-match-player__hidden">
              <svg aria-hidden="true" viewBox="0 0 24 24"><rect height="9" rx="2" width="14" x="5" y="11" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
              <span>{props.hiddenNote}</span>
            </p>
          ) : null}
          <ReplayTransport
            disabled={dead}
            gaps={showReasoning ? reasoningGaps(entries) : []}
            keyboard={false}
            onPlayToggle={replay.togglePlay}
            onSpeedChange={replay.setSpeed}
            onStep={replay.goTo}
            pin={props.linkedStep ?? null}
            playDisabled={playDisabled}
            playing={playing}
            reducedMotionNote={playDisabled}
            speed={speed}
            speeds={props.speeds}
            step={step}
            stepCount={stepCount}
          />
        </div>
        <div className="ui-match-player__now">
          {dead ? (
            <div>
              <h2 className="ui-match-player__now-move ui-match-player__now-move--flush">{DEAD_NOW[status].title}</h2>
              <p className="ui-match-player__why-note">{DEAD_NOW[status].text}</p>
            </div>
          ) : (
            <div>
              <div className="ui-match-player__now-top">
                <span aria-hidden="true" className="ui-match-player__numeral">{step}</span>
                <div className="ui-match-player__now-of">
                  <span>{step === 0 ? `Start · ${stepCount} ${stepCount === 1 ? "move" : "moves"} to come` : `of ${stepCount}${final ? " · final move" : ""}`}</span>
                  {actor ? <span className="ui-match-player__now-who"><SideMarkGlyph mark={actor.mark} /><b>{actorLabel}</b><span className="ui-match-player__muted">{actor.sideName}</span></span> : null}
                </div>
              </div>
              <h2 className="ui-match-player__now-move">{entry ? <MoveLabel currentStep={step} entry={entry} /> : "The starting position"}</h2>
              {step === 0 ? (
                <div className="ui-match-player__reason">
                  <p className="ui-match-player__why-note ui-match-player__why-note--lead">{intro}</p>
                  <div className="ui-match-player__start">
                    <Button disabled={playDisabled || stepCount === 0} icon="play" onClick={replay.togglePlay} type="button">Play from the start</Button>
                    <span>or step with <kbd className="ui-match-player__kbd">→</kbd></span>
                  </div>
                </div>
              ) : null}
              {entry && showReasoning && reasoning ? (
                <div className="ui-match-player__reason">
                  <div className="ui-match-player__by-line">{actor?.name}’s reasoning, as recorded</div>
                  <p className={`ui-match-player__reason-text${long ? " is-long" : ""}`} key={step} tabIndex={long ? 0 : undefined}>{reasoning}</p>
                </div>
              ) : null}
              {entry && showReasoning && !reasoning ? (
                <div className="ui-match-player__reason">
                  <p className="ui-match-player__reason-none">No reasoning was recorded for this move.</p>
                  <p className="ui-match-player__why-note">{noReasonWhy}</p>
                </div>
              ) : null}
              {resultShown ? (
                <ResultStatement className="ui-match-player__result-block" figures={props.resultFigures} result={props.result ?? { kind: "none", parties: participants.map((participant) => ({ name: participant.name })) }}>
                  <Button onClick={() => replay.goTo(0)} type="button" variant="secondary">Watch again from the start</Button>
                  {props.playHref ? <Button href={props.playHref} variant="secondary">Play {gameName}</Button> : null}
                </ResultStatement>
              ) : null}
            </div>
          )}
        </div>
      </div>
      <p aria-live="polite" className="sr-only">{caption}</p>
      {props.showTranscript !== false && !dead ? (
        showReasoning ? (
          <ReasoningTranscript className="ui-match-player__transcript" entries={entries} onSeek={replay.goTo} participants={participants} step={step} />
        ) : (
          <MoveList className="ui-match-player__transcript" entries={entries} onSeek={replay.goTo} participants={participants} step={step} />
        )
      ) : null}
    </div>
  );
}
