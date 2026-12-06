"use client";
import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";

/** Next index for list keys: arrows wrap, Home and End jump. Returns null for any other key. */
export function nextIndexForKey(key: string, current: number, count: number, axis: "vertical" | "both" = "both"): number | null {
  if (count <= 0) return null;
  const forward = axis === "vertical" ? key === "ArrowDown" : key === "ArrowDown" || key === "ArrowRight";
  const back = axis === "vertical" ? key === "ArrowUp" : key === "ArrowUp" || key === "ArrowLeft";
  if (forward) return (current + 1) % count;
  if (back) return (current - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}

/** Active-descendant list navigation for listboxes (ModelPicker, GamePicker). */
export function useListboxNavigation(count: number, initial: number) {
  const [rawActive, setActive] = useState(Math.max(0, initial));
  const active = count === 0 ? -1 : Math.min(rawActive, count - 1);
  function onKeyDown(event: KeyboardEvent, choose: (index: number) => void, close?: () => void) {
    const next = nextIndexForKey(event.key, active, count, "vertical");
    if (next !== null) {
      event.preventDefault();
      setActive(next);
      return;
    }
    if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      choose(active);
      return;
    }
    if (event.key === "Escape" && close) {
      event.preventDefault();
      close();
    }
  }
  return { active, setActive, onKeyDown };
}

/** Roving tabindex for radio groups and item rows: arrows move focus, optionally selecting. */
export function useRovingFocus(count: number) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  function onKeyDown(event: KeyboardEvent, current: number, onMove?: (index: number) => void) {
    const next = nextIndexForKey(event.key, current, count);
    if (next === null) return;
    event.preventDefault();
    refs.current[next]?.focus();
    onMove?.(next);
  }
  function register(index: number) {
    return (element: HTMLButtonElement | null) => {
      refs.current[index] = element;
    };
  }
  return { onKeyDown, register };
}
