"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReplayEntry } from "./types";

/**
 * Synthetic pacing. Each step waits `baseMs` plus reading time for the reasoning on screen
 * (`perCharMs` a character, capped at `maxMs`), divided by speed. It is never presented as how
 * long a model took. A function gives full control.
 */
export type ReplayPace =
  | { readonly baseMs?: number; readonly perCharMs?: number; readonly maxMs?: number }
  | ((current: ReplayEntry | undefined, speed: number) => number);

export const DEFAULT_REPLAY_PACE = { baseMs: 1400, perCharMs: 38, maxMs: 9000 } as const;

export function replayDelay(pace: ReplayPace | undefined, current: ReplayEntry | undefined, speed: number): number {
  if (typeof pace === "function") return Math.max(0, pace(current, speed));
  const base = pace?.baseMs ?? DEFAULT_REPLAY_PACE.baseMs;
  const perChar = pace?.perCharMs ?? DEFAULT_REPLAY_PACE.perCharMs;
  const max = pace?.maxMs ?? DEFAULT_REPLAY_PACE.maxMs;
  const length = current?.reasoning?.length ?? 0;
  return Math.min(max, base + length * perChar) / (speed > 0 ? speed : 1);
}

function useControllable<T>(value: T | undefined, fallback: T, onChange: ((next: T) => void) | undefined): readonly [T, (next: T) => void] {
  const [inner, setInner] = useState<T>(fallback);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const set = useCallback((next: T) => {
    if (!controlled) setInner(next);
    onChange?.(next);
  }, [controlled, onChange]);
  return [current, set] as const;
}

export type ReplayStateOptions = {
  readonly entries: readonly ReplayEntry[];
  /** Controlled step. Leave undefined for internal state. */
  readonly step?: number;
  readonly defaultStep?: number;
  readonly onStepChange?: (step: number) => void;
  /** Controlled playing flag. A replay always opens paused unless the host says otherwise. */
  readonly playing?: boolean;
  readonly onPlayingChange?: (playing: boolean) => void;
  readonly speed?: number;
  readonly defaultSpeed?: number;
  readonly onSpeedChange?: (speed: number) => void;
  readonly pace?: ReplayPace;
  /** Holds playback (hidden tab, off-screen, loading). */
  readonly suspended?: boolean;
};

export type ReplayState = {
  readonly step: number;
  readonly stepCount: number;
  readonly playing: boolean;
  readonly speed: number;
  /** True when the current step was reached by playback rather than by the reader. */
  readonly advancedByPlayback: boolean;
  /** Any manual step pauses playback. */
  readonly goTo: (step: number) => void;
  readonly togglePlay: () => void;
  readonly setPlaying: (playing: boolean) => void;
  readonly setSpeed: (speed: number) => void;
};

/** Replay state that works uncontrolled (internal step and playing) or controlled (`step`, `onStepChange`). */
export function useReplayState(options: ReplayStateOptions): ReplayState {
  const stepCount = options.entries.length;
  const clamp = (value: number) => Math.max(0, Math.min(stepCount, Number.isFinite(value) ? Math.trunc(value) : 0));
  const [rawStep, setStepValue] = useControllable(options.step, clamp(options.defaultStep ?? 0), options.onStepChange);
  const [playing, setPlayingValue] = useControllable(options.playing, false, options.onPlayingChange);
  const [speed, setSpeed] = useControllable(options.speed, options.defaultSpeed ?? 1, options.onSpeedChange);
  const [advancedByPlayback, setAdvanced] = useState(false);
  const step = clamp(rawStep);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const goTo = useCallback((next: number) => {
    setAdvanced(false);
    setPlayingValue(false);
    setStepValue(Math.max(0, Math.min(stepCount, next)));
  }, [setPlayingValue, setStepValue, stepCount]);

  const togglePlay = useCallback(() => {
    if (playing) { setPlayingValue(false); return; }
    if (step >= stepCount) { setAdvanced(false); setStepValue(0); }
    setPlayingValue(true);
  }, [playing, setPlayingValue, setStepValue, step, stepCount]);

  // Pace and entries are read through a ref so an inline pace object does not restart the timer on every render.
  const latest = useRef({ pace: options.pace, entries: options.entries, setStepValue, setPlayingValue });
  latest.current = { pace: options.pace, entries: options.entries, setStepValue, setPlayingValue };
  const suspended = options.suspended === true;
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!playing || suspended) return;
    if (step >= stepCount) { latest.current.setPlayingValue(false); return; }
    const { pace, entries } = latest.current;
    timer.current = setTimeout(() => {
      setAdvanced(true);
      latest.current.setStepValue(step + 1);
    }, replayDelay(pace, step > 0 ? entries[step - 1] : undefined, speed));
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [playing, speed, step, stepCount, suspended]);

  return { step, stepCount, playing, speed, advancedByPlayback, goTo, togglePlay, setPlaying: setPlayingValue, setSpeed };
}
