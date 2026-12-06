import type { ReplayEntry } from "./types";

type LabelSource = Pick<ReplayEntry, "label" | "sealedLabel" | "revealsAtStep">;

/**
 * The words for one move as seen at `currentStep`. A sealed move keeps its sealed label until
 * the step that reveals it, so a spectator never sees a choice before both sides have made it.
 */
export function moveLabelText(entry: LabelSource, currentStep: number): string {
  if (entry.sealedLabel && entry.revealsAtStep != null && currentStep < entry.revealsAtStep) return entry.sealedLabel;
  return entry.label;
}

/**
 * Plain wording for a raw engine action label where the wording is known, otherwise the raw
 * label unchanged. Only public, unambiguous tokens are translated.
 */
export function plainMoveLabel(game: string, actionLabel: string): string {
  const raw = actionLabel.trim();
  const lower = raw.toLowerCase();
  if (game === "connect-four" && /^\d+$/u.test(raw)) return `Drops a disc in column ${Number(raw) + 1}`;
  const words: Record<string, string> = { fold: "Folds", check: "Checks", call: "Calls", pass: "Passes", accept: "Accepts the offer", reject: "Rejects the offer" };
  return words[lower] ?? raw;
}

export type MoveLabelProps = {
  readonly entry: LabelSource & Pick<ReplayEntry, "notation">;
  /** The step the board is on. Decides whether a sealed move may show its real label. */
  readonly currentStep: number;
  readonly className?: string;
};

/** Human words for one move, with notation beside them when the game has one. */
export function MoveLabel({ entry, currentStep, className = "" }: MoveLabelProps) {
  const sealed = moveLabelText(entry, currentStep) !== entry.label;
  return (
    <span className={`ui-move-label ${className}`.trim()} data-sealed={sealed ? "true" : undefined}>
      {moveLabelText(entry, currentStep)}
      {entry.notation && !sealed ? <span className="ui-move-label__notation">{entry.notation}</span> : null}
    </span>
  );
}
