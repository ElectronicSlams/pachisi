"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "../button";

export type ComboboxOption = {
  readonly value: string;
  readonly label: string;
  readonly description?: string;
  readonly group?: string;
  readonly disabled?: boolean;
  /** Shown with a disabled option so it stays readable with its reason. */
  readonly disabledReason?: string;
  /** Optional leading visual (a game glyph, a provider mark), supplied by the host. */
  readonly icon?: ReactNode;
};

export type ComboboxProps = {
  /** Visible label above the trigger ("Game", "Model"). */
  readonly label: string;
  readonly options: readonly ComboboxOption[];
  /** The chosen value; null shows the placeholder. */
  readonly value: string | null;
  readonly onValueChange: (value: string | null) => void;
  /** Shown when nothing is chosen ("Any game"). */
  readonly placeholder: string;
  /** Offer the placeholder as the first option so a choice can be cleared. */
  readonly allowClear?: boolean;
  /** Controlled search text. When omitted the component keeps it. */
  readonly query?: string;
  readonly onQueryChange?: (query: string) => void;
  /** Filter options by label, description and group. Turn off when the host filters. */
  readonly filter?: boolean;
  readonly status?: "ready" | "loading" | "error";
  readonly searchLabel?: string;
  readonly loadingText?: string;
  readonly errorText?: string;
  readonly emptyText?: string;
  readonly onRetry?: () => void;
  readonly disabled?: boolean;
  /** Start with the list open (catalogue and tests). */
  readonly defaultOpen?: boolean;
  readonly className?: string;
};

type Row = { readonly key: string; readonly value: string | null; readonly option?: ComboboxOption };

function matches(option: ComboboxOption, query: string): boolean {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return true;
  return [option.label, option.description, option.group].some((text) => text?.toLocaleLowerCase().includes(needle));
}

export function Combobox({
  label,
  options,
  value,
  onValueChange,
  placeholder,
  allowClear = false,
  query: controlledQuery,
  onQueryChange,
  filter = true,
  status = "ready",
  searchLabel,
  loadingText = "Loading…",
  errorText = "This list could not load.",
  emptyText = "No matches.",
  onRetry,
  disabled = false,
  defaultOpen = false,
  className = "",
}: ComboboxProps) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(defaultOpen);
  const [ownQuery, setOwnQuery] = useState("");
  const query = controlledQuery ?? ownQuery;
  const [active, setActive] = useState(0);

  const selected = options.find((option) => option.value === value);
  const visible = filter ? options.filter((option) => matches(option, query)) : options;
  const rows: Row[] = [
    ...(allowClear && !query.trim() ? [{ key: "__clear", value: null }] : []),
    ...visible.map((option) => ({ key: option.value, value: option.value, option })),
  ];
  const enabled = rows.map((row, index) => (row.option?.disabled ? -1 : index)).filter((index) => index >= 0);
  const listId = `${id}-list`;
  const labelId = `${id}-label`;
  const optionId = (index: number) => `${id}-opt-${index}`;
  const activeRow = rows[active];

  function setQuery(next: string) {
    if (controlledQuery === undefined) setOwnQuery(next);
    onQueryChange?.(next);
    setActive(0);
  }

  function openList() {
    if (disabled) return;
    const current = rows.findIndex((row) => row.value === value);
    setActive(current >= 0 ? current : (enabled[0] ?? 0));
    setOpen(true);
  }

  function close(returnFocus: boolean) {
    setOpen(false);
    setQuery("");
    if (returnFocus) triggerRef.current?.focus();
  }

  function choose(row: Row | undefined) {
    if (!row || row.option?.disabled) return;
    onValueChange(row.value);
    close(true);
  }

  function move(delta: 1 | -1) {
    if (enabled.length === 0) return;
    const position = enabled.indexOf(active);
    const next = position < 0
      ? (delta === 1 ? enabled[0]! : enabled.at(-1)!)
      : enabled[(position + delta + enabled.length) % enabled.length]!;
    setActive(next);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    switch (event.key) {
      case "ArrowDown": event.preventDefault(); move(1); break;
      case "ArrowUp": event.preventDefault(); move(-1); break;
      case "Home": if (enabled.length) { event.preventDefault(); setActive(enabled[0]!); } break;
      case "End": if (enabled.length) { event.preventDefault(); setActive(enabled.at(-1)!); } break;
      case "Enter": event.preventDefault(); choose(activeRow); break;
      case "Escape": event.preventDefault(); close(true); break;
      case "Tab": close(false); break;
      default: break;
    }
  }

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onPointer = (event: PointerEvent) => {
      if (rootRef.current && event.target instanceof Node && !rootRef.current.contains(event.target)) close(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const node = listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(optionId(active))}`);
    node?.scrollIntoView?.({ block: "nearest" });
  }, [active, open]);

  let previousGroup: string | undefined;

  return (
    <div className={`ui-combobox ${className}`.trim()} ref={rootRef}>
      <span className="ui-combobox__label" id={labelId}>{label}</span>
      <button
        ref={triggerRef}
        type="button"
        className={`ui-combobox__trigger${selected ? " is-set" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${id}-value`}
        disabled={disabled}
        onClick={() => (open ? close(false) : openList())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); openList(); }
        }}
      >
        <span className="ui-combobox__value" id={`${id}-value`}>{selected ? selected.label : placeholder}</span>
        <svg className="ui-combobox__chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open ? (
        <div className="ui-combobox__popup">
          <div className="ui-combobox__search">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-label={searchLabel ?? `Search ${label.toLocaleLowerCase()}`}
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={status === "ready" && activeRow ? optionId(active) : undefined}
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
              onKeyDown={onKeyDown}
            />
          </div>
          {status === "loading" ? <p className="ui-combobox__status" role="status">{loadingText}</p> : null}
          {status === "error" ? (
            <div className="ui-combobox__status" role="alert">
              <p>{errorText}</p>
              {onRetry ? <Button variant="secondary" size="sm" onClick={onRetry}>Try again</Button> : null}
            </div>
          ) : null}
          {status === "ready" ? (
            <ul className="ui-combobox__list" id={listId} role="listbox" aria-labelledby={labelId} ref={listRef}>
              {rows.length === 0 ? <li className="ui-combobox__empty" role="presentation">{emptyText}</li> : null}
              {rows.map((row, index) => {
                const option = row.option;
                const heading = option?.group && option.group !== previousGroup ? option.group : undefined;
                previousGroup = option?.group;
                return [
                  heading ? <li className="ui-combobox__group" role="presentation" key={`g-${heading}`}>{heading}</li> : null,
                  <li
                    key={row.key}
                    id={optionId(index)}
                    role="option"
                    className={`ui-combobox__option${index === active ? " is-active" : ""}`}
                    aria-selected={row.value === value}
                    aria-disabled={option?.disabled ? true : undefined}
                    onPointerMove={() => { if (!option?.disabled) setActive(index); }}
                    onClick={() => choose(row)}
                  >
                    {option?.icon ? <span className="ui-combobox__icon" aria-hidden="true">{option.icon}</span> : null}
                    <span className="ui-combobox__text">
                      <span className="ui-combobox__option-label">{option ? option.label : placeholder}</span>
                      {option?.description ? <span className="ui-combobox__description">{option.description}</span> : null}
                      {option?.disabled && option.disabledReason ? <span className="ui-combobox__reason">{option.disabledReason}</span> : null}
                    </span>
                    {row.value === value ? <svg className="ui-combobox__check" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg> : null}
                  </li>,
                ];
              })}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
