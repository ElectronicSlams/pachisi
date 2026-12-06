"use client";

import {
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { Icon } from "../icon";
import { useControlledModalDialog } from "../use-controlled-modal-dialog";

export type SearchResultType = "model" | "person" | "provider" | "game";

export type SearchResult = {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly href: string;
  /** A glyph, provider mark or avatar supplied by the host. Defaults to two-letter initials. */
  readonly icon?: ReactNode;
};

export type SearchResultGroup = {
  readonly type: SearchResultType;
  /** Group heading, for example "Models". */
  readonly label: string;
  readonly results: readonly SearchResult[];
};

export type SearchStatus = "idle" | "loading" | "results" | "empty" | "partial-failure" | "failure";

export type SearchDialogProps = {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly query: string;
  /** Reports every edit. The host owns the index, the debounce and any request. */
  readonly onQueryChange: (query: string) => void;
  readonly status: SearchStatus;
  /** Result groups in display order (Models, People, Providers, Games). */
  readonly groups?: readonly SearchResultGroup[];
  /** Called when a result is opened by click or Enter, before the link navigates. */
  readonly onChoose?: (result: SearchResult, event: ReactMouseEvent<HTMLAnchorElement>) => void;
  readonly className?: string;
};

const typeWord: Record<SearchResultType, string> = { model: "Model", person: "Person", provider: "Provider", game: "Game" };

const statusText: Record<Exclude<SearchStatus, "results">, string> = {
  idle: "Search games, models and people.",
  loading: "Searching games, models and people…",
  empty: "No matches found. Try a name, username, model, provider, or game.",
  "partial-failure": "Profile results couldn’t load. Other matches are shown.",
  failure: "Search couldn’t load right now. Please try again.",
};

export const SEARCH_QUERY_MAX_LENGTH = 80;

function initials(label: string): string {
  const letters = label.replace(/[^A-Za-z0-9]/g, "");
  return (letters.slice(0, 2) || "?").replace(/^./, (c) => c.toUpperCase());
}

type Flat = { readonly result: SearchResult; readonly type: SearchResultType; readonly key: string };

/** Exact match first (a game wins an exact tie), then a unique prefix match. */
function fallbackMatch(flat: readonly Flat[], query: string): Flat | undefined {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return undefined;
  const exact = flat.filter((entry) => entry.result.label.toLowerCase() === q);
  if (exact.length) return exact.find((entry) => entry.type === "game") ?? exact[0];
  const prefix = flat.filter((entry) => entry.result.label.toLowerCase().startsWith(q));
  return prefix.length === 1 ? prefix[0] : undefined;
}

/** The site search and command dialog. It shows the results it is given and does no searching itself. */
export function SearchDialog({ open, onClose, query, onQueryChange, status, groups = [], onChoose, className = "" }: SearchDialogProps) {
  const dialogRef = useControlledModalDialog(open, onClose);
  const id = useId();
  const listId = `${id}-results`;
  const optionsRef = useRef<Map<string, HTMLAnchorElement>>(new Map());
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const showResults = status === "results" || status === "partial-failure";
  const flat: Flat[] = showResults
    ? groups.flatMap((group) => group.results.map((result) => ({ result, type: group.type, key: `${group.type}:${result.id}` })))
    : [];
  const activeIndex = flat.findIndex((entry) => entry.key === activeKey);
  const active = activeIndex === -1 ? undefined : flat[activeIndex];
  const optionId = (key: string) => `${id}-opt-${key.replace(/[^A-Za-z0-9_-]/g, "_")}`;
  const message = status === "results" ? null : statusText[status];

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!flat.length) return;
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const from = activeIndex === -1 ? (step === 1 ? -1 : 0) : activeIndex;
      const next = flat[(from + step + flat.length) % flat.length]!;
      setActiveKey(next.key);
      optionsRef.current.get(next.key)?.scrollIntoView?.({ block: "nearest" });
      return;
    }
    if (event.key === "Enter") {
      const target = active ?? fallbackMatch(flat, query);
      if (!target) return;
      event.preventDefault();
      optionsRef.current.get(target.key)?.click();
    }
  };

  const onDialogKeyDown = (event: ReactKeyboardEvent<HTMLDialogElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={`ui-search-dialog ${className}`.trim()}
      aria-label="Search eSlams"
      onKeyDown={onDialogKeyDown}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        if (event.target !== event.currentTarget) return;
        if (open) onClose();
      }}
    >
      <div className="ui-search-dialog__panel">
        <div className="ui-search-dialog__field">
          <Icon name="search" />
          <input
            className="ui-search-dialog__input"
            type="text"
            role="combobox"
            aria-label="Search games, models and people"
            aria-expanded={flat.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active ? optionId(active.key) : undefined}
            placeholder="Search games, models, people"
            maxLength={SEARCH_QUERY_MAX_LENGTH}
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => onQueryChange(event.currentTarget.value.slice(0, SEARCH_QUERY_MAX_LENGTH))}
            onKeyDown={onInputKeyDown}
          />
          <kbd className="ui-kbd">esc</kbd>
        </div>
        <div className="ui-search-dialog__body">
          <div
            className={`ui-search-dialog__status${status === "partial-failure" ? " ui-search-dialog__status--inline" : ""}`}
            role="status"
            aria-live="polite"
            data-status={status}
          >
            {message}
          </div>
          <div id={listId} role="listbox" aria-label="Search results" className="ui-search-dialog__results">
            {showResults
              ? groups.filter((group) => group.results.length > 0).map((group) => {
                const headingId = `${id}-group-${group.type}`;
                return (
                  <div key={group.type} role="group" aria-labelledby={headingId} className="ui-search-dialog__group">
                    <div id={headingId} className="ui-search-dialog__group-label" role="presentation">{group.label}</div>
                    {group.results.map((result) => {
                      const key = `${group.type}:${result.id}`;
                      const selected = active?.key === key;
                      return (
                        <a
                          key={key}
                          id={optionId(key)}
                          ref={(element) => {
                            if (element) optionsRef.current.set(key, element);
                            else optionsRef.current.delete(key);
                          }}
                          role="option"
                          aria-selected={selected}
                          tabIndex={-1}
                          className={`ui-search-dialog__result${selected ? " is-active" : ""}`}
                          href={result.href}
                          onMouseEnter={() => setActiveKey(key)}
                          onClick={(event) => onChoose?.(result, event)}
                        >
                          <span className="ui-search-dialog__icon" aria-hidden="true">{result.icon ?? initials(result.label)}</span>
                          <span className="ui-search-dialog__copy">
                            <b>{result.label}</b>
                            {result.description ? <small>{result.description}</small> : null}
                          </span>
                          <em className="ui-search-dialog__type">{typeWord[group.type]}</em>
                        </a>
                      );
                    })}
                  </div>
                );
              })
              : null}
          </div>
        </div>
        <div className="ui-search-dialog__foot" aria-hidden="true">
          <span><kbd className="ui-kbd">↵</kbd> open</span>
          <span><kbd className="ui-kbd">↑↓</kbd> move</span>
          <span><kbd className="ui-kbd">esc</kbd> close</span>
        </div>
      </div>
    </dialog>
  );
}
