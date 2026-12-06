import type { ReactNode } from "react";
import { providerInitials } from "../../lib/provider-initials";
import { Anchor } from "../anchor";
import type { ParticipantResult, PlateFigure, SideMark, WatchParticipant } from "./types";

/** The side mark: a disc for colour sides, a lettered tag for seats. Decorative; the side name carries the meaning. */
export function SideMarkGlyph({ mark }: { readonly mark: SideMark | undefined }) {
  if (!mark) return null;
  if (mark.kind === "disc") return <span aria-hidden="true" className={`ui-side-mark ui-side-mark--${mark.color}`} />;
  return <span aria-hidden="true" className="ui-side-mark ui-side-mark--tag">{mark.text}</span>;
}

const RESULT_WORDS = { won: "Won", lost: "Lost", drew: "Drew", folded: "Folded" } as const;

export function participantResultText(result: ParticipantResult): string {
  return typeof result === "string" ? RESULT_WORDS[result] : result.text;
}

function resultDims(result: ParticipantResult | undefined): boolean {
  if (!result) return false;
  if (typeof result === "string") return result === "lost" || result === "folded";
  return result.dim === true;
}

export type ParticipantPlateProps = {
  readonly participant: WatchParticipant;
  /** Name with a seat number, when the host needs to tell two seats of one model apart. Defaults to `participant.name`. */
  readonly label?: string;
  /** Figures read from the public state at this step. */
  readonly figures?: readonly PlateFigure[];
  /** Shown only when the host passes it (at the final step of a replay). */
  readonly result?: ParticipantResult;
  /** A short note beside the name in the compact form ("to move", "won"). Never "thinking" or "waiting" in a replay. */
  readonly note?: string;
  /** Replaces the default provider mark (initials or host image), for example with an identity-area ProviderMark. */
  readonly providerMark?: ReactNode;
  /** "line" is the match viewer plate; "compact" is the one-line seat used in the home player and rows. */
  readonly variant?: "line" | "compact";
  readonly className?: string;
};

/** One participant in a match: side mark, name, side name, provider mark, figures and result. A line of text, not a card. */
export function ParticipantPlate({ participant, label, figures, result, note, providerMark, variant = "line", className = "" }: ParticipantPlateProps) {
  const name = label ?? participant.name;
  const nameClass = `ui-participant-plate__name${participant.raw ? " ui-participant-plate__name--raw" : ""}`;
  const nameNode = participant.href ? <Anchor className={nameClass} href={participant.href}>{name}</Anchor> : <span className={nameClass}>{name}</span>;
  const provider = providerMark ?? (participant.provider ? (
    participant.provider.markUrl ? (
      <img alt="" aria-hidden="true" className="ui-participant-plate__provider" decoding="async" height={22} loading="lazy" src={participant.provider.markUrl} title={participant.provider.name} width={22} />
    ) : (
      <span aria-hidden="true" className="ui-participant-plate__provider" title={participant.provider.name}>{providerInitials(participant.provider.name)}</span>
    )
  ) : null);
  const figureText = figures && figures.length ? figures.map((figure) => `${figure.label} ${figure.value}`).join(" · ") : null;
  return (
    <div className={`ui-participant-plate ui-participant-plate--${variant} ${className}`.trim()} data-dim={resultDims(result) ? "true" : undefined} data-seat={participant.seat}>
      <SideMarkGlyph mark={participant.mark} />
      <span className="ui-participant-plate__id">
        {nameNode}
        <span className="ui-participant-plate__side">{participant.sideName}</span>
        {variant === "compact" && note ? <span className="ui-participant-plate__note">{note}</span> : null}
      </span>
      {variant === "line" ? provider : null}
      {figureText ? <span className="ui-participant-plate__figure">{figureText}</span> : null}
      {result ? <span className="ui-participant-plate__result">{participantResultText(result)}</span> : null}
    </div>
  );
}
