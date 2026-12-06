/** Rule-based kinds of public moment. Never a quality or advantage claim. */
export type MomentKind = "capture" | "check" | "checkmate" | "promotion" | "sink" | "all-in" | "fold" | "reveal" | "pass" | "final-move";

const WORDS: Record<MomentKind, string> = {
  capture: "Capture",
  check: "Check",
  checkmate: "Checkmate",
  promotion: "Promotion",
  sink: "Ship sunk",
  "all-in": "All-in",
  fold: "Fold",
  reveal: "Reveal",
  pass: "Pass",
  "final-move": "Final move",
};

export function momentLabelText(kind: MomentKind): string {
  return WORDS[kind];
}

export type MomentLabelProps = {
  /** Derived by the host from consecutive public states. Nothing renders when absent. */
  readonly kind: MomentKind | null | undefined;
  readonly className?: string;
};

/** What happened on a move, in one word or two. Renders nothing when no moment applies. */
export function MomentLabel({ kind, className = "" }: MomentLabelProps) {
  if (!kind) return null;
  return <span className={`ui-moment-label ${className}`.trim()} data-kind={kind}>{momentLabelText(kind)}</span>;
}
