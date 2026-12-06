import type { ModelIdentity } from "../../lib/model-identity";
import { providerInitials } from "../../lib/provider-initials";

/** A model as the play page lists it: the shared identity plus an optional family name. */
export type PlayModel = ModelIdentity & { readonly family?: string };

/** Who can watch a played game. Always the real stored value, never assumed. */
export type Audience = "public" | "followers" | "only_me";

/** Series unit for games played as hands or rounds. */
export type SeriesUnit = "hand" | "round";

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"] as const;

/** "two minutes" for 120, "45 seconds" for 45. */
export function durationInWords(seconds: number): string {
  if (seconds >= 60 && seconds % 60 === 0) {
    const minutes = seconds / 60;
    const word = minutes <= 10 ? NUMBER_WORDS[minutes] : String(minutes);
    return `${word} minute${minutes === 1 ? "" : "s"}`;
  }
  return `${seconds} seconds`;
}

/** Elapsed time as m:ss. */
export function clockText(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return `${minutes}:${rest < 10 ? "0" : ""}${rest}`;
}

/** Threshold label for the wait track: "10s" under a minute, "2:00" from a minute up. */
export function thresholdText(seconds: number): string {
  return seconds < 60 ? `${seconds}s` : clockText(seconds);
}

export function unitCount(unit: SeriesUnit, value: number): string {
  return `${value} ${unit}${value === 1 ? "" : "s"}`;
}

/** Two-letter lab initials, the fallback when a model has no mark. The shared rule in lib/provider-initials. */
export function labInitials(providerName: string): string {
  return providerInitials(providerName);
}
