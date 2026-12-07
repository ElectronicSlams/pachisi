/* Phone frames and walls for the single-game apps. Catalogue only. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "../src/index";
import { AppTheme } from "../src/apps/kit/shell";
import { APP_LIGHT_THEMES, APP_THEMES, APP_THEME_LABELS, type AppThemeName } from "../src/apps/kit/types";
import { SCREEN_GROUP_ORDER, renderScreenState, type ScreenRegistry } from "../src/apps/kit/screens";
import type { FixtureSet } from "./apps-fixtures/types";

export type FrameSize = "390x844" | "320x568";
export const FRAME_SIZES: readonly FrameSize[] = ["390x844", "320x568"];
export const TEXT_SCALES: readonly number[] = [1, 2];

/**
 * Screen-reader-only text: the kit's .app-sr (1 px box, clip rect 0) or a game's own
 * clip-path: inset(50%) box. It is clipped on purpose, so neither it nor anything inside it counts.
 */
function isVisuallyHidden(element: HTMLElement, style: CSSStyleDeclaration): boolean {
  if (element.classList.contains("app-sr")) return true;
  const clip = style.clip.replace(/\s|px/g, "");
  if (style.position === "absolute" || style.position === "fixed") {
    if (clip === "rect(0,0,0,0)") return true;
    if (/^inset\(50%\)$/.test(style.clipPath.replace(/\s/g, ""))) return true;
  }
  const rect = element.getBoundingClientRect();
  return rect.width <= 1 && rect.height <= 1 && style.overflow !== "visible";
}

type Box = { left: number; top: number; right: number; bottom: number };
const intersect = (a: Box, b: Box): Box | null => {
  const box = { left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) };
  return box.right - box.left > 1 && box.bottom - box.top > 1 ? box : null;
};
const snippet = (text: string) => JSON.stringify(text.trim().replace(/\s+/gu, " ").slice(0, 32));

/** The element's own text (its direct text nodes), the line boxes of that text, clipped by every ancestor that clips. */
function ownText(element: Element, device: HTMLElement): { text: string; boxes: Box[] } | null {
  const nodes = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
  if (!nodes.length) return null;
  let clip: Box = device.getBoundingClientRect();
  for (let parent: Element | null = element; parent && device.contains(parent); parent = parent.parentElement) {
    const style = getComputedStyle(parent);
    if (style.overflowX !== "visible" || style.overflowY !== "visible") {
      const next = intersect(clip, parent.getBoundingClientRect());
      if (!next) return null;
      clip = next;
    }
  }
  const boxes: Box[] = [];
  for (const node of nodes) {
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      // The middle of the line: a text range's box is the font's whole content area, which overlaps the
      // next line wherever the line height is tighter than the font (display figures over a label).
      const inset = rect.height * 0.2;
      const box = intersect(clip, { left: rect.left + 1, right: rect.right - 1, top: rect.top + inset, bottom: rect.bottom - inset });
      if (box) boxes.push(box);
    }
  }
  return boxes.length ? { text: nodes.map((node) => node.textContent ?? "").join(" "), boxes } : null;
}

/** Hidden by style: display none is already boxless; this catches visibility and zero opacity up the tree. */
function isInvisible(element: Element, device: HTMLElement): boolean {
  for (let node: Element | null = element; node && device.contains(node); node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.visibility === "hidden" || style.visibility === "collapse" || Number(style.opacity) === 0) return true;
  }
  return false;
}

const opaque = (style: CSSStyleDeclaration) => {
  if (style.backgroundImage !== "none") return true;
  const match = /rgba?\(([^)]+)\)/u.exec(style.backgroundColor);
  if (!match) return false;
  const parts = match[1]!.split(/[ ,/]+/u).filter(Boolean);
  return parts.length < 4 || Number(parts[3]) >= 0.85;
};
const positioned = (style: CSSStyleDeclaration) => style.position !== "static" || style.transform !== "none";
const zIndex = (style: CSSStyleDeclaration) => (style.zIndex === "auto" ? 0 : Number(style.zIndex));
const chain = (element: Element, stop: Element) => {
  const out: Element[] = [];
  for (let node: Element | null = element; node && node !== stop; node = node.parentElement) out.push(node);
  return out;
};

/**
 * Two text elements overlap. It is a real collision unless one paints above the other (a positioned layer:
 * a sheet, a toast, the "more" cue over faded words) and an opaque background in that layer covers the overlap.
 */
function collides(a: Element, b: Element, overlap: Box): boolean {
  let common: Element | null = a.parentElement;
  while (common && !common.contains(b)) common = common.parentElement;
  if (!common) return true;
  const layer = (items: Element[]) => {
    let found: CSSStyleDeclaration | null = null;
    for (const item of items) { const style = getComputedStyle(item); if (positioned(style)) found = style; }
    return found;
  };
  const chainA = chain(a, common), chainB = chain(b, common);
  const layerA = layer(chainA), layerB = layer(chainB);
  if (!layerA && !layerB) return true;
  let upper: Element[];
  if (layerA && !layerB) upper = chainA;
  else if (layerB && !layerA) upper = chainB;
  else {
    const za = zIndex(layerA!), zb = zIndex(layerB!);
    upper = za !== zb ? (za > zb ? chainA : chainB) : (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? chainB : chainA);
  }
  const covers = upper.some((item) => {
    if (!opaque(getComputedStyle(item))) return false;
    const rect = item.getBoundingClientRect();
    return rect.left <= overlap.left + 1 && rect.right >= overlap.right - 1 && rect.top <= overlap.top + 1 && rect.bottom >= overlap.bottom - 1;
  });
  return !covers;
}

let measureContext: CanvasRenderingContext2D | null = null;
function chWidth(style: CSSStyleDeclaration): number {
  measureContext ??= document.createElement("canvas").getContext("2d");
  if (!measureContext) return parseFloat(style.fontSize) * 0.5;
  measureContext.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  return measureContext.measureText("0").width;
}

/**
 * Problems in one frame, after layout. Visually hidden text is skipped.
 * - outside the frame, or clipped sideways (an element that hides its overflow and holds wider content;
 *   a single line cut with an ellipsis is a cue, not a clip);
 * - text over text: the line boxes of two text elements, neither inside the other, overlap and no opaque
 *   layer covers one of them. Mark an intentionally layered element (board marks over a board) with
 *   data-app-layered="true": it and everything inside it are left out of this check;
 * - hidden under the footer: a body that does not scroll holds text below its bottom edge, or a sticky or
 *   fixed footer inside a body that does not scroll covers text;
 * - narrow text: a block narrower than 2ch holding a word of three or more letters (one letter per line).
 */
function findOverflow(device: HTMLElement): string[] {
  const box = device.getBoundingClientRect();
  const out: string[] = [];
  const hidden: HTMLElement[] = [];
  const texts: { element: Element; text: string; boxes: Box[]; layered: boolean }[] = [];
  const footers: Element[] = [];
  for (const element of device.querySelectorAll<HTMLElement>("*")) {
    if (hidden.some((root) => root.contains(element))) continue;
    if (isVisuallyHidden(element, getComputedStyle(element))) { hidden.push(element); continue; }
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    if (rect.right > box.right + 1 || rect.left < box.left - 1) out.push(describe(element, "outside the frame"));
    const style = getComputedStyle(element);
    if (style.position === "sticky" || style.position === "fixed") footers.push(element);
    // Text inputs scroll their own value by design.
    if (element.matches("input, textarea")) continue;
    const ellipsis = style.textOverflow === "ellipsis" && style.whiteSpace === "nowrap";
    if (!ellipsis && (style.overflowX === "hidden" || style.overflowX === "clip") && element.scrollWidth > element.clientWidth + 1) out.push(describe(element, "clipped sideways"));
    const own = ownText(element, device);
    if (!own || isInvisible(element, device)) continue;
    texts.push({ element, ...own, layered: Boolean(element.closest("[data-app-layered='true']")) });
    if (style.whiteSpace !== "nowrap" && /\p{L}{3,}/u.test(own.text)) {
      let block: Element = element;
      while (getComputedStyle(block).display.startsWith("inline") && !getComputedStyle(block).display.startsWith("inline-") && block.parentElement) block = block.parentElement;
      const blockStyle = getComputedStyle(block);
      const width = block.getBoundingClientRect().width - parseFloat(blockStyle.paddingLeft) - parseFloat(blockStyle.paddingRight);
      if (width < 2 * chWidth(style)) out.push(describe(element, `narrow text (${Math.round(width)} px) ${snippet(own.text)}`));
    }
  }
  // Text over text.
  for (let i = 0; i < texts.length; i += 1) {
    const a = texts[i]!;
    if (a.layered) continue;
    for (let j = i + 1; j < texts.length; j += 1) {
      const b = texts[j]!;
      if (b.layered || a.element.contains(b.element) || b.element.contains(a.element)) continue;
      const overlap = a.boxes.flatMap((x) => b.boxes.map((y) => intersect(x, y))).find((item): item is Box => item !== null);
      if (overlap && collides(a.element, b.element, overlap)) out.push(`text over text: ${describe(a.element, snippet(a.text))} and ${describe(b.element, snippet(b.text))}`);
    }
  }
  // Hidden under the footer.
  for (const body of device.querySelectorAll<HTMLElement>(".app-shell__body")) {
    const style = getComputedStyle(body);
    const scrolls = (style.overflowY === "auto" || style.overflowY === "scroll") && body.scrollHeight > body.clientHeight + 1;
    if (scrolls) continue;
    const edge = body.getBoundingClientRect();
    const under = footers.filter((footer) => body.contains(footer));
    for (const item of body.querySelectorAll("*")) {
      if (hidden.some((root) => root.contains(item)) || under.some((footer) => footer.contains(item)) || isInvisible(item, device)) continue;
      // Text inside its own scroller (reasoning, a record) is reached by scrolling that box.
      let inner = false;
      for (let parent = item.parentElement; parent && parent !== body; parent = parent.parentElement) if (getComputedStyle(parent).overflowY !== "visible") { inner = true; break; }
      if (inner) continue;
      const nodes = [...item.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
      if (!nodes.length) continue;
      const lines = nodes.flatMap((node) => { const range = document.createRange(); range.selectNodeContents(node); return [...range.getClientRects()]; });
      if (lines.some((line) => line.width > 0 && line.top >= edge.bottom - 1)) { out.push(describe(item, `hidden under the footer ${snippet(item.textContent ?? "")}`)); continue; }
      const covered = under.find((footer) => { const rect = footer.getBoundingClientRect(); return lines.some((line) => intersect(line, rect)); });
      if (covered) out.push(describe(item, `under the sticky footer ${snippet(item.textContent ?? "")}`));
    }
  }
  return [...new Set(out)];
}
const describe = (element: Element, what: string) => `${element.tagName.toLowerCase()}.${[...element.classList].join(".")} ${what}`;

export type AppsFrameProps = {
  readonly size: FrameSize;
  readonly textScale: number;
  readonly theme: AppThemeName;
  readonly caption: string;
  readonly children: ReactNode;
  /** The screen and state this frame shows, as data attributes, so a script can find and name it. */
  readonly screenId?: string;
  readonly stateId?: string;
};

/** One phone at real size. Marks itself data-overflow="true" (red outline) if anything spills. */
export function AppsFrame({ size, textScale, theme, caption, children, screenId, stateId }: AppsFrameProps) {
  const [width, height] = size.split("x").map(Number) as [number, number];
  const device = useRef<HTMLDivElement>(null);
  const [problems, setProblems] = useState<string[]>([]);
  useEffect(() => {
    const element = device.current;
    if (!element) return;
    const check = () => setProblems(findOverflow(element));
    const frame = requestAnimationFrame(check);
    document.fonts?.ready.then(check).catch(() => {});
    return () => cancelAnimationFrame(frame);
  }, [children, size, textScale, theme]);
  const style = { width, height, "--app-text-scale": String(textScale), "--app-safe-top": size === "390x844" ? "47px" : "20px", "--app-safe-bottom": size === "390x844" ? "34px" : "0px" } as CSSProperties;
  return (
    <figure className="catalogue-apps-frame" data-screen-id={screenId} data-state-id={stateId} data-app-frame={size} data-text-scale={textScale} data-theme={theme} data-overflow={problems.length ? "true" : "false"} data-problems={problems.length} title={problems.join("\n") || undefined}>
      <figcaption><b>{caption}</b><span>{size.replace("x", " × ")} · {textScale * 100}% · {APP_THEME_LABELS[theme]}{problems.length ? ` · ${problems.length} problem${problems.length === 1 ? "" : "s"}` : ""}</span></figcaption>
      <div className="catalogue-apps-device" ref={device} style={style}>
        <AppTheme theme={theme}>{children}</AppTheme>
      </div>
    </figure>
  );
}

export type AppsWallProps = {
  readonly id: string;
  readonly title: string;
  readonly screens: ScreenRegistry;
  readonly fixtures: FixtureSet;
};

type Pick = "all" | FrameSize;
type TextPick = "all" | "1" | "2";

/**
 * A wall is hundreds of phones, so it mounts only when asked for: by its section's address
 * (`#apps-chess`), by the catalogue's own navigation, or by the button. The catalogue page
 * stays light until then.
 */
export function AppsWall(props: AppsWallProps) {
  const [open, setOpen] = useState(() => typeof window !== "undefined" && window.location.hash === `#${props.id}`);
  useEffect(() => {
    const onHash = () => { if (window.location.hash === `#${props.id}`) setOpen(true); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [props.id]);
  if (!open) return <div className="catalogue-apps-wall" id={`${props.id}-wall`}><Button variant="secondary" onClick={() => setOpen(true)}>Show {props.title} screens</Button></div>;
  return <AppsWallOpen {...props} />;
}

/** Every screen and state of one app: each in a light and a dark theme, at both sizes and both text scales. */
function AppsWallOpen({ id, title, screens, fixtures }: AppsWallProps) {
  const [light, setLight] = useState<AppThemeName>("classic-light");
  const [dark, setDark] = useState<AppThemeName>("classic-dark");
  const [size, setSize] = useState<Pick>("all");
  const [text, setText] = useState<TextPick>("all");
  const sorted = [...screens].sort((a, b) => SCREEN_GROUP_ORDER.indexOf(a.group) - SCREEN_GROUP_ORDER.indexOf(b.group));
  const sizes = size === "all" ? FRAME_SIZES : [size];
  const scales = text === "all" ? TEXT_SCALES : [Number(text)];
  const darkThemes = APP_THEMES.filter((theme) => !APP_LIGHT_THEMES.includes(theme));
  return (
    <div className="catalogue-apps-wall" id={`${id}-wall`}>
      <div className="catalogue-apps-controls">
        <label>Light theme<select className="input" value={light} onChange={(event) => setLight(event.target.value as AppThemeName)}>{APP_LIGHT_THEMES.map((theme) => <option key={theme} value={theme}>{APP_THEME_LABELS[theme]}</option>)}</select></label>
        <label>Dark theme<select className="input" value={dark} onChange={(event) => setDark(event.target.value as AppThemeName)}>{darkThemes.map((theme) => <option key={theme} value={theme}>{APP_THEME_LABELS[theme]}</option>)}</select></label>
        <label>Frames<select className="input" value={size} onChange={(event) => setSize(event.target.value as Pick)}><option value="all">Both sizes</option>{FRAME_SIZES.map((item) => <option key={item} value={item}>{item.replace("x", " × ")}</option>)}</select></label>
        <label>Text<select className="input" value={text} onChange={(event) => setText(event.target.value as TextPick)}><option value="all">100% and 200%</option><option value="1">100%</option><option value="2">200%</option></select></label>
      </div>
      {!sorted.length ? <p className="catalogue-apps-none">{title}: no screens registered yet.</p> : null}
      {sorted.map((screen) => {
        const entry = fixtures.find((item) => item.screenId === screen.id);
        if (!entry?.states.length) return <p key={screen.id} className="catalogue-apps-none" data-missing-fixtures={screen.id}>{screen.name}: no fixtures.</p>;
        return (
          <section key={screen.id} className="catalogue-apps-screen" aria-label={screen.name}>
            <h4>{screen.name} <code>{screen.id}</code></h4>
            {entry.states.map((state) => (
              <div key={state.id} className="catalogue-apps-row">
                {(state.theme ? [state.theme] : [light, dark]).flatMap((theme) => sizes.flatMap((frame) => scales.map((scale) => (
                  <AppsFrame key={`${theme}-${frame}-${scale}`} size={frame} textScale={scale} theme={theme} caption={state.label} screenId={screen.id} stateId={state.id}>
                    {renderScreenState(screen, state)}
                  </AppsFrame>
                ))))}
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}
