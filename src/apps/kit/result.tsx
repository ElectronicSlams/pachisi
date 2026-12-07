"use client";

import type { ReactNode } from "react";
import { copiedLine, Toast } from "./overlays";
import { RuledList, RuledRow } from "./rows";
import { AppButton } from "./shell";
import type { AppDate, AppThemeChoice } from "./types";

export type ResultAction = { readonly label: string; readonly onPress?: () => void; readonly href?: string };

export type CopyAction = {
  /** The format, which is also the confirmation's first word: "PGN", "FEN", "SGF". */
  readonly format: string;
  /** Control label: "Copy the game as PGN". */
  readonly label: string;
  readonly onCopy: () => void;
};

export type ResultOutcome = "won" | "lost" | "drawn" | "no-result";

export type ResultBlockProps = {
  readonly outcome: ResultOutcome;
  /** The result sentence, in the app's voice: "You won. Somewhere, a datacenter is embarrassed." */
  readonly sentence: string;
  /** How it ended, as a fact: "Checkmate, move 43." */
  readonly ending?: string;
  /** Game-specific slot: final position, final count, series score. */
  readonly children?: ReactNode;
  /** Usually "Play <Game>" again. */
  readonly primary: ResultAction;
  /** Usually "Read the replay". */
  readonly secondary?: ResultAction;
  readonly copies?: readonly CopyAction[];
  /** Format just copied; shows the one confirmation wording ("PGN copied."). */
  readonly copiedFormat?: string | null;
  readonly headingLevel?: 1 | 2;
  /** Language of the sentence, for hyphenation when a word is wider than the line. Default "en-GB". */
  readonly lang?: string;
};

/** The end of a game: sentence, how it ended, the actions, then the game's slot, so "Play <Game>" is on screen first. */
export function ResultBlock({ outcome, sentence, ending, children, primary, secondary, copies = [], copiedFormat, headingLevel = 1, lang = "en-GB" }: ResultBlockProps) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  return (
    <section className={`app-result app-result--${outcome} app-settle`}>
      <Heading className="app-result__sentence" lang={lang}>{sentence}</Heading>
      {ending ? <p className="app-result__ending">{ending}</p> : null}
      <div className="app-result__actions">
        <AppButton href={primary.href} onPress={primary.onPress ? () => primary.onPress?.() : undefined}>{primary.label}</AppButton>
        {secondary ? <AppButton variant="secondary" href={secondary.href} onPress={secondary.onPress ? () => secondary.onPress?.() : undefined}>{secondary.label}</AppButton> : null}
      </div>
      {children ? <div className="app-result__body">{children}</div> : null}
      {copies.length ? <CopyActions copies={copies} /> : null}
      {copiedFormat ? <Toast>{copiedLine(copiedFormat)}</Toast> : null}
    </section>
  );
}

/** Copy controls as ruled rows. Confirmation is always copiedLine(format). */
export function CopyActions({ copies }: { readonly copies: readonly CopyAction[] }) {
  return (
    <RuledList>
      {copies.map((copy) => (
        <RuledRow key={copy.format} onPress={copy.onCopy} trailing={<span className="app-mono">{copy.format}</span>}>{copy.label}</RuledRow>
      ))}
    </RuledList>
  );
}

export type ShareImageFrameProps = {
  readonly gameName: string;
  readonly outcome: "won" | "lost" | "drawn";
  /** The result sentence. */
  readonly sentence: string;
  /** "You against Atlas 2". */
  readonly players: string;
  readonly date: AppDate;
  /** The board or final position, drawn by the game. */
  readonly board?: ReactNode;
  /** A model's own words from the replay, and whose they are. Marked as reasoning. */
  readonly quote?: { readonly words: string; readonly speaker: string };
  /** The eSlams wordmark element from the host (pachisi ships logo-light/logo-dark). */
  readonly wordmark?: ReactNode;
  readonly theme?: AppThemeChoice;
  /** Slot under the players line: a list of players, a final count, a series score. Drawn by the game. */
  readonly detail?: ReactNode;
  /**
   * Size the board child to the frame's free box. "square": a square that fits both the free height and
   * the width (boards). "fill": the whole free box (a table or a duel that lays itself out). Unset: the
   * child sizes itself, as before.
   */
  readonly boardShape?: "square" | "fill";
  /** A line under the caption, such as the person's handle. */
  readonly handle?: ReactNode;
  /** A line at the foot of the frame: the app wordmark line "eSlams Chess", and the replay line when public. */
  readonly foot?: ReactNode;
};

/**
 * The share image: a fixed 4:5 frame the host rasterises. It scales as a whole: its type follows its own
 * width (16 px at 358 px wide), never the phone's text setting. Give it a width; it keeps its proportions.
 */
export function ShareImageFrame({ gameName, outcome, sentence, players, date, board, quote, wordmark, theme = "classic-light", detail, boardShape, handle, foot }: ShareImageFrameProps) {
  return (
    <figure className={`app-share app-share--${outcome} app-theme-${theme}`} aria-label={`${gameName}. ${sentence}`}>
      <div className="app-share__inner">
      <div className="app-share__head">
        <span className="app-share__game">{gameName}</span>
        <time dateTime={date.iso}>{date.label}</time>
      </div>
      {board ? <div className={`app-share__board${boardShape ? ` app-share__board--${boardShape}` : ""}`}>{board}</div> : null}
      {quote ? (
        <blockquote className="app-share__quote" data-reasoning="true">
          <p>{quote.words}</p>
          <footer>{quote.speaker}</footer>
        </blockquote>
      ) : null}
      <figcaption className="app-share__caption">
        <span className="app-share__sentence">{sentence}</span>
        <span className="app-share__players">{players}</span>
        {detail ? <span className="app-share__detail">{detail}</span> : null}
        {handle ? <span className="app-share__handle">{handle}</span> : null}
      </figcaption>
      {foot ? <div className="app-share__foot">{foot}</div> : null}
      {wordmark ? <div className="app-share__mark">{wordmark}</div> : null}
      </div>
    </figure>
  );
}
