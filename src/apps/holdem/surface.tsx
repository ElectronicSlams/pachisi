"use client";
/*
 * The Hold'em play surface. No felt and no oval: the four players are four ruled rows of a ledger, in the order they
 * play, numbered 1 to 4. Chips are written as numbers, never drawn. The board is a row of five card places.
 */
import type { ReactNode } from "react";
import { ActionRow, AppButton, IconButton, NotationCell, NotationList, RuledList, RuledRow } from "../kit/index";
import type { CardCode } from "../../ui/boards/cards";
import { BoardCards, HoleCards } from "./cards";
import { HOLDEM_STREET_NAMES, orderSpoken, type HoldemChoice, type HoldemOrder, type HoldemStreet, type HoldemToken } from "./rules";
import {
  FAILED_ACTION_LABEL, stepSpoken,
  type HoldemPlayStep, type HoldemPlayView, type HoldemPlayerFacts, type HoldemReplayView, type HoldemStep, type HoldemYourCards,
} from "./view";

/** The order numeral, the only mark a player's position gets. Filled for the player to act. */
export function OrderMark({ order, acting = false, out = false }: { readonly order: HoldemOrder; readonly acting?: boolean; readonly out?: boolean }) {
  return (
    <span className={`app-holdem-order${acting ? " app-holdem-order--acting" : ""}${out ? " app-holdem-order--out" : ""}`} role="img" aria-label={orderSpoken(order)}>
      {order}
    </span>
  );
}

/** A labelled figure: "Chips 13", "In 4", "Won 1½". The label sits over the number, like a column head. */
export function Figure({ label, value, tone }: { readonly label: string; readonly value: ReactNode; readonly tone?: "mark" }) {
  return (
    <span className={`app-holdem-figure${tone ? " app-holdem-figure--mark" : ""}`}>
      <span className="app-holdem-figure__label">{label}</span>
      <span className="app-holdem-figure__value">{value}</span>
    </span>
  );
}

/** One row of the ledger: public facts, and the cards this screen may draw for the player. */
export type HoldemLedgerRow = Omit<HoldemPlayerFacts, "cards"> & {
  /** Faces to draw; "hidden" draws two backs; null draws nothing. A null entry is a card nobody named. */
  readonly cards: readonly (CardCode | null)[] | "hidden" | null;
  /** Cards of the winning five held by this player. */
  readonly best?: readonly CardCode[];
  /** The hand's name at a showdown: "Full house, eights full of nines". */
  readonly handName?: string;
};

/**
 * Ledger rows for a play or result screen. Built from the play view, which holds no other player's cards, so the
 * only faces it can draw are the hands shown at a showdown. The person's own cards sit in the footer during a hand.
 */
export function ledgerFromPlay(view: HoldemPlayView): HoldemLedgerRow[] {
  return view.players.map((player) => {
    const shown = view.phase === "hand-end" ? view.shown.find((hand) => hand.order === player.order) : undefined;
    if (shown) return { ...player, cards: shown.cards, best: player.winner ? shown.best : undefined, handName: shown.handName };
    return { ...player, cards: player.folded || player.isYou ? null : "hidden" };
  });
}

/** Ledger rows for the replay: every card as recorded, the player who acted at this step marked with the action. */
export function ledgerFromReplay(view: HoldemReplayView, acting?: { readonly order: HoldemOrder; readonly label: string } | null): HoldemLedgerRow[] {
  return view.players.map((player) => ({
    ...player,
    toAct: !!acting && !view.over && player.order === acting.order,
    lastAction: acting && player.order === acting.order ? acting.label : player.lastAction,
  }));
}

export type PlayersLedgerProps = {
  readonly rows: readonly HoldemLedgerRow[];
  /** Label for the turn mark. Default "to act". */
  readonly toActLabel?: string;
  /** Show the hands-won column (a series). */
  readonly showWon?: boolean;
  /** Show the "In" figure (during a betting round). */
  readonly showIn?: boolean;
  /** Show the "Chips" figure. Off once a hand is over: the pot is not paid out on screen. */
  readonly showChips?: boolean;
  readonly label?: string;
};

function statusOf(row: HoldemLedgerRow, toActLabel: string): { readonly text: string; readonly tone?: "mark" } | null {
  if (row.winner && row.handName) return { text: row.handName, tone: "mark" };
  if (row.handName) return { text: row.handName };
  if (row.toAct) return { text: toActLabel, tone: "mark" };
  if (row.failed) return { text: FAILED_ACTION_LABEL };
  if (row.folded) return { text: "Folded" };
  if (row.allIn) return { text: "All-in" };
  if (row.lastAction) return { text: row.lastAction };
  return null;
}

/** The four players as ruled rows: order, name, what they just did, their cards, chips in this round and chips left. */
export function PlayersLedger({ rows, toActLabel = "to act", showWon = false, showIn = true, showChips = true, label = "Players" }: PlayersLedgerProps) {
  return (
    <RuledList label={label}>
      {rows.map((row) => {
        const status = statusOf(row, toActLabel);
        const figures = showIn || showChips || showWon;
        return (
          <RuledRow
            key={row.order}
            current={row.toAct}
            lead={<OrderMark order={row.order} acting={row.toAct} out={row.folded} />}
            trailing={row.cards || figures ? (
              <span className="app-holdem-ledger__right">
                {row.cards ? <HoleCards cards={row.cards === "hidden" ? undefined : row.cards} hidden={row.cards === "hidden"} best={row.best} /> : null}
                {figures ? (
                  <span className="app-holdem-ledger__figures">
                    {showIn ? <Figure label="In" value={row.committed} /> : null}
                    {showChips ? <Figure label="Chips" value={row.stack} /> : null}
                    {showWon ? <Figure label="Won" value={row.won ?? "0"} tone={row.winner ? "mark" : undefined} /> : null}
                  </span>
                ) : null}
              </span>
            ) : undefined}
          >
            <span className={`app-row__title app-holdem-ledger__name${row.folded ? " app-holdem-ledger__name--out" : ""}`}>{row.name}</span>
            {status ? <span className={`app-holdem-ledger__status${status.tone ? " app-holdem-ledger__status--mark" : ""}`}>{status.text}</span> : null}
          </RuledRow>
        );
      })}
    </RuledList>
  );
}

/** Street and pot, as one line. */
export function PotLine({ street, pot, hand }: { readonly street: HoldemStreet; readonly pot: number; readonly hand?: string }) {
  return (
    <p className="app-holdem-potline">
      <span className="app-holdem-potline__street">{HOLDEM_STREET_NAMES[street]}</span>
      <span className="app-holdem-potline__pot">Pot <b>{pot}</b></span>
      {hand ? <span className="app-holdem-potline__hand">{hand}</span> : null}
    </p>
  );
}

/** Street, pot and the five card places, for screens that scroll (results). */
export function BoardBlock({ street, pot, board, best = [], hand }: { readonly street: HoldemStreet; readonly pot: number; readonly board: readonly CardCode[]; readonly best?: readonly CardCode[]; readonly hand?: string }) {
  return (
    <section className="app-holdem-boardblock" aria-label="Board and pot">
      <PotLine street={street} pot={pot} hand={hand} />
      <BoardCards cards={board} best={best} />
    </section>
  );
}

/** Width over height of the five card places, for FitSurface. */
export const BOARD_RATIO = 4;

/**
 * The top of the play screen: street and pot, then the Actions and game menu controls.
 * Kept to one line where it fits, so the pot stays on screen above a scrolling ledger.
 */
export function PlayBar({ street, pot, title, actionsShown, onActions, onMenu }: { readonly street: HoldemStreet; readonly pot: number; readonly title: string; readonly actionsShown: boolean; readonly onActions?: () => void; readonly onMenu?: () => void }) {
  return (
    <header className="app-holdem-playbar">
      <h1 className="app-sr">{title}</h1>
      <PotLine street={street} pot={pot} />
      <span className="app-holdem-playbar__icons">
        <IconButton icon="list" label="Actions" pressed={actionsShown} onPress={onActions} />
        <IconButton icon="menu" label="Game menu" onPress={onMenu} />
      </span>
    </header>
  );
}

/** The person's two cards, spoken "Your cards: Jack of hearts and 2 of hearts". */
export function YourCards({ you, folded = false }: { readonly you: HoldemYourCards; readonly folded?: boolean }) {
  return (
    <span className={`app-holdem-yours${folded ? " app-holdem-yours--folded" : ""}`}>
      <HoleCards cards={you.cards} size="hole" owner="Your cards" />
    </span>
  );
}

/**
 * The footer status of the play screen, always on screen: the person's two cards, then the changing fact and the hand
 * the cards make now (not once folded).
 */
export function PlayStatus({ you, folded = false, status, stacked = false }: { readonly you: HoldemYourCards; readonly folded?: boolean; readonly status: ReactNode; readonly stacked?: boolean }) {
  return (
    <div className={stacked ? "app-holdem-foot app-holdem-foot--stacked" : "app-holdem-foot"}>
      <YourCards you={you} folded={folded} />
      <div className="app-holdem-foot__status">
        {status}
        {folded ? null : <p className="app-holdem-foot__hand">{you.handName}</p>}
      </div>
    </div>
  );
}

export type ActionMenuProps = {
  readonly choices: readonly HoldemChoice[];
  readonly onChoose: (token: HoldemToken) => void;
  /** Offline or waiting: the menu shows but takes nothing. */
  readonly disabled?: boolean;
  /** The action being sent. */
  readonly busy?: HoldemToken | null;
};

/**
 * The legal actions, each with its verb and amount, always in one order: fold, check or call, bets or the raise, all-in.
 * Fold is dashed; all-in is heavier and goes through a confirm (the host's ConfirmDialog). Compact, for the footer.
 */
export function ActionMenu({ choices, onChoose, disabled = false, busy = null }: ActionMenuProps) {
  return (
    <div className="app-holdem-actions" role="group" aria-label="Your action">
      <ActionRow compact align="stretch">
        {choices.map((choice) => (
          <span key={choice.token} className={`app-holdem-actions__slot app-holdem-actions__slot--${choice.token.replace(":", "-")}`}>
            <AppButton variant="secondary" size="compact" grow disabled={disabled || (busy !== null && busy !== choice.token)} busy={busy === choice.token} onPress={() => onChoose(choice.token)}>
              {choice.label}
            </AppButton>
          </span>
        ))}
      </ActionRow>
    </div>
  );
}

/** Hands won in a series, one ruled row per player, in order. */
export function HandsWonList({ players, label = "Hands won" }: { readonly players: readonly { readonly order: HoldemOrder; readonly name: string; readonly won: string; readonly top?: boolean }[]; readonly label?: string }) {
  return (
    <RuledList label={label}>
      {players.map((player) => (
        <RuledRow key={player.order} lead={<OrderMark order={player.order} />} trailing={<Figure label="Won" value={player.won} tone={player.top ? "mark" : undefined} />}>
          <span className="app-row__title">{player.name}</span>
        </RuledRow>
      ))}
    </RuledList>
  );
}

export type HoldemRecordProps = {
  /** Play passes steps without words; the replay passes steps with them. */
  readonly steps: readonly (HoldemPlayStep | HoldemStep)[];
  /** 1-based index of the step shown; 0 for the deal. */
  readonly current?: number;
  readonly series?: boolean;
  readonly onSelect?: (index: number) => void;
  /** Mark the open cell for a model that is still to act (play). */
  readonly pending?: { readonly street: HoldemStreet; readonly order: HoldemOrder; readonly who: string } | null;
};

type RecordRow = { readonly hand: number; readonly street: HoldemStreet; readonly steps: readonly (HoldemPlayStep | HoldemStep)[] };

const hasWords = (step: HoldemPlayStep | HoldemStep) => typeof step.words === "string" && step.words.length > 0;

/**
 * The actions of a hand or a game: one ruled row per street, its actions in order, each with the mover's numeral.
 * Cells never break inside a word; where the street column and the actions would not both fit, the street goes on
 * its own line above them (styles/apps/holdem.css).
 */
export function HoldemRecord({ steps, current, series = false, onSelect, pending = null }: HoldemRecordProps) {
  const rows: RecordRow[] = [];
  for (const step of steps) {
    const last = rows[rows.length - 1];
    if (last && last.hand === step.hand && last.street === step.street) rows[rows.length - 1] = { ...last, steps: [...last.steps, step] };
    else rows.push({ hand: step.hand, street: step.street, steps: [step] });
  }
  if (pending && (!rows.length || rows[rows.length - 1]!.street !== pending.street)) rows.push({ hand: rows[rows.length - 1]?.hand ?? 1, street: pending.street, steps: [] });
  return (
    <div className="app-holdem-record">
      <NotationList
        label="Actions"
        emptyLine="No actions yet."
        columns="minmax(6.5em, max-content) 1fr"
        items={rows}
        getKey={(row) => `${row.hand}-${row.street}`}
        renderRow={(row, index) => (
          <>
            <NotationCell kind="number" className="app-holdem-record__street">{series ? `Hand ${row.hand}, ${HOLDEM_STREET_NAMES[row.street]}` : HOLDEM_STREET_NAMES[row.street]}</NotationCell>
            <span className="app-holdem-record__actions">
              {row.steps.map((step) => (
                <NotationCell
                  key={step.index}
                  className="app-holdem-record__cell"
                  current={current === step.index}
                  hasWords={hasWords(step)}
                  label={stepSpoken(step, series)}
                  onSelect={onSelect ? () => onSelect(step.index) : undefined}
                >
                  <span className="app-holdem-record__who" aria-hidden="true">{step.order}</span>{step.label}
                </NotationCell>
              ))}
              {pending && index === rows.length - 1 ? <NotationCell pending className="app-holdem-record__cell" label={`${HOLDEM_STREET_NAMES[pending.street]}, ${pending.who}: to act`}><span className="app-holdem-record__who" aria-hidden="true">{pending.order}</span></NotationCell> : null}
            </span>
          </>
        )}
      />
    </div>
  );
}
