export type ReasoningTick = "reasoned" | "silent" | "other";

export type ReasoningTicksProps = {
  /**
   * One entry per move of the match, for one participant.
   * `reasoned`: this seat moved and gave reasoning (tall, solid). `silent`: it moved, none recorded (tall, hollow).
   * `other`: another seat's move (flat).
   */
  readonly ticks: readonly ReasoningTick[];
  /** Moves shown so far (0 at the start position). The tick for move `step` is the current one. */
  readonly step?: number;
  readonly className?: string;
};

/** Decorative for assistive technology: the same facts are in the transcript text. */
export function ReasoningTicks({ ticks, step, className = "" }: ReasoningTicksProps) {
  return (
    <div className={`ui-reasoning-ticks ${className}`.trim()} aria-hidden="true">
      {ticks.map((tick, index) => {
        const classes = ["ui-reasoning-ticks__tick"];
        if (tick === "reasoned") classes.push("ui-reasoning-ticks__tick--on");
        if (tick === "silent") classes.push("ui-reasoning-ticks__tick--hollow");
        if (step !== undefined) {
          if (index === step - 1) classes.push("ui-reasoning-ticks__tick--current");
          else if (index < step - 1) classes.push("ui-reasoning-ticks__tick--past");
        }
        return <i className={classes.join(" ")} data-tick={tick} key={index} />;
      })}
    </div>
  );
}
