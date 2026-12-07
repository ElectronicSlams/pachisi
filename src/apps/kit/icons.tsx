import type { ReactNode } from "react";

/** Line icons for the app kit. Sized in em so they grow with text. Always decorative: the control carries the label. */
export type AppIconName =
  | "back" | "menu" | "more" | "flip" | "first" | "previous" | "next" | "last" | "play" | "pause"
  | "share" | "list" | "close" | "copy" | "shuffle" | "external" | "down";

const paths: Readonly<Record<AppIconName, ReactNode>> = {
  back: <path d="M15 5l-7 7 7 7" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  more: <><circle cx="5" cy="12" r="1.4" /><circle cx="12" cy="12" r="1.4" /><circle cx="19" cy="12" r="1.4" /></>,
  flip: <path d="M7 4v14M4 15l3 3 3-3M17 20V6M14 9l3-3 3 3" />,
  first: <path d="M6 5v14M18 5l-8 7 8 7" />,
  previous: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  last: <path d="M18 5v14M6 5l8 7-8 7" />,
  play: <path d="M8 5l11 7-11 7z" />,
  pause: <path d="M8 5v14M16 5v14" />,
  share: <path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7" />,
  list: <path d="M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="1" /><path d="M16 8V4H4v12h4" /></>,
  shuffle: <path d="M3 7h3.5c4 0 5 10 9 10H20M3 17h3.5c1.5 0 2.5-1.3 3.5-3M20 7h-4.5c-1.3 0-2.3 1-3.2 2.4M17 4l3 3-3 3M17 14l3 3-3 3" />,
  external: <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />,
  down: <path d="M6 9l6 6 6-6" />,
};

export function AppIcon({ name }: { readonly name: AppIconName }) {
  return (
    <svg className="app-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {paths[name]}
    </svg>
  );
}
