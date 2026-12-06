"use client";
import { useId, useState } from "react";
import { Button } from "../button";

export type ActionPanelAction = {
  /** The host's own legal-action token, returned unchanged. */
  readonly id: string;
  /** Plain words: "Fold", "Call 2", "Raise to". */
  readonly label: string;
  /** Actions sharing a group render together under the group's name. */
  readonly group?: string;
  /** Amount entry (raise size, offer, bid). The amount is appended to the label on the button. */
  readonly needsAmount?: boolean;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  /** The most common safe action is drawn as primary. Nothing is preselected. */
  readonly primary?: boolean;
};

export type ActionPanelProps = {
  /** Legal actions from the host. The panel never decides legality. */
  readonly actions: readonly ActionPanelAction[];
  readonly onAction: (id: string, amount?: number) => void;
  /** Group name for the whole panel, for example "Your action. 2 to call." */
  readonly label: string;
  /** Not the person's turn, or a move is being confirmed. */
  readonly disabled?: boolean;
  readonly disabledReason?: string;
};

export function ActionPanel({ actions, onAction, label, disabled = false, disabledReason }: ActionPanelProps) {
  const id = useId();
  const [amounts, setAmounts] = useState<Record<string, number>>({});
  const groups: { name: string | undefined; actions: ActionPanelAction[] }[] = [];
  for (const action of actions) {
    const existing = groups.find((group) => group.name === action.group);
    if (existing) existing.actions.push(action);
    else groups.push({ name: action.group, actions: [action] });
  }
  if (actions.length === 0) return <p className="ui-action-panel ui-playing-dim">{disabledReason ?? "No action is open to you right now."}</p>;
  return (
    <div aria-disabled={disabled || undefined} aria-label={label} className="ui-action-panel" role="group">
      {groups.map((group, groupIndex) => (
        <div className="ui-action-panel__group" key={group.name ?? `group-${groupIndex}`}>
          {group.name ? <span className="ui-playing-lab" id={`${id}-g${groupIndex}`}>{group.name}</span> : null}
          <div aria-labelledby={group.name ? `${id}-g${groupIndex}` : undefined} className="ui-action-panel__row" role={group.name ? "group" : undefined}>
            {group.actions.map((action) => {
              if (!action.needsAmount) {
                return <Button className="ui-action-panel__btn" disabled={disabled} key={action.id} onClick={() => onAction(action.id)} variant={action.primary ? "primary" : "secondary"}>{action.label}</Button>;
              }
              const min = action.min ?? 0;
              const max = action.max ?? min;
              const amount = amounts[action.id] ?? min;
              const inputId = `${id}-${action.id}`;
              return (
                <div className="ui-action-panel__amount" key={action.id}>
                  <label className="ui-action-panel__range" htmlFor={inputId}>
                    <span className="sr-only">Amount for {action.label}</span>
                    <input disabled={disabled} id={inputId} max={max} min={min} onChange={(event) => setAmounts({ ...amounts, [action.id]: Number(event.target.value) })} step={action.step ?? 1} type="range" value={amount} />
                    <output aria-live="polite" className="mono" htmlFor={inputId}>{amount}</output>
                  </label>
                  <Button className="ui-action-panel__btn" disabled={disabled} onClick={() => onAction(action.id, amount)} variant={action.primary ? "primary" : "secondary"}>{`${action.label} ${amount}`}</Button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      {disabled && disabledReason ? <p className="ui-playing-dim">{disabledReason}</p> : null}
    </div>
  );
}
