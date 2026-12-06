"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ModelIdentity } from "../../lib/model-identity";
import { Anchor } from "../anchor";
import { ProviderMark } from "./provider-mark";

export type ModelAliasNote = {
  /** The bold lead, e.g. "“latest” is a moving name." */
  readonly lead: string;
  readonly body: string;
};

export type ModelIdentityBlockProps = {
  readonly identity: ModelIdentity;
  /** The model has no display name: `identity.name` is its raw id and is set in mono. */
  readonly rawName?: boolean;
  /** Present for alias ids (`-latest`). Part of the identity, placed before the summary. */
  readonly alias?: ModelAliasNote;
  /** One plain sentence on what this model is here. */
  readonly summary?: string;
  /** The provider page; the maker line is plain text without it. */
  readonly providerHref?: string;
  /** Shows "Copy id" beside the id. */
  readonly copyable?: boolean;
  /** Called after the id is written to the clipboard. */
  readonly onCopy?: (id: string) => void;
  /** Follow and any other actions (FollowControl). */
  readonly actions?: ReactNode;
  /** Right-hand column, normally the model form of PlayAction. */
  readonly aside?: ReactNode;
  readonly size?: "page" | "panel";
  readonly headingLevel?: 1 | 2 | 3;
  readonly className?: string;
};

type CopyState = "idle" | "copied" | "failed";

export function ModelIdentityBlock({ identity, rawName = false, alias, summary, providerHref, copyable = true, onCopy, actions, aside, size = "page", headingLevel = 1, className = "" }: ModelIdentityBlockProps) {
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const Heading = headingLevel === 1 ? "h1" : headingLevel === 2 ? "h2" : "h3";

  async function copyId() {
    let next: CopyState = "failed";
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(identity.id);
        next = "copied";
        onCopy?.(identity.id);
      }
    } catch {
      next = "failed";
    }
    setCopyState(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopyState("idle"), 2000);
  }

  const maker = (
    <>
      <ProviderMark providerName={identity.providerName} markUrl={identity.markUrl} size={22} />
      {identity.providerName}
    </>
  );

  return (
    <section className={`ui-model-identity ui-model-identity--${size}${aside ? "" : " ui-model-identity--solo"} ${className}`.trim()}>
      <div className="ui-model-identity__main">
        {providerHref ? <Anchor className="ui-model-identity__maker" href={providerHref}>{maker}</Anchor> : <span className="ui-model-identity__maker">{maker}</span>}
        <Heading className={`ui-model-identity__name${rawName ? " ui-model-identity__name--raw" : ""}`}>{identity.name}</Heading>
        <p className="ui-model-identity__idline">
          <span>{identity.id}</span>
          {copyable ? (
            <button className="ui-model-identity__copy" type="button" onClick={copyId}>
              {copyState === "copied" ? "Copied" : copyState === "failed" ? "Copy failed" : "Copy id"}
            </button>
          ) : null}
          <span className="sr-only" aria-live="polite">{copyState === "copied" ? "Id copied" : copyState === "failed" ? "The id could not be copied" : ""}</span>
        </p>
        {alias ? <p className="ui-model-identity__alias" role="note"><strong>{alias.lead}</strong> {alias.body}</p> : null}
        {summary ? <p className="ui-model-identity__what">{summary}</p> : null}
        {actions ? <div className="ui-model-identity__actions">{actions}</div> : null}
      </div>
      {aside ? <div className="ui-model-identity__aside">{aside}</div> : null}
    </section>
  );
}
