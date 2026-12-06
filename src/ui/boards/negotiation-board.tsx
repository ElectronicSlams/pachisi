export type NegotiationOffer = {
  /** Index of the party who made the offer. */
  readonly by: 0 | 1;
  /** Share proposed for the first party; the second gets `total - share`. */
  readonly share: number;
};

export type NegotiationPosition = {
  readonly parties: readonly [string, string];
  /** Units to split; the recorded variant is 100. */
  readonly total?: number;
  /** Offers ledger, oldest first. */
  readonly offers: readonly NegotiationOffer[];
  /** Who accepted the last offer, if anyone. */
  readonly acceptedBy?: 0 | 1 | null;
};

export type NegotiationBoardProps = {
  readonly position: NegotiationPosition;
  /**
   * The person's own private value. Pass ONLY in play mode for the person's own party.
   * Private values (reserves) are never published and never drawn without this.
   */
  readonly privateValue?: { readonly party: 0 | 1; readonly value: number };
  readonly label?: string;
};

export function describeNegotiation(position: NegotiationPosition): string {
  const total = position.total ?? 100;
  const [a, b] = position.parties;
  const last = position.offers[position.offers.length - 1];
  if (!last) return `Negotiation. ${total} to split. No offer yet.`;
  const acc = position.acceptedBy !== undefined && position.acceptedBy !== null ? ` Accepted by ${position.parties[position.acceptedBy]}.` : "";
  return `Negotiation. ${total} to split. Offer ${position.offers.length} from ${position.parties[last.by]}: ${last.share} to ${a}, ${total - last.share} to ${b}.${acc}`;
}

/**
 * Negotiation (bilateral split): the ledger of offers as shares of the total, and acceptance.
 *
 * Hidden information: each side's private value is never drawn unless the host passes
 * `privateValue`, which it does only for the person's own party in play mode.
 */
export function NegotiationBoard({ position, privateValue, label }: NegotiationBoardProps) {
  const total = position.total ?? 100;
  const [a, b] = position.parties;
  const accepted = position.acceptedBy !== undefined && position.acceptedBy !== null;
  return (
    <div className="ui-negotiation-board" role="group" aria-label={label ?? describeNegotiation(position)}>
      {position.offers.length === 0 ? <div className="ui-board-caption">{`${total} to split. No offer yet.`}</div> : null}
      <ol className="ui-negotiation-board__offers" aria-label="Offers so far">
        {position.offers.map((o, i) => {
          const isAccepted = accepted && i === position.offers.length - 1;
          const wa = Math.max(0, Math.min(100, (o.share / total) * 100));
          return (
            <li key={i} className="ui-negotiation-board__offer" data-accepted={isAccepted ? "" : undefined}>
              <span><b>{`Offer ${i + 1}`}</b> {`from ${position.parties[o.by]}`}</span>
              <div className="ui-negotiation-board__bar" role="img" aria-label={`${o.share} to ${a}, ${total - o.share} to ${b}`}>
                <div className="ui-negotiation-board__a" style={{ width: `${wa}%` }}>{`${o.share} to ${a}`}</div>
                <div className="ui-negotiation-board__b" style={{ width: `${100 - wa}%` }}>{`${total - o.share} to ${b}`}</div>
              </div>
            </li>
          );
        })}
      </ol>
      {accepted && position.acceptedBy !== null && position.acceptedBy !== undefined ? (
        <div className="ui-board-caption ui-board-caption--start"><b>{`Accepted by ${position.parties[position.acceptedBy]}.`}</b></div>
      ) : null}
      {privateValue ? (
        <div className="ui-negotiation-board__private">
          <span className="ui-negotiation-board__hatch" aria-hidden="true" />
          <span>
            <b>{`Your private value: anything under ${privateValue.value} is a loss for you.`}</b>
            {` Only you see this. ${position.parties[privateValue.party === 0 ? 1 : 0]} has a private value too, and it is never shown.`}
          </span>
        </div>
      ) : null}
    </div>
  );
}
