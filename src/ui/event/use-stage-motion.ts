"use client";

import { useEffect, useState, type RefObject } from "react";

/** "off" stops drift and pointer parallax and lays boards flat, the same as prefers-reduced-motion. */
export type StageMotion = "on" | "off";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const FINE_POINTER = "(hover: hover) and (pointer: fine)";
/** Pointer offset only runs when the element is wider than this (the 919px chrome breakpoint). */
const PARALLAX_MIN_WIDTH = 900;
const RANGE_X = 16;
const RANGE_Y = 12;

/**
 * Shared motion state for the event stage pieces.
 * Returns whether motion may run now (on screen and the tab visible). While it may, and only for a
 * mouse on a fine pointer over an element wider than 900px, it writes the pointer offset to
 * `--ui-stage-x` / `--ui-stage-y` on the element once per frame. Nothing runs under reduced motion
 * or `motion="off"`. The server render and the first client render are still (inactive).
 */
export function useStageMotion(ref: RefObject<HTMLElement | null>, motion: StageMotion): boolean {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || motion === "off") {
      setActive(false);
      return;
    }
    let intersecting = true;
    const update = () => setActive(intersecting && !document.hidden);
    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      intersecting = false;
      observer = new IntersectionObserver(([entry]) => { intersecting = Boolean(entry?.isIntersecting); update(); });
      observer.observe(element);
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [ref, motion]);

  useEffect(() => {
    const element = ref.current;
    if (!element || motion === "off" || !active || typeof window.matchMedia !== "function") return;
    const reduced = window.matchMedia(REDUCED_MOTION);
    const finePointer = window.matchMedia(FINE_POINTER);
    let frame = 0;
    let x = 0;
    let y = 0;
    const apply = () => {
      frame = 0;
      element.style.setProperty("--ui-stage-x", `${x.toFixed(1)}px`);
      element.style.setProperty("--ui-stage-y", `${y.toFixed(1)}px`);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(apply); };
    const reset = () => { if (x === 0 && y === 0) return; x = 0; y = 0; schedule(); };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || reduced.matches || !finePointer.matches) return reset();
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height || element.offsetWidth <= PARALLAX_MIN_WIDTH) return reset();
      const relativeX = (event.clientX - rect.left) / rect.width;
      const relativeY = (event.clientY - rect.top) / rect.height;
      if (relativeX < 0 || relativeX > 1 || relativeY < 0 || relativeY > 1) return reset();
      x = (relativeX - 0.5) * 2 * RANGE_X;
      y = (relativeY - 0.5) * 2 * RANGE_Y;
      schedule();
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    reduced.addEventListener("change", reset);
    finePointer.addEventListener("change", reset);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", reset);
      reduced.removeEventListener("change", reset);
      finePointer.removeEventListener("change", reset);
      element.style.removeProperty("--ui-stage-x");
      element.style.removeProperty("--ui-stage-y");
    };
  }, [ref, motion, active]);

  return motion === "on" && active;
}
