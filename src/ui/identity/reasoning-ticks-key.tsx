/** The legend shown once under a set of ReasoningTicks rows. */
export function ReasoningTicksKey({ className = "" }: { readonly className?: string }) {
  return (
    <p className={`ui-reasoning-ticks-key ${className}`.trim()}>
      <span><i aria-hidden="true" />a move with the model’s reasoning</span>
      <span><i className="ui-reasoning-ticks-key__hollow" aria-hidden="true" />a move with none recorded</span>
    </p>
  );
}
