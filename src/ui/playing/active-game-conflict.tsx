"use client";
import { ActiveGameNotice, type ActiveGameSummary, type SelectedSetupSummary } from "../records/active-game-notice";

/*
 * ActiveGameConflict is the play-page name for the records area's ActiveGameNotice. The notice is
 * the one implementation; this wrapper keeps the play page's prop shape (`onRelease`, `progress`
 * without "on") and maps it onto the notice.
 */
export type { ActiveGameSummary, SelectedSetupSummary };

export type ActiveGameConflictProps =
  | {
      /** The chosen setup is the running game. */
      readonly form: "same-setup";
      readonly current: ActiveGameSummary;
      readonly onResume: () => void;
      readonly onEndAndStart: () => void;
      readonly busy?: boolean;
      readonly headingLevel?: 2 | 3;
    }
  | {
      /** Another game is running. */
      readonly form: "other-setup";
      readonly current: ActiveGameSummary;
      readonly selected: SelectedSetupSummary;
      readonly onResume: () => void;
      readonly onEndAndStart: () => void;
      readonly busy?: boolean;
      readonly headingLevel?: 2 | 3;
    }
  | {
      /** The last start is unconfirmed: still being checked ("start-pending") or needing a look ("needs-review"). */
      readonly form: "start-pending" | "needs-review";
      readonly current: ActiveGameSummary;
      readonly onCheck: () => void;
      /** needs-review only: release the unfinished start and play the chosen game. */
      readonly onRelease?: () => void;
      readonly busy?: boolean;
      readonly headingLevel?: 2 | 3;
    };

export function ActiveGameConflict(props: ActiveGameConflictProps) {
  const { current, busy, headingLevel } = props;
  if (props.form === "same-setup") {
    const progress = current.progress ? `on ${current.progress}` : undefined;
    return <ActiveGameNotice busy={busy} current={{ ...current, progress }} form="same-setup" headingLevel={headingLevel} onEndAndStart={props.onEndAndStart} onResume={props.onResume} />;
  }
  if (props.form === "other-setup") {
    return <ActiveGameNotice busy={busy} current={current} form="other-setup" headingLevel={headingLevel} onEndAndStart={props.onEndAndStart} onResume={props.onResume} selected={props.selected} />;
  }
  if (props.form === "start-pending") {
    return <ActiveGameNotice busy={busy} current={current} form="start-pending" headingLevel={headingLevel} onCheck={props.onCheck} />;
  }
  return (
    <ActiveGameNotice
      busy={busy}
      current={current}
      form="needs-review"
      headingLevel={headingLevel}
      onCheck={props.onCheck}
      onEndAndStart={props.onRelease}
      selected={props.onRelease ? { gameName: current.gameName, modelName: current.modelName } : undefined}
    />
  );
}
