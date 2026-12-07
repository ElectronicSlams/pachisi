"use client";
/* Hold'em pieces built on the kit for things the kit draws for one opponent: a game row with three opponents, the
   length stepper and the tab bar. */
import { APP_GAME_NAMES, AppButton, ModelAvatar, OUTCOME_LABELS, RuledRow, TabBar, appName, modelDisplayName, playLabel, type AppDate, type AppGameOutcome, type AppModel } from "../kit/index";

/** "Hold'em". */
export const GAME_NAME = APP_GAME_NAMES.holdem;
/** "eSlams Hold'em": the app's name, the home and result title. */
export const HOLDEM_TITLE = appName(GAME_NAME);
/** "Play Hold'em". */
export const PLAY_LABEL = playLabel(GAME_NAME);
export const noop = () => {};

export type HoldemTab = "play" | "games" | "settings";
export function HoldemTabs({ current, onSelect = noop }: { readonly current: HoldemTab; readonly onSelect?: (tab: HoldemTab) => void }) {
  return <TabBar label="Main" current={current} items={[{ id: "play", label: "Play", onSelect: () => onSelect("play") }, { id: "games", label: "Games", onSelect: () => onSelect("games") }, { id: "settings", label: "Settings", onSelect: () => onSelect("settings") }]} />;
}

/** "Atlas 2, Orion and Lyra". */
export function namesList(models: readonly AppModel[]): string {
  const names = models.map(modelDisplayName);
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

const HOLDEM_OUTCOME_LABELS: Readonly<Record<AppGameOutcome, string>> = { ...OUTCOME_LABELS, "your-move": "Your action", "their-move": "Their action" };

/** Three overlapping avatars: the opponents of one game. Decorative; the names are beside them. */
export function OpponentAvatars({ models }: { readonly models: readonly AppModel[] }) {
  return <span className="app-holdem-avatars" aria-hidden="true">{models.map((model, index) => <ModelAvatar key={`${model.id}-${index}`} model={model} />)}</span>;
}

export type HoldemGameRowProps = {
  readonly opponents: readonly AppModel[];
  readonly outcome: AppGameOutcome;
  /** In progress "Hand 4 of 6"; finished, the length: "1 hand", "6 hands". */
  readonly detail?: string;
  readonly date: AppDate;
  readonly offline?: boolean;
  readonly onPress?: () => void;
};

/** One of the person's games: the three opponents, where it stands or how it ended, the date, the outcome word. */
export function HoldemGameRow({ opponents, outcome, detail, date, offline = false, onPress = noop }: HoldemGameRowProps) {
  return (
    <RuledRow
      lead={<OpponentAvatars models={opponents} />}
      onPress={offline ? undefined : onPress}
      disabled={offline}
      trailing={<span className={`app-outcome app-outcome--${outcome}`}>{offline ? "Offline" : HOLDEM_OUTCOME_LABELS[outcome]}</span>}
    >
      <span className="app-row__title">{namesList(opponents)}</span>
      <span className="app-row__meta">
        {detail ? <span>{detail}</span> : null}
        <time dateTime={date.iso}>{date.label}</time>
      </span>
    </RuledRow>
  );
}

export const LENGTHS: readonly number[] = [1, ...Array.from({ length: 20 }, (_, i) => (i + 1) * 3)];
export const handsText = (n: number) => (n === 1 ? "1 hand" : `${n} hands`);

/** Series length: one hand, or 3 to 60 in steps of 3. */
export function LengthStepper({ value, onChange = noop }: { readonly value: number; readonly onChange?: (value: number) => void }) {
  const at = Math.max(0, LENGTHS.indexOf(value));
  return (
    <div className="app-holdem-length" role="group" aria-label="Length">
      <AppButton variant="secondary" size="sm" ariaLabel="Fewer hands" disabled={at === 0} onPress={() => onChange(LENGTHS[at - 1]!)}>{"−"}</AppButton>
      <output className="app-holdem-length__value" aria-live="polite">{handsText(value)}</output>
      <AppButton variant="secondary" size="sm" ariaLabel="More hands" disabled={at === LENGTHS.length - 1} onPress={() => onChange(LENGTHS[at + 1]!)}>+</AppButton>
    </div>
  );
}
