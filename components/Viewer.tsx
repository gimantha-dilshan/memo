"use client";

import { ChevronLeft, ChevronRight, Download, FolderInput, Heart, ImageUp, RotateCcw, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { thumbnailAt } from "@/lib/drive/map";
import { mediaUrl } from "@/lib/media-url";
import type { MediaItem } from "@/lib/types";
import { useMediaReady } from "./ServiceWorker";
import Thumbnail from "./Thumbnail";

export interface MediaActions {
  favourite: (items: MediaItem[], value: boolean) => void;
  move: (items: MediaItem[]) => void;
  download: (items: MediaItem[]) => void;
  trash: (items: MediaItem[]) => void;
  restore: (items: MediaItem[]) => void;
  deleteForever: (items: MediaItem[]) => void;
}

interface Props {
  items: MediaItem[];
  index: number;
  trashed: boolean;
  actions: MediaActions;
  /** Given when the viewer is open inside an album. */
  onSetCover?: (item: MediaItem) => void;
  onIndex: (index: number) => void;
  onClose: () => void;
}

export default function Viewer({ items, index, trashed, actions, onSetCover, onIndex, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);
  const item = items[index];

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      node?.close();
      document.body.style.overflow = "";
    };
  }, []);

  if (!item) return null;

  const go = (step: number) => {
    const next = index + step;
    if (next >= 0 && next < items.length) onIndex(next);
  };
  const date = new Date(item.takenAt).toLocaleDateString(undefined, { dateStyle: "long" });
  const size = item.size > 1e6 ? `${(item.size / 1e6).toFixed(1)} MB` : `${Math.ceil(item.size / 1e3)} KB`;
  const button = "icon-btn hover:!bg-white/15";

  return (
    <dialog
      ref={dialog}
      aria-label={item.name}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).tagName === "VIDEO") return;
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
      className="fade-in m-0 h-dvh max-h-none w-screen max-w-none bg-black p-0 text-white backdrop:bg-black"
    >
      {/* The photo's own colours, softly behind it. */}
      {item.thumbnail && (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={item.id} src={item.thumbnail} alt="" referrerPolicy="no-referrer"
          className="fade-in pointer-events-none absolute inset-0 size-full scale-125 object-cover opacity-35 blur-3xl" />
      )}
      <div className="relative flex h-full flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <header className="flex items-center gap-0.5 px-2 py-2 md:gap-1 md:px-4">
          <button className={button} onClick={onClose} aria-label="Close">
            <X />
          </button>
          <div className="mr-auto min-w-0 px-2">
            <p className="truncate text-sm font-semibold">{item.name}</p>
            <p className="truncate text-xs text-white/65">{date} · {size}</p>
          </div>
          {trashed ? (
            <>
              <button className={button} onClick={() => actions.restore([item])} aria-label="Restore" title="Restore">
                <RotateCcw />
              </button>
              <button className={`${button} text-[#ff8a7e]`} onClick={() => actions.deleteForever([item])} aria-label="Delete forever" title="Delete forever">
                <Trash2 />
              </button>
            </>
          ) : (
            <>
              <button className={button} onClick={() => actions.favourite([item], !item.favourite)}
                aria-label="Favourite" aria-pressed={item.favourite}>
                <Heart className={item.favourite ? "fill-current" : ""} />
              </button>
              {onSetCover && (
                <button className={button} onClick={() => onSetCover(item)} aria-label="Set as album cover" title="Set as album cover">
                  <ImageUp />
                </button>
              )}
              <button className={button} onClick={() => actions.move([item])} aria-label="Move to album">
                <FolderInput />
              </button>
              <button className={button} onClick={() => actions.download([item])} aria-label="Download">
                <Download />
              </button>
              <button className={button} onClick={() => actions.trash([item])} aria-label="Delete">
                <Trash2 />
              </button>
            </>
          )}
        </header>

        <div
          className="relative min-h-0 flex-1"
          onTouchStart={(e) => (touchX.current = e.touches.length === 1 ? e.touches[0].clientX : null)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 60) go(dx > 0 ? -1 : 1);
          }}
        >
          <Media key={item.id} item={item} />
          {index > 0 && (
            <button className="icon-btn absolute top-1/2 left-2 hidden -translate-y-1/2 bg-black/50 md:inline-flex"
              onClick={() => go(-1)} aria-label="Previous">
              <ChevronLeft />
            </button>
          )}
          {index < items.length - 1 && (
            <button className="icon-btn absolute top-1/2 right-2 hidden -translate-y-1/2 bg-black/50 md:inline-flex"
              onClick={() => go(1)} aria-label="Next">
              <ChevronRight />
            </button>
          )}
        </div>

        <Filmstrip items={items} index={index} onIndex={onIndex} />
      </div>
    </dialog>
  );
}

function Filmstrip({ items, index, onIndex }: Pick<Props, "items" | "index" | "onIndex">) {
  if (items.length < 2) return null;
  const start = Math.max(0, Math.min(index - 6, items.length - 13));
  return (
    <div className="hidden justify-center gap-1.5 px-4 py-3 md:flex">
      {items.slice(start, start + 13).map((item, i) => (
        <button
          key={item.id}
          className="size-14 cursor-pointer overflow-hidden rounded-lg bg-white/10 opacity-55 outline-offset-2 transition-opacity hover:opacity-100 aria-[current]:opacity-100 aria-[current]:ring-2 aria-[current]:ring-white"
          aria-label={`Show ${item.name}`}
          aria-current={start + i === index || undefined}
          onClick={() => onIndex(start + i)}
        >
          <Thumbnail item={item} />
        </button>
      ))}
    </div>
  );
}

function Media({ item }: { item: MediaItem }) {
  const ready = useMediaReady();
  const [state, setState] = useState<"loading" | "shown" | "failed">("loading");
  const preview = item.thumbnail?.startsWith("blob:") ? item.thumbnail : thumbnailAt(item.thumbnail ?? undefined, 1600);
  const fill = "absolute inset-0 size-full object-contain md:px-20";

  if (item.kind === "video") {
    return state === "failed" ? (
      <p className="grid size-full place-items-center px-8 text-center">
        This video cannot play in your browser. Download it to watch.
      </p>
    ) : ready ? (
      <video className={fill} src={mediaUrl(item)} poster={preview ?? undefined} controls autoPlay playsInline
        onError={() => setState("failed")} />
    ) : (
      <p className="grid size-full place-items-center">Loading…</p>
    );
  }

  return (
    <>
      {preview && state !== "shown" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" referrerPolicy="no-referrer" className={fill} />
      )}
      {ready && state !== "failed" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={mediaUrl(item)} alt={item.name} className={`${fill} ${state === "shown" ? "" : "opacity-0"}`}
          onLoad={() => setState("shown")} onError={() => setState("failed")} />
      )}
      {state === "failed" && (
        <p className="absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-black/70 px-4 py-2 text-sm">
          Full size cannot be shown here. Download the original.
        </p>
      )}
    </>
  );
}
