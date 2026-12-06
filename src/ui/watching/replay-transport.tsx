"use client";

import type { KeyboardEvent as ReactKeyboardEvent } from "react";

export type ReplayKeyApi = {
  readonly step: number;
  readonly stepCount: number;
  readonly onStep: (step: number) => void;
  readonly onPlayToggle?: () => void;
};

/**
 * Replay keys for a viewer region: Left and Right step, Home and End jump, Space plays or pauses.
 * Ignored while typing in a field and when a modifier is held (so Cmd or Ctrl+K and "/" stay free).
 * Space on a focused button or link is left to the browser, which activates it.
 * Returns true when the key was handled.
 */
export function handleReplayKey(event: ReactKeyboardEvent<HTMLElement>, api: ReplayKeyApi): boolean {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return false;
  const target = event.target as HTMLElement | null;
  const tag = target?.tagName ?? "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) return false;
  const clamp = (value: number) => Math.max(0, Math.min(api.stepCount, value));
  let handled = true;
  if (event.key === "ArrowLeft") api.onStep(clamp(api.step - 1));
  else if (event.key === "ArrowRight") api.onStep(clamp(api.step + 1));
  else if (event.key === "Home") api.onStep(0);
  else if (event.key === "End") api.onStep(api.stepCount);
  else if (event.key === " " && tag !== "BUTTON" && tag !== "A" && api.onPlayToggle) api.onPlayToggle();
  else handled = false;
  if (handled) event.preventDefault();
  return handled;
}

/** Contiguous runs of steps (1-based, inclusive) that have no recorded reasoning, for hatching the track. */
export function reasoningGaps(entries: readonly { readonly step: number; readonly reasoning: string | null }[]): readonly (readonly [number, number])[] {
  const gaps: [number, number][] = [];
  for (const entry of entries) {
    if (entry.reasoning) continue;
    const last = gaps[gaps.length - 1];
    if (last && last[1] === entry.step - 1) last[1] = entry.step;
    else gaps.push([entry.step, entry.step]);
  }
  return gaps;
}

export type ReplayTransportProps = {
  /** Number of moves. Step 0 is the starting position, so steps run 0 to stepCount. */
  readonly stepCount: number;
  readonly step: number;
  readonly playing: boolean;
  readonly speed?: number;
  readonly speeds?: readonly number[];
  readonly onStep: (step: number) => void;
  readonly onPlayToggle: () => void;
  readonly onSpeedChange?: (speed: number) => void;
  /** While the replay is loading or failed. */
  readonly disabled?: boolean;
  /** Play is unavailable (reduced motion): the replay never moves by itself. */
  readonly playDisabled?: boolean;
  /** Runs of steps with no reasoning, hatched on the bar. */
  readonly gaps?: readonly (readonly [number, number])[];
  /** A step to mark as "linked". */
  readonly pin?: number | null;
  /** Shows the reduced-motion note under the controls. */
  readonly reducedMotionNote?: boolean;
  /** Handles replay keys on the control group itself. Turn off when a surrounding region already handles them. */
  readonly keyboard?: boolean;
  /** "full" is the match viewer transport; "compact" is the home player's. */
  readonly variant?: "full" | "compact";
  /** Moves before an excerpt starts, so positions read as moves of the whole match. */
  readonly stepOffset?: number;
  /** Length of the whole match when the replay is an excerpt. Defaults to stepCount. */
  readonly matchLength?: number;
  readonly className?: string;
};

function Svg({ d, filled = false }: { readonly d: string; readonly filled?: boolean }) {
  return (
    <svg aria-hidden="true" className="ui-replay-transport__icon" viewBox="0 0 24 24" style={filled ? { fill: "currentColor" } : undefined}>
      <path d={d} />
    </svg>
  );
}

export function replayPositionText(step: number, stepOffset: number, matchLength: number, compact: boolean): string {
  if (step === 0) {
    if (stepOffset > 0) return `After move ${stepOffset} of ${matchLength}`;
    return compact ? "Before the first move" : "Start";
  }
  return `Move ${stepOffset + step} of ${matchLength}`;
}

/** Step, jump, play and pause, speed, position, and go to any move. The track changes with match length. */
export function ReplayTransport({
  stepCount,
  step,
  playing,
  speed = 1,
  speeds = [1, 2, 0.5],
  onStep,
  onPlayToggle,
  onSpeedChange,
  disabled = false,
  playDisabled = false,
  gaps = [],
  pin = null,
  reducedMotionNote = false,
  keyboard = true,
  variant = "full",
  stepOffset = 0,
  matchLength,
  className = "",
}: ReplayTransportProps) {
  const total = Math.max(0, stepCount);
  const current = Math.max(0, Math.min(total, step));
  const length = matchLength ?? stepOffset + total;
  const atStart = current === 0 || disabled;
  const atEnd = current === total || disabled;
  const compact = variant === "compact";
  const go = (value: number) => onStep(Math.max(0, Math.min(total, value)));
  const cycleSpeed = () => {
    if (!onSpeedChange || speeds.length === 0) return;
    const index = speeds.indexOf(speed);
    onSpeedChange(speeds[(index + 1) % speeds.length] ?? speeds[0] ?? 1);
  };
  const playLabel = playing ? "Pause" : current >= total ? (compact && stepOffset > 0 ? "Play again from the first move shown" : "Play again from the start") : "Play";
  const positionText = replayPositionText(current, stepOffset, length, compact);
  const onKeyDown = keyboard ? (event: ReactKeyboardEvent<HTMLElement>) => { handleReplayKey(event, { step: current, stepCount: total, onStep: go, onPlayToggle: disabled || playDisabled ? undefined : onPlayToggle }); } : undefined;
  const speedButton = onSpeedChange ? (
    <button aria-label={`Playback speed ${speed} times. Change speed`} className="ui-replay-transport__speed" disabled={disabled} onClick={cycleSpeed} type="button">{speed}×</button>
  ) : null;
  const buttons = (
    <>
      <button aria-label={compact && stepOffset > 0 ? "Go to the first move shown" : "Go to the start"} className="ui-replay-transport__button" disabled={atStart} onClick={() => go(0)} type="button"><Svg d="M6 5v14M19 6l-9 6 9 6z" /></button>
      <button aria-label="Previous move" className="ui-replay-transport__button" disabled={atStart} onClick={() => go(current - 1)} type="button"><Svg d="M15 5l-7 7 7 7" /></button>
      <button aria-label={playLabel} className="ui-replay-transport__button ui-replay-transport__play" disabled={disabled || playDisabled} onClick={onPlayToggle} type="button">
        {playing ? <Svg d="M8 5v14M16 5v14" /> : <Svg d="M8 5l11 7-11 7z" filled />}
      </button>
      <button aria-label="Next move" className="ui-replay-transport__button" disabled={atEnd} onClick={() => go(current + 1)} type="button"><Svg d="M9 5l7 7-7 7" /></button>
      <button aria-label={compact ? "Go to the last move" : "Go to the final move"} className="ui-replay-transport__button" disabled={atEnd} onClick={() => go(total)} type="button"><Svg d="M18 5v14M5 6l9 6-9 6z" /></button>
    </>
  );

  if (compact) {
    return (
      <div className={`ui-replay-transport ui-replay-transport--compact ${className}`.trim()} onKeyDown={onKeyDown}>
        <div aria-label="Replay controls" className="ui-replay-transport__row" role="group">
          {buttons}
          {speedButton}
        </div>
        <div className="ui-replay-transport__position">
          <span className="mono">{disabled ? "Replay unavailable" : positionText}</span>
          <div aria-hidden="true" className="ui-replay-transport__bars">
            {Array.from({ length: total }, (_, index) => {
              const n = index + 1;
              return <i className={`ui-replay-transport__bar${n < current ? " is-done" : ""}${n === current ? " is-current" : ""}`} key={n} />;
            })}
          </div>
        </div>
      </div>
    );
  }

  const tickMode = total <= 60;
  const pct = total ? (current / total) * 100 : 0;
  const segments: { readonly hatched: boolean; readonly width: number }[] = [];
  if (!tickMode && total > 0) {
    let cursor = 1;
    for (const [from, to] of [...gaps].sort((a, b) => a[0] - b[0])) {
      const start = Math.max(cursor, from);
      const end = Math.min(total, to);
      if (end < start) continue;
      if (start > cursor) segments.push({ hatched: false, width: ((start - cursor) / total) * 100 });
      segments.push({ hatched: true, width: ((end - start + 1) / total) * 100 });
      cursor = end + 1;
    }
    if (cursor <= total) segments.push({ hatched: false, width: ((total - cursor + 1) / total) * 100 });
  }
  const hasGaps = !tickMode && gaps.length > 0 && segments.some((segment) => segment.hatched) && segments.some((segment) => !segment.hatched);

  return (
    <div aria-label="Replay controls" className={`ui-replay-transport ${className}`.trim()} data-mode={tickMode ? "ticks" : "bar"} onKeyDown={onKeyDown} role="group">
      <div className="ui-replay-transport__track">
        {tickMode ? (
          <div aria-hidden="true" className="ui-replay-transport__ticks">
            {Array.from({ length: total + 1 }, (_, index) => (
              <span className={`ui-replay-transport__tick${index < current ? " is-done" : ""}${index === current ? " is-current" : ""}`} key={index}><i /></span>
            ))}
          </div>
        ) : (
          <>
            <div aria-hidden="true" className="ui-replay-transport__rail">
              {segments.map((segment, index) => <span className={segment.hatched ? "ui-replay-transport__gap" : undefined} key={index} style={{ width: `${segment.width}%` }} />)}
            </div>
            <div aria-hidden="true" className="ui-replay-transport__fill" style={{ width: `${pct}%` }} />
            <div aria-hidden="true" className="ui-replay-transport__knob" style={{ left: `${pct}%` }} />
          </>
        )}
        {pin != null && total > 0 ? <span aria-hidden="true" className="ui-replay-transport__pin" style={{ left: `${(Math.max(0, Math.min(total, pin)) / total) * 100}%` }}>linked</span> : null}
        <input
          aria-label="Replay step"
          aria-valuetext={current === 0 ? "Start" : `Move ${current} of ${total}`}
          className="ui-replay-transport__range"
          disabled={disabled}
          max={total}
          min={0}
          onChange={(event) => go(Number.parseInt(event.currentTarget.value, 10))}
          step={1}
          type="range"
          value={current}
        />
        <span aria-hidden="true" className="ui-replay-transport__focus" />
      </div>
      <div className="ui-replay-transport__row">
        {buttons}
        <span className="ui-replay-transport__pos">
          <b>{disabled ? "Replay unavailable" : current === 0 ? "Start" : `Move ${current}`}</b>{" "}
          {!disabled && current > 0 ? <span className="ui-replay-transport__of">of {total}</span> : null}
        </span>
        {speedButton}
      </div>
      {hasGaps ? <div className="ui-replay-transport__legend"><i aria-hidden="true" /><span>Hatched: moves with no recorded reasoning</span></div> : null}
      {reducedMotionNote ? <div className="ui-replay-transport__legend"><span>Reduced motion is on. The replay stays where you put it: step with the arrows; nothing moves by itself.</span></div> : null}
    </div>
  );
}
