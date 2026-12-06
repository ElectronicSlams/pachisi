"use client";
import { Tag } from "../tag";
import type { Audience } from "./format";
import { useRovingFocus } from "./use-playing-keys";

export type AudienceControlProps = {
  /** The real stored audience. After a failed save this is still the old value. */
  readonly value: Audience;
  readonly onChange: (value: Audience) => void;
  /**
   * The sentence shown when the audience is "followers": who exactly can open the game. A privacy
   * decision, so there is no default; the host passes the reviewed wording.
   */
  readonly followersStatement: string;
  readonly allowed?: readonly Audience[];
  readonly status?: "idle" | "saving" | "failed";
  /** While saving: the audience being saved, shown as chosen. */
  readonly pendingValue?: Audience | null;
  /** Group name. Defaults to "Who can watch this game". */
  readonly label?: string;
  /**
   * Marks the control as a proposal: the per-game audience switch needs the founder's decision
   * and a privacy review before it ships.
   */
  readonly proposed?: boolean;
};

const LABEL: Record<Audience, string> = { public: "Public", followers: "Followers", only_me: "Only me" };
function audienceLine(audience: Audience, followersStatement: string): string {
  if (audience === "followers") return followersStatement;
  return audience === "public" ? "Anyone can watch this game." : "Only you can watch this game.";
}
const STILL: Record<Audience, string> = { public: "public", followers: "followers only", only_me: "only for you" };

export function AudienceControl({ value, onChange, followersStatement, allowed = ["public", "followers", "only_me"], status = "idle", pendingValue = null, label = "Who can watch this game", proposed = false }: AudienceControlProps) {
  const roving = useRovingFocus(allowed.length);
  const saving = status === "saving";
  const shown = saving && pendingValue ? pendingValue : value;
  const focusIndex = Math.max(0, allowed.indexOf(shown));
  return (
    <div className="ui-audience-control" data-proposed={proposed || undefined} data-status={status}>
      {proposed ? <div className="ui-audience-control__proposed"><Tag tone="draw">Proposed, needs privacy review</Tag></div> : null}
      <div aria-busy={saving || undefined} aria-label={label} className="ui-playing-seg" role="radiogroup">
        {allowed.map((option, index) => (
          <button
            aria-checked={option === shown}
            disabled={saving}
            key={option}
            onClick={() => onChange(option)}
            onKeyDown={(event) => roving.onKeyDown(event, index, (next) => {
              const target = allowed[next];
              if (target) onChange(target);
            })}
            ref={roving.register(index)}
            role="radio"
            tabIndex={index === focusIndex ? 0 : -1}
            type="button"
          >
            {LABEL[option]}
          </button>
        ))}
      </div>
      {saving ? <p className="ui-playing-dim" role="status">Saving…</p> : <p className="ui-playing-dim">{audienceLine(value, followersStatement)}</p>}
      {status === "failed" ? <div className="ui-playing-note ui-playing-note--error" role="alert"><span>That did not save. This game is still {STILL[value]}.</span></div> : null}
    </div>
  );
}
