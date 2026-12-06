"use client";

import { useState } from "react";
import { providerInitials } from "../../lib/provider-initials";

export { providerInitials };

export type ProviderMarkProps = {
  readonly providerName: string;
  /** Host-supplied mark (a white SVG, inverted in the light theme by `--mark-filter`). Pachisi bundles no marks. */
  readonly markUrl?: string | null;
  /** Two letters shown when there is no mark or it fails to load. Derived from `providerName` when omitted. */
  readonly initials?: string;
  readonly size?: 18 | 22 | 32;
  /** Decorative by default: the provider or model name is always text beside the mark. */
  readonly decorative?: boolean;
  readonly className?: string;
};

export function ProviderMark({ providerName, markUrl = null, initials, size = 22, decorative = true, className = "" }: ProviderMarkProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(markUrl) && failedUrl !== markUrl;
  const label = decorative ? undefined : providerName;
  const style = { width: size, height: size };
  const classes = `ui-provider-mark ui-provider-mark--${size} ${className}`.trim();
  if (showImage && markUrl) {
    return (
      <span className={classes} style={style} aria-hidden={decorative ? true : undefined} role={decorative ? undefined : "img"} aria-label={label}>
        {/* react-doctor-disable-next-line react-doctor/nextjs-no-img-element */}
        <img alt="" className="ui-provider-mark__img" decoding="async" height={size} loading="lazy" src={markUrl} width={size} onError={() => setFailedUrl(markUrl)} />
      </span>
    );
  }
  return (
    <span className={`${classes} ui-provider-mark--initials`} style={style} aria-hidden={decorative ? true : undefined} role={decorative ? undefined : "img"} aria-label={label}>
      {initials ?? providerInitials(providerName)}
    </span>
  );
}
