export type SkipLinkProps = {
  /** Id of the page's main landmark. The target should carry `tabindex="-1"` so it takes focus. */
  readonly targetId?: string;
  readonly label?: string;
  readonly className?: string;
};

/** "Skip to main content": the first focusable element, hidden until focused. */
export function SkipLink({ targetId = "main-content", label = "Skip to main content", className = "" }: SkipLinkProps) {
  return (
    <a className={`ui-skip-link ${className}`.trim()} href={`#${targetId}`}>
      {label}
    </a>
  );
}
