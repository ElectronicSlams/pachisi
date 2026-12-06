"use client";
import { useId, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { Button } from "../button";
import { Icon } from "../icon";
import type { PlayModel } from "./format";
import { PlayingMark } from "./playing-mark";
import { useListboxNavigation } from "./use-playing-keys";

export type ModelPickerProps = {
  /** Game display name, used in the title and the empty and loading lines. */
  readonly gameName: string;
  /** Eligible models only, as supplied by the host. Never strength, speed, cost or rank. */
  readonly models: readonly PlayModel[];
  readonly selectedId?: string | null;
  readonly status?: "ready" | "loading" | "error";
  /**
   * Footer line. For hidden-information games pass the one-line reason the list is short,
   * stated as a fact about the game and without a number of models.
   */
  readonly explanation?: string;
  /** "provider" groups by lab; "single" puts every option under "Can play <game>". */
  readonly grouping?: "provider" | "single";
  /** An optional first group, for example the models in the match on this page. */
  readonly pinned?: { readonly label: string; readonly ids: readonly string[] };
  /** Shows the search field. Defaults to true for the provider grouping. */
  readonly searchable?: boolean;
  /** Controlled query; omit to let the picker hold it. */
  readonly query?: string;
  readonly onQuery?: (query: string) => void;
  readonly onSelect: (id: string) => void;
  readonly onRetry?: () => void;
  readonly onChooseGame?: () => void;
  /** Escape closes; the host returns focus to the setup sentence. */
  readonly onClose?: () => void;
  readonly renderMark?: (model: PlayModel) => ReactNode;
  readonly title?: string;
};

type Group = { readonly label: string; readonly models: readonly PlayModel[] };

function matches(model: PlayModel, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return [model.name, model.providerName, model.id, model.family ?? ""].some((value) => value.toLowerCase().includes(needle));
}

function groupModels(models: readonly PlayModel[], grouping: "provider" | "single", gameName: string, pinned?: ModelPickerProps["pinned"]): Group[] {
  if (grouping === "single") return models.length ? [{ label: `Can play ${gameName}`, models }] : [];
  const groups: Group[] = [];
  const pinnedIds = new Set(pinned?.ids ?? []);
  const first = models.filter((model) => pinnedIds.has(model.id));
  if (pinned && first.length) groups.push({ label: pinned.label, models: first });
  const byLab = new Map<string, PlayModel[]>();
  for (const model of models) {
    if (pinnedIds.has(model.id)) continue;
    const list = byLab.get(model.providerName) ?? [];
    list.push(model);
    byLab.set(model.providerName, list);
  }
  for (const [label, list] of byLab) groups.push({ label, models: list });
  return groups;
}

export function ModelPicker({
  gameName,
  models,
  selectedId = null,
  status = "ready",
  explanation,
  grouping = "provider",
  pinned,
  searchable,
  query,
  onQuery,
  onSelect,
  onRetry,
  onChooseGame,
  onClose,
  renderMark,
  title,
}: ModelPickerProps) {
  const id = useId();
  const [ownQuery, setOwnQuery] = useState("");
  const currentQuery = query ?? ownQuery;
  const groups = groupModels(models.filter((model) => matches(model, currentQuery)), grouping, gameName, pinned);
  const flat = groups.flatMap((group) => group.models);
  const nav = useListboxNavigation(flat.length, flat.findIndex((model) => model.id === selectedId));
  const heading = title ?? `Choose a model for ${gameName}`;
  const showSearch = (searchable ?? grouping === "provider") && status !== "error" && models.length > 0;
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-option-${index}`;
  const choose = (index: number) => {
    const model = flat[index];
    if (model) onSelect(model.id);
  };
  const keys = (event: KeyboardEvent) => nav.onKeyDown(event, choose, onClose);
  const footer = status === "loading"
    ? `Loading the models that can play ${gameName}.`
    : status === "error"
      ? "Models are listed by name and lab only."
      : explanation ?? (showSearch ? "Type a model or lab name to narrow the list." : null);
  const none = status === "ready" && models.length === 0;
  let index = -1;
  return (
    <div aria-label={heading} className="ui-model-picker ui-playing-pk" role="dialog">
      {showSearch || status === "loading" ? (
        <label className="ui-playing-pk__search">
          <Icon name="search" size={18} />
          <span className="sr-only">Search models or labs</span>
          <input
            aria-activedescendant={nav.active >= 0 ? optionId(nav.active) : undefined}
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded="true"
            disabled={status === "loading"}
            maxLength={80}
            onChange={(event) => {
              setOwnQuery(event.target.value);
              onQuery?.(event.target.value);
              nav.setActive(0);
            }}
            onKeyDown={keys}
            placeholder="Search models or labs"
            role="combobox"
            type="text"
            value={currentQuery}
          />
        </label>
      ) : null}
      {status === "ready" && !none ? (
        <div
          aria-activedescendant={!showSearch && nav.active >= 0 ? optionId(nav.active) : undefined}
          aria-label={heading}
          className="ui-playing-pk__list"
          id={listId}
          onKeyDown={showSearch ? undefined : keys}
          role="listbox"
          tabIndex={showSearch ? -1 : 0}
        >
          {groups.map((group) => (
            <div aria-label={group.label} key={group.label} role="group">
              <div aria-hidden="true" className="ui-playing-pk__group">{group.label}</div>
              {group.models.map((model) => {
                index += 1;
                const at = index;
                const selected = model.id === selectedId;
                return (
                  <div
                    aria-selected={selected}
                    className="ui-playing-pk__option"
                    data-active={at === nav.active || undefined}
                    data-selected={selected || undefined}
                    id={optionId(at)}
                    key={model.id}
                    onClick={() => onSelect(model.id)}
                    onMouseEnter={() => nav.setActive(at)}
                    role="option"
                  >
                    <PlayingMark model={model} renderMark={renderMark} />
                    <span className="ui-playing-pk__text">
                      <span className="ui-playing-pk__name">{model.name}</span>
                      <span className="ui-playing-pk__id mono">{model.id}</span>
                    </span>
                    {selected ? <span className="ui-playing-pk__check"><Icon name="check" size={18} /></span> : null}
                  </div>
                );
              })}
            </div>
          ))}
          {flat.length === 0 ? <p className="ui-playing-pk__empty" role="status">No model matches “{currentQuery}”.</p> : null}
        </div>
      ) : null}
      {status === "loading" ? (
        <div aria-busy="true" aria-label="Loading models" className="ui-playing-pk__list" role="status">
          {[180, 140, 200].map((width) => (
            <div className="ui-playing-pk__option" key={width}>
              <span aria-hidden="true" className="ui-playing-mark" />
              <span aria-hidden="true" className="ui-playing-skeleton" style={{ width }} />
            </div>
          ))}
        </div>
      ) : null}
      {status === "error" ? (
        <div className="ui-playing-pk__message" role="alert">
          <p className="ui-playing-strong">The model list could not load.</p>
          <p className="ui-playing-sub">The game is still set up. Your current choice stays as it is.</p>
          {onRetry ? <div><Button onClick={onRetry} size="sm" variant="secondary">Try again</Button></div> : null}
        </div>
      ) : null}
      {none ? (
        <div className="ui-playing-pk__message">
          <p className="ui-playing-strong">No model can play {gameName} against a person right now.</p>
          <p className="ui-playing-sub">Nothing is wrong with your account. Pick another game, or come back to this one later.</p>
          {onChooseGame ? <div><Button onClick={onChooseGame} size="sm" variant="secondary">Choose another game</Button></div> : null}
        </div>
      ) : null}
      {footer ? <div className="ui-playing-pk__foot">{footer}</div> : null}
    </div>
  );
}
