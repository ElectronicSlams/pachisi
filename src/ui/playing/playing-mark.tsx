import type { ReactNode } from "react";
import type { PlayModel } from "./format";
import { labInitials } from "./format";

/** Decorative lab mark: the host's mark image, or lab initials. Hosts may pass their own via `renderMark`. */
export function PlayingMark({ model, renderMark }: { readonly model: PlayModel; readonly renderMark?: (model: PlayModel) => ReactNode }) {
  if (renderMark) return <span aria-hidden="true" className="ui-playing-mark ui-playing-mark--custom">{renderMark(model)}</span>;
  if (model.markUrl) {
    return (
      <span aria-hidden="true" className="ui-playing-mark">
        <img alt="" className="ui-playing-mark__img" decoding="async" height={18} loading="lazy" src={model.markUrl} width={18} />
      </span>
    );
  }
  return <span aria-hidden="true" className="ui-playing-mark">{labInitials(model.providerName)}</span>;
}

/** The person's own round marker ("You"). */
export function PersonMark() {
  return <span aria-hidden="true" className="ui-playing-person">You</span>;
}
