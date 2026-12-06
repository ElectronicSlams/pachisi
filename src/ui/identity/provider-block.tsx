import type { ReactNode } from "react";
import type { ModelIdentity } from "../../lib/model-identity";
import { Anchor } from "../anchor";
import { ProviderMark } from "./provider-mark";

export type ProviderModelRow = {
  readonly identity: ModelIdentity;
  readonly href: string;
  /** For played models, the latest result in words; otherwise a short note (alias, certified route). */
  readonly detail?: string;
  readonly status: "playable" | "not-offered";
};

export type ProviderInfo = {
  readonly name: string;
  readonly slug: string;
  readonly markUrl?: string | null;
};

export type ProviderBlockProps = {
  readonly provider: ProviderInfo;
  /** `head`: the top of the provider page with its two model lists. `item`: one entry in the providers index. */
  readonly form?: "head" | "item";
  /** Provider page (item form). */
  readonly href?: string;
  /** Providers index (head form), drawn as the line above the name. */
  readonly indexHref?: string;
  readonly summary?: string;
  /** Follow (FollowControl). */
  readonly actions?: ReactNode;
  /** Models with a published match, most recent match first, as ordered by the host. */
  readonly played?: readonly ProviderModelRow[];
  /** Models in the catalogue with no match yet, by name. */
  readonly unplayed?: readonly ProviderModelRow[];
  readonly className?: string;
};

const STATUS_LABEL = { playable: "Playable now", "not-offered": "Not offered for play now" } as const;

function ModelRows({ rows }: { readonly rows: readonly ProviderModelRow[] }) {
  return (
    <ul className="ui-provider-block__list">
      {rows.map((row) => (
        <li className="ui-provider-block__row" key={row.identity.id}>
          <div className="ui-provider-block__row-name">
            <Anchor href={row.href}>{row.identity.name}</Anchor>
            <span className="ui-provider-block__row-id mono">{row.identity.id}</span>
          </div>
          {row.detail ? <p className="ui-provider-block__row-detail">{row.detail}</p> : <span />}
          <span className="ui-provider-block__row-status">{STATUS_LABEL[row.status]}</span>
        </li>
      ))}
    </ul>
  );
}

export function ProviderBlock({ provider, form = "head", href, indexHref, summary, actions, played = [], unplayed = [], className = "" }: ProviderBlockProps) {
  if (form === "item") {
    return (
      <article className={`ui-provider-block ui-provider-block--item ${className}`.trim()}>
        <ProviderMark providerName={provider.name} markUrl={provider.markUrl ?? null} size={32} />
        <div className="ui-provider-block__item-main">
          <h3 className="ui-provider-block__item-name">{href ? <Anchor href={href}>{provider.name}</Anchor> : provider.name}</h3>
          <span className="ui-provider-block__row-id mono">{provider.slug}</span>
          {summary ? <p className="ui-provider-block__row-detail">{summary}</p> : null}
        </div>
        {actions ? <div className="ui-provider-block__item-actions">{actions}</div> : null}
      </article>
    );
  }
  return (
    <div className={`ui-provider-block ui-provider-block--head ${className}`.trim()}>
      <section className="ui-provider-block__head">
        {indexHref ? <Anchor className="ui-provider-block__index" href={indexHref}>Providers</Anchor> : null}
        <h1 className="ui-provider-block__name">
          <ProviderMark providerName={provider.name} markUrl={provider.markUrl ?? null} size={32} />
          <span>{provider.name}</span>
        </h1>
        <p className="ui-provider-block__slug mono">{provider.slug}</p>
        {summary ? <p className="ui-provider-block__what">{summary}</p> : null}
        {actions ? <div className="ui-provider-block__actions">{actions}</div> : null}
      </section>
      {played.length > 0 ? (
        <section className="ui-provider-block__section">
          <h2 className="ui-provider-block__h2">Have played here</h2>
          <p className="ui-provider-block__sub">Most recent match first.</p>
          <ModelRows rows={played} />
        </section>
      ) : null}
      {unplayed.length > 0 ? (
        <section className="ui-provider-block__section">
          <h2 className="ui-provider-block__h2">No matches yet</h2>
          <p className="ui-provider-block__sub">In the catalogue, by name.</p>
          <ModelRows rows={unplayed} />
        </section>
      ) : null}
    </div>
  );
}
