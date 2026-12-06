"use client";

import { useId, useRef, type KeyboardEvent, type PointerEvent, type ReactNode, type WheelEvent } from "react";
import { Avatar, type AvatarProps } from "../avatar";
import { Button } from "../button";
import { Callout } from "../callout";
import { Dialog } from "../dialog";

export type AvatarCrop = {
  /** Horizontal offset of the image centre, in percent of the frame (-50 to 50). */
  readonly x: number;
  /** Vertical offset of the image centre, in percent of the frame (-50 to 50). */
  readonly y: number;
  /** Scale, from minZoom to maxZoom. */
  readonly zoom: number;
};

export type AvatarEditorStatus = "idle" | "uploading" | "removing" | "failed";

export type AvatarEditorProps = {
  readonly open: boolean;
  readonly onClose: () => void;
  /** The photo or initial shown today. */
  readonly current?: AvatarProps;
  /** Whether a photo exists that can be removed. */
  readonly hasPhoto?: boolean;
  /** A preview of the chosen file, made by the host (for example an object URL). */
  readonly previewUrl?: string | null;
  readonly crop: AvatarCrop;
  readonly onCrop: (crop: AvatarCrop) => void;
  readonly accept?: readonly string[];
  /** The limits in words, shown under the buttons. */
  readonly limitsText?: string;
  readonly status?: AvatarEditorStatus;
  readonly error?: ReactNode;
  /** A note about the current photo, e.g. that it came from a sign-in provider. */
  readonly currentNote?: ReactNode;
  readonly minZoom?: number;
  readonly maxZoom?: number;
  /** Receives the chosen file. The host checks type and size, uploads and normalises. */
  readonly onFile: (file: File) => void;
  readonly onSave: () => void;
  readonly onRemove: () => void;
  readonly className?: string;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function AvatarEditor({
  open,
  onClose,
  current,
  hasPhoto = false,
  previewUrl,
  crop,
  onCrop,
  accept = ["image/png", "image/jpeg", "image/webp"],
  limitsText = "PNG, JPEG or WebP, up to 10 MB.",
  status = "idle",
  error,
  currentNote,
  minZoom = 1,
  maxZoom = 3,
  onFile,
  onSave,
  onRemove,
  className = "",
}: AvatarEditorProps) {
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ distance: number; zoom: number } | null>(null);
  const busy = status === "uploading" || status === "removing";
  const cropping = Boolean(previewUrl);

  function update(next: Partial<AvatarCrop>) {
    onCrop({
      x: clamp(next.x ?? crop.x, -50, 50),
      y: clamp(next.y ?? crop.y, -50, 50),
      zoom: clamp(next.zoom ?? crop.zoom, minZoom, maxZoom),
    });
  }

  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 10 : 2;
    const moves: Record<string, Partial<AvatarCrop>> = {
      ArrowLeft: { x: crop.x - step },
      ArrowRight: { x: crop.x + step },
      ArrowUp: { y: crop.y - step },
      ArrowDown: { y: crop.y + step },
      "+": { zoom: crop.zoom + 0.1 },
      "=": { zoom: crop.zoom + 0.1 },
      "-": { zoom: crop.zoom - 0.1 },
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    update(move);
  }

  function onWheel(event: WheelEvent<HTMLDivElement>) {
    update({ zoom: crop.zoom - event.deltaY * 0.002 });
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { distance: Math.hypot(a!.x - b!.x, a!.y - b!.y), zoom: crop.zoom };
    }
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2 && gesture.current) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      update({ zoom: gesture.current.zoom * (distance / Math.max(1, gesture.current.distance)) });
      return;
    }
    const size = event.currentTarget.getBoundingClientRect().width || 1;
    update({ x: crop.x + ((event.clientX - previous.x) / size) * 100, y: crop.y + ((event.clientY - previous.y) / size) * 100 });
  }

  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) gesture.current = null;
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      closeLabel="Close"
      closeDisabled={busy}
      className={`ui-inputs-dialog ui-avatar-editor ${className}`.trim()}
      title="Profile photo"
      footer={(
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="primary" onClick={onSave} disabled={!cropping || busy} aria-busy={status === "uploading" || undefined}>
            {status === "uploading" ? "Uploading…" : "Save photo"}
          </Button>
        </>
      )}
    >
      <div className="ui-avatar-editor__body" data-status={status}>
        {cropping ? (
          <>
            <div
              className="ui-avatar-editor__crop"
              tabIndex={0}
              role="group"
              aria-label="Photo position"
              aria-describedby={`${id}-how`}
              onKeyDown={onKey}
              onWheel={onWheel}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
            >
              <img
                src={previewUrl ?? undefined}
                alt=""
                draggable={false}
                style={{ transform: `translate(${crop.x}%, ${crop.y}%) scale(${crop.zoom})` }}
              />
              <span className="ui-avatar-editor__mask" aria-hidden="true" />
            </div>
            <p className="ui-avatar-editor__hint" id={`${id}-how`}>Drag or use the arrow keys to move the photo. Pinch, scroll or press plus and minus to zoom.</p>
            <label className="ui-avatar-editor__zoom">
              <span>Zoom</span>
              <input
                type="range"
                min={minZoom}
                max={maxZoom}
                step={0.01}
                value={crop.zoom}
                disabled={busy}
                onChange={(event) => update({ zoom: Number(event.currentTarget.value) })}
              />
            </label>
          </>
        ) : (
          <div className="ui-avatar-editor__current">
            <Avatar {...current} size={88} decorative className={`ui-avatar-editor__avatar ${current?.className ?? ""}`.trim()} />
            {currentNote ? <p className="ui-avatar-editor__hint">{currentNote}</p> : null}
          </div>
        )}
        <div className="ui-avatar-editor__actions">
          <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy}>
            {cropping || hasPhoto ? "Choose another photo" : "Choose a photo"}
          </Button>
          <Button variant="ghost" onClick={onRemove} disabled={!hasPhoto || busy} aria-busy={status === "removing" || undefined}>
            {status === "removing" ? "Removing…" : "Remove"}
          </Button>
          <input
            ref={fileRef}
            className="sr-only"
            type="file"
            tabIndex={-1}
            aria-hidden="true"
            accept={accept.join(",")}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              if (file) onFile(file);
              event.currentTarget.value = "";
            }}
          />
        </div>
        <p className="ui-avatar-editor__hint">{limitsText}</p>
        {status === "failed" && error ? <Callout tone="danger">{error}</Callout> : null}
        <span className="sr-only" role="status">{status === "uploading" ? "Uploading photo." : status === "removing" ? "Removing photo." : ""}</span>
      </div>
    </Dialog>
  );
}
