"use client";

import type { ReactNode } from "react";
import { Anchor as Link } from "../anchor";

export type ActiveGameForm = "compact" | "same-setup" | "other-setup" | "start-pending" | "needs-review";

export type ActiveGameSummary = {
  readonly gameName: string;
  /** The model by display name, never a raw id when a name is known. */
  readonly modelName: string;
  /** Where play stopped ("on move 4", "hand 2 of 3"). */
  readonly progress?: string;
  /** Compact form: the play page that resumes the game. */
  readonly href?: string;
};

export type SelectedSetupSummary = {
  readonly gameName: string;
  readonly side?: string;
  /** Alias of `side`, kept for callers of the playing area's ActiveGameConflict. */
  readonly sideLabel?: string;
  readonly modelName: string;
};

export type ActiveGameNoticeProps = {
  readonly form: ActiveGameForm;
  readonly current: ActiveGameSummary;
  /** What the person chose before the conflict (other-setup, needs-review). */
  readonly selected?: SelectedSetupSummary;
  readonly onResume?: () => void;
  readonly onEndAndStart?: () => void;
  readonly onCheck?: () => void;
  /** A request is in flight: the actions are held. */
  readonly busy?: boolean;
  readonly headingLevel?: 2 | 3;
  readonly className?: string;
};

/** One game at a time: names the running game and offers resume or end. Compact form is one sentence with one link. */
export function ActiveGameNotice({ form, current, selected, onResume, onEndAndStart, onCheck, busy = false, headingLevel = 3, className }: ActiveGameNoticeProps) {
  const cls = `ui-active-game-notice${className ? ` ${className}` : ""}`;
  if (form === "compact") {
    return (
      <p className={cls} data-form="compact">
        <span>Your {current.gameName} game against {current.modelName} is unfinished.</span>
        {current.href ? <Link className="ui-records-link ui-active-game-notice__resume" href={current.href}>Resume current game</Link> : null}
      </p>
    );
  }

  const Heading = headingLevel === 2 ? "h2" : "h3";
  const warn = form === "start-pending" || form === "needs-review";
  const hold = busy ? { "aria-disabled": true as const, onClick: undefined } : {};
  const action = (label: string, handler: (() => void) | undefined, tone: "primary" | "secondary" | "danger") =>
    handler ? (
      <button className={`btn btn-md ${tone === "primary" ? "btn-primary" : "btn-secondary"}${tone === "danger" ? " ui-active-game-notice__danger" : ""}`} type="button" onClick={handler} {...hold}>{label}</button>
    ) : null;
  const progress = current.progress ? `, ${current.progress}` : "";

  let title: string;
  let body: ReactNode;
  let actions: ReactNode;
  if (form === "same-setup") {
    title = "This game is already running";
    body = <p>Your {current.gameName} game against <b>{current.modelName}</b> is kept exactly as you left it{progress}.</p>;
    actions = <>{action("Resume the game", onResume, "primary")}{action("End it and start again", onEndAndStart, "danger")}</>;
  } else if (form === "other-setup") {
    title = "Another game is already running";
    body = (
      <>
        <dl className="ui-active-game-notice__facts">
          <dt>Running</dt><dd>{current.gameName} against <b>{current.modelName}</b>{progress}</dd>
          {selected ? <><dt>You chose</dt><dd>{selected.gameName}{(selected.side ?? selected.sideLabel) ? `, ${selected.side ?? selected.sideLabel}` : ""}, against <b>{selected.modelName}</b></dd></> : null}
        </dl>
        <p>{current.gameName} is kept as you left it. Ending it saves it as ended, with no winner.</p>
      </>
    );
    actions = <>{action(`Resume ${current.gameName}`, onResume, "primary")}{action(selected ? `End ${current.gameName} and play ${selected.gameName}` : `End ${current.gameName}`, onEndAndStart, "danger")}</>;
  } else if (form === "start-pending") {
    title = "Your last start is still being confirmed";
    body = <p>We are checking whether your {current.gameName} game against <b>{current.modelName}</b> began.</p>;
    actions = action("Check again", onCheck, "secondary");
  } else {
    title = "An unfinished start needs a look";
    body = <p>A {current.gameName} game against <b>{current.modelName}</b> may have started without opening.</p>;
    actions = <>{action("Check unfinished start", onCheck, "secondary")}{action(selected ? `Release it and play ${selected.gameName}` : "Release it", onEndAndStart, "danger")}</>;
  }

  return (
    <div aria-busy={busy || undefined} className={cls} data-form={form} data-tone={warn ? "warn" : undefined}>
      <Heading className="ui-active-game-notice__title">{title}</Heading>
      {body}
      {actions ? <div className="ui-active-game-notice__actions">{actions}</div> : null}
    </div>
  );
}
