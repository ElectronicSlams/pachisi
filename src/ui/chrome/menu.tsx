"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";

export type MenuItem = {
  readonly id: string;
  readonly label: ReactNode;
  /** Plain text used for type-ahead when `label` is not a string. */
  readonly textValue?: string;
  /** A link item. Without `href` the item is a button that calls `onSelect`. */
  readonly href?: string;
  readonly onSelect?: (event: ReactMouseEvent<HTMLElement>) => void;
  readonly disabled?: boolean;
  /** Pending work (for example "Signing out…"): announced as busy and not pressable. */
  readonly pending?: boolean;
  readonly tone?: "default" | "danger";
  /** Draws a separator above the item. */
  readonly separatorBefore?: boolean;
  /** Close the menu after the item is chosen. Defaults to true. */
  readonly closeOnSelect?: boolean;
};

export type MenuProps = {
  /** Accessible name of the menu list. */
  readonly label: string;
  /** Accessible name of the trigger button. */
  readonly triggerLabel: string;
  readonly triggerContent: ReactNode;
  readonly triggerClassName?: string;
  readonly items: readonly MenuItem[];
  /** Content above the items, such as the signed-in name. Not focusable. */
  readonly header?: ReactNode;
  /** Inline error under the items, announced as an alert. */
  readonly error?: ReactNode;
  /** Controlled open state. Leave undefined to let the menu own it. */
  readonly open?: boolean;
  readonly defaultOpen?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
  readonly align?: "start" | "end";
  readonly className?: string;
};

function itemText(item: MenuItem): string {
  if (item.textValue) return item.textValue;
  return typeof item.label === "string" ? item.label : "";
}

/** A popover menu primitive: a trigger button and a list of actions or links, with roving focus. */
export function Menu({
  label,
  triggerLabel,
  triggerContent,
  triggerClassName = "",
  items,
  header,
  error,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  align = "end",
  className = "",
}: MenuProps) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const id = useId();
  const triggerId = `${id}-trigger`;
  const listId = `${id}-menu`;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);

  const setOpen = useCallback((next: boolean) => {
    if (openProp === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  }, [onOpenChange, openProp]);

  const focusIndex = (index: number | undefined) => {
    if (index === undefined) return;
    itemRefs.current[index]?.focus();
  };

  const closeAndReturn = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  // On open, focus the first item that can be chosen.
  const wasOpen = useRef(open);
  useEffect(() => {
    if (open && !wasOpen.current) {
      const first = items.findIndex((item) => !item.disabled && !item.pending);
      itemRefs.current[first === -1 ? 0 : first]?.focus();
    }
    wasOpen.current = open;
  }, [open, items]);

  // A pointer press outside closes the menu.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && rootRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, setOpen]);

  const onListKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const current = itemRefs.current.findIndex((element) => element === document.activeElement);
    const all = items.map((_, index) => index);
    const position = all.indexOf(current);
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        focusIndex(all[(position + 1 + all.length) % all.length]);
        return;
      case "ArrowUp":
        event.preventDefault();
        focusIndex(all[(position - 1 + all.length) % all.length]);
        return;
      case "Home":
        event.preventDefault();
        focusIndex(all[0]);
        return;
      case "End":
        event.preventDefault();
        focusIndex(all.at(-1));
        return;
      case "Escape":
        event.preventDefault();
        closeAndReturn();
        return;
      case "Tab":
        setOpen(false);
        return;
      default:
        if (event.key.length === 1 && /\S/.test(event.key) && !event.metaKey && !event.ctrlKey && !event.altKey) {
          const key = event.key.toLowerCase();
          const ordered = [...all.slice(position + 1), ...all.slice(0, position + 1)];
          const match = ordered.find((index) => itemText(items[index]!).toLowerCase().startsWith(key));
          if (match !== undefined) focusIndex(match);
        }
    }
  };

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
    }
  };

  return (
    <div ref={rootRef} className={`ui-menu ${className}`.trim()} data-align={align}>
      <button
        ref={triggerRef}
        id={triggerId}
        className={triggerClassName || undefined}
        type="button"
        aria-label={triggerLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen(!open)}
        onKeyDown={onTriggerKeyDown}
      >
        {triggerContent}
      </button>
      {open ? (
        <div className="ui-menu__panel">
          {header ? <div className="ui-menu__header">{header}</div> : null}
          <div id={listId} role="menu" aria-label={label} className="ui-menu__list" onKeyDown={onListKeyDown}>
            {items.map((item, index) => {
              const inactive = item.disabled || item.pending;
              const itemClass = `ui-menu__item${item.tone === "danger" ? " ui-menu__item--danger" : ""}`;
              const choose = (event: ReactMouseEvent<HTMLElement>) => {
                if (inactive) {
                  event.preventDefault();
                  return;
                }
                item.onSelect?.(event);
                if (item.closeOnSelect !== false) setOpen(false);
              };
              const ref = (element: HTMLElement | null) => { itemRefs.current[index] = element; };
              const node = item.href && !inactive ? (
                <a ref={ref} role="menuitem" tabIndex={-1} className={itemClass} href={item.href} onClick={choose}>
                  {item.label}
                </a>
              ) : (
                <button
                  ref={ref}
                  role="menuitem"
                  tabIndex={-1}
                  type="button"
                  className={itemClass}
                  aria-disabled={inactive ? true : undefined}
                  aria-busy={item.pending ? true : undefined}
                  onClick={choose}
                >
                  {item.label}
                </button>
              );
              return (
                <Fragment key={item.id}>
                  {item.separatorBefore ? <div className="ui-menu__separator" role="separator" /> : null}
                  {node}
                </Fragment>
              );
            })}
          </div>
          {error ? <p className="ui-menu__error" role="alert">{error}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
