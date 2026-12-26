"use client";

import { Check, Download, FolderHeart, FolderInput, Heart, Images, Play, RotateCcw, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api-client";
import { downloadAll } from "@/lib/media-url";
import type { Album, MediaItem, MediaPage, MediaPatch } from "@/lib/types";
import { useViewPrefs, type ViewPrefs } from "@/lib/view-prefs";
import { useDialogs } from "./Dialogs";
import EmptyState from "./EmptyState";
import PageHeader from "./PageHeader";
import { useMediaReady } from "./ServiceWorker";
import Thumbnail from "./Thumbnail";
import { UPLOADED_EVENT } from "./Uploads";
import ViewMenu from "./ViewMenu";
import Viewer, { type MediaActions } from "./Viewer";

interface Props {
  title?: string;
  back?: { href: string; label: string };
  /** Shown above the photos and scrolls with them. */
  hero?: React.ReactNode;
  albumId?: string;
  favourites?: boolean;
  trashed?: boolean;
  /** Runs after files were changed, moved or deleted. */
  onChanged?: () => void;
  onSetCover?: (item: MediaItem) => void;
  empty: { title: string; text: string };
}

// Rows of photos in their own shape, or a grid of squares.
const LAYOUT = {
  original: "flex flex-wrap gap-1 md:gap-1.5",
  square: "grid grid-cols-[repeat(auto-fill,minmax(calc(var(--row)*0.8),1fr))] gap-1 md:gap-1.5",
};
const SIZE = {
  small: "[--row:76px] md:[--row:124px]",
  medium: "[--row:118px] md:[--row:208px]",
  large: "[--row:200px] md:[--row:330px]",
};
const GROUP: Record<ViewPrefs["group"], Intl.DateTimeFormatOptions> = {
  day: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  month: { month: "long", year: "numeric" },
  year: { year: "numeric" },
};
// Shapes for the loading grid, so the page keeps its layout.
const PLACEHOLDERS = [1.5, 0.7, 1.33, 1.5, 1, 0.75, 1.78, 1.33, 0.7, 1.5];

const sorted = (items: MediaItem[], order: ViewPrefs["order"]) =>
  items.sort((a, b) => (Date.parse(b.takenAt) - Date.parse(a.takenAt)) * (order === "oldest" ? -1 : 1));

export default function MediaBrowser({
  title,
  back,
  hero,
  albumId,
  favourites,
  trashed = false,
  onChanged,
  onSetCover,
  empty,
}: Props) {
  const { ask, notify } = useDialogs();
  const ready = useMediaReady();
  const { size, shape, group: groupBy, order } = useViewPrefs();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "idle" | "error">("loading");
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [selecting, setSelecting] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const loading = useRef(false);
  // Goes up when the list starts over, so a late answer for the old order is dropped.
  const run = useRef(0);

  const [shownOrder, setShownOrder] = useState(order);
  if (order !== shownOrder) {
    setShownOrder(order);
    setItems([]);
    setCursor(null);
    setSelected(new Set());
    setStatus("loading");
  }

  const fetchPage = useCallback(
    (from: string | null) => {
      const params = new URLSearchParams();
      if (from) params.set("cursor", from);
      if (albumId) params.set("albumId", albumId);
      if (favourites) params.set("favourites", "1");
      if (trashed) params.set("trashed", "1");
      if (order === "oldest") params.set("order", order);
      return api<MediaPage>(`/api/media?${params}`);
    },
    [albumId, favourites, trashed, order],
  );

  const load = useCallback(
    async (from: string | null) => {
      if (from === null) run.current++;
      else if (loading.current) return;
      const current = run.current;
      loading.current = true;
      try {
        const page = await fetchPage(from);
        if (current !== run.current) return;
        setItems((list) => {
          const known = new Set(list.map((i) => i.id));
          return sorted([...list, ...page.items.filter((i) => !known.has(i.id))], order);
        });
        setCursor(page.nextCursor);
        setStatus("idle");
      } catch (e) {
        if (current !== run.current) return;
        setError((e as Error).message);
        setStatus("error");
      } finally {
        if (current === run.current) loading.current = false;
      }
    },
    [fetchPage, order],
  );

  useEffect(() => {
    void (async () => load(null))();
  }, [load]);

  // Infinite scroll. Also covers Drive returning a short or empty page.
  useEffect(() => {
    const node = sentinel.current;
    if (!node || !cursor || status !== "idle") return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && void load(cursor),
      { rootMargin: "800px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [cursor, status, load, items.length]);

  useEffect(() => {
    if (favourites || trashed) return;
    const add = (event: Event) => {
      const item = (event as CustomEvent<MediaItem>).detail;
      if (albumId && item.albumId !== albumId) return;
      setItems((list) => sorted([item, ...list.filter((i) => i.id !== item.id)], order));
    };
    window.addEventListener(UPLOADED_EVENT, add);
    return () => window.removeEventListener(UPLOADED_EVENT, add);
  }, [albumId, favourites, trashed, order]);

  /** Changes each item, or deletes it for good, keeping the results that succeeded. */
  async function change(targets: MediaItem[], patch: MediaPatch | "deleteForever", apply: (item: MediaItem) => MediaItem | null) {
    const done = new Set<string>();
    let failure = "";
    for (let i = 0; i < targets.length; i += 4) {
      await Promise.all(
        targets.slice(i, i + 4).map(async (item) => {
          try {
            if (patch === "deleteForever") await api(`/api/media/${item.id}`, "DELETE");
            else await api(`/api/media/${item.id}`, "PATCH", patch);
            done.add(item.id);
          } catch (e) {
            failure = (e as Error).message;
          }
        }),
      );
    }
    const next = items.flatMap((item) => (done.has(item.id) ? (apply(item) ?? []) : item));
    setOpenId((id) => {
      if (!id || next.some((i) => i.id === id)) return id;
      const at = items.findIndex((i) => i.id === id);
      return next[Math.min(at, next.length - 1)]?.id ?? null;
    });
    setItems((list) => list.flatMap((item) => (done.has(item.id) ? (apply(item) ?? []) : item)));
    setSelected(new Set());
    setSelecting(false);
    if (done.size) onChanged?.();
    if (failure) notify(`${targets.length - done.size} could not be ${patch === "deleteForever" ? "deleted" : "changed"}. ${failure}`);
    return done.size;
  }

  const actions: MediaActions = {
    favourite: (targets, value) =>
      void change(targets, { favourite: value }, (item) =>
        favourites && !value ? null : { ...item, favourite: value },
      ),
    move: async (targets) => {
      let albums: Album[];
      try {
        ({ albums } = await api<{ albums: Album[] }>("/api/albums"));
      } catch (e) {
        return notify((e as Error).message);
      }
      const choice = await ask({
        title: "Move to",
        action: "Move",
        choices: [{ value: "", label: "No album (My Gallery)" }, ...albums.map((a) => ({ value: a.id, label: a.name }))],
      });
      if (choice === null) return;
      const target = choice || null;
      const moved = await change(targets, { albumId: target }, (item) =>
        albumId && target !== albumId ? null : { ...item, albumId: target },
      );
      if (moved) notify(moved === 1 ? "Moved" : `Moved ${moved} items`);
    },
    download: (targets) => {
      if (!ready) return notify("Still getting ready. Try again in a moment.");
      setSelected(new Set());
      setSelecting(false);
      void downloadAll(targets);
    },
    trash: async (targets) => {
      const count = targets.length;
      const ok = await ask({
        title: count === 1 ? "Delete this item?" : `Delete ${count} items?`,
        message: "It moves to your Google Drive trash, where you can restore it for 30 days.",
        action: "Delete",
        danger: true,
      });
      if (ok !== null) await change(targets, { trashed: true }, () => null);
    },
    restore: async (targets) => {
      const restored = await change(targets, { trashed: false }, () => null);
      if (restored) notify(restored === 1 ? "Restored" : `Restored ${restored} items`);
    },
    deleteForever: async (targets) => {
      const count = targets.length;
      const one = count === 1;
      const ok = await ask({
        title: one ? "Delete this item forever?" : `Delete ${count} items forever?`,
        message: `${one ? "It" : "They"} will be removed from Google Drive right away. You cannot undo this, and nobody can bring ${one ? "it" : "them"} back.`,
        action: "Delete forever",
        danger: true,
      });
      if (ok === null) return;
      const deleted = await change(targets, "deleteForever", () => null);
      if (deleted === count) notify(one ? "Deleted forever" : `Deleted ${count} items forever`);
    },
  };

  const sections = useMemo(() => {
    const format = new Intl.DateTimeFormat(undefined, GROUP[groupBy]);
    const groups = new Map<string, MediaItem[]>();
    for (const item of items) {
      const label = format.format(new Date(item.takenAt));
      const group = groups.get(label);
      if (group) group.push(item);
      else groups.set(label, [item]);
    }
    return [...groups];
  }, [items, groupBy]);

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  const chosen = items.filter((i) => selected.has(i.id));
  const inSelection = selecting || chosen.length > 0;
  const openIndex = items.findIndex((i) => i.id === openId);
  const grid = `${LAYOUT[shape]} ${SIZE[size]}`;
  const isEmpty = status === "idle" && items.length === 0 && !cursor;
  const allFavourite = chosen.length > 0 && chosen.every((i) => i.favourite);

  function openAt(index: number) {
    setOpenId(items[index].id);
    if (cursor && index >= items.length - 5) void load(cursor);
  }

  return (
    <>
      <PageHeader title={title} back={back}>
        {!isEmpty && <ViewMenu />}
        {items.length > 0 && (
          <button
            className="btn btn-quiet"
            onClick={() => {
              setSelecting(!inSelection);
              setSelected(new Set());
            }}
          >
            {inSelection ? "Done" : "Select"}
          </button>
        )}
      </PageHeader>

      {hero}

      <div className="px-1.5 pb-12 md:px-8">
        {sections.map(([label, group]) => (
          <section key={label} aria-label={label} className="mb-6">
            <h2 className="sticky top-[var(--header)] z-10 bg-bg/90 px-2.5 pt-2 pb-2.5 text-lg font-semibold tracking-tight backdrop-blur-xl md:px-0">
              {label}
            </h2>
            <ul className={grid}>
              {group.map((item) => {
                const natural = item.width && item.height ? item.width / item.height : 1;
                const ratio = shape === "square" ? 1 : Math.min(Math.max(natural, 0.56), 2.4);
                const picked = selected.has(item.id);
                return (
                  <li
                    key={item.id}
                    className="group relative min-w-0 overflow-hidden rounded-lg bg-raised md:rounded-xl"
                    style={{ flexGrow: ratio * 100, flexBasis: `calc(var(--row) * ${ratio})`, aspectRatio: ratio }}
                  >
                    <button
                      className="absolute inset-0 cursor-pointer"
                      aria-label={`${inSelection ? "Select" : "Open"} ${item.name}`}
                      aria-pressed={inSelection ? picked : undefined}
                      onClick={() => (inSelection ? toggle(item.id) : openAt(items.indexOf(item)))}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        toggle(item.id);
                      }}
                    >
                      <span
                        className={`block size-full overflow-hidden transition-transform duration-300 motion-reduce:transition-none ${
                          picked ? "scale-[0.88] rounded-lg" : "pointer-fine:group-hover:scale-[1.025]"
                        }`}
                      >
                        <Thumbnail item={item} />
                      </span>
                    </button>
                    {!inSelection && (
                      <span className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-linear-to-b from-black/40 to-transparent opacity-0 transition-opacity pointer-fine:group-hover:opacity-100" />
                    )}
                    <button
                      className={`absolute top-1.5 left-1.5 grid size-7 cursor-pointer place-items-center rounded-full border-2 border-white shadow ${
                        picked ? "bg-accent text-on-accent" : "bg-black/30 text-transparent"
                      } ${inSelection ? "" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:hidden"}`}
                      aria-label={`Select ${item.name}`}
                      aria-pressed={picked}
                      onClick={() => toggle(item.id)}
                    >
                      <Check size={16} />
                    </button>
                    {item.kind === "video" && (
                      <span className="pointer-events-none absolute right-1.5 bottom-1.5 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">
                        <Play size={11} className="fill-current" />
                        {item.durationMs ? clock(item.durationMs) : "Video"}
                      </span>
                    )}
                    {item.favourite && (
                      <Heart aria-label="Favourite" size={16} className="pointer-events-none absolute bottom-2 left-2 fill-white text-white drop-shadow" />
                    )}
                  </li>
                );
              })}
              {/* Stops the last row stretching to full width. */}
              {shape === "original" && <li aria-hidden className="grow-[100000]" />}
            </ul>
          </section>
        ))}

        {isEmpty && (
          <EmptyState icon={trashed ? Trash2 : favourites ? Heart : albumId ? FolderHeart : Images} {...empty} />
        )}
        {(status === "loading" || (status === "idle" && cursor)) && (
          <div role="status" aria-label="Loading photos" className={`${grid} animate-pulse pt-2 motion-reduce:animate-none`}>
            {(items.length ? PLACEHOLDERS.slice(0, 4) : PLACEHOLDERS).map((natural) => (shape === "square" ? 1 : natural)).map((ratio, i) => (
              <span key={i} className="rounded-lg bg-raised md:rounded-xl"
                style={{ flexGrow: ratio * 100, flexBasis: `calc(var(--row) * ${ratio})`, aspectRatio: ratio }} />
            ))}
          </div>
        )}
        {status === "error" && (
          <div className="py-12 text-center" role="alert">
            <p>{error}</p>
            <button
              className="btn btn-quiet mt-3"
              onClick={() => {
                setStatus("loading");
                void load(cursor);
              }}
            >
              Try again
            </button>
          </div>
        )}
        <div ref={sentinel} />
      </div>

      {chosen.length > 0 && (
        <div
          role="toolbar"
          aria-label="Selection"
          className="dialog-in fixed inset-x-3 bottom-24 z-30 mx-auto flex w-fit items-center gap-1 rounded-full border border-line bg-surface p-1.5 shadow-2xl md:bottom-6"
        >
          <button className="icon-btn" aria-label="Clear selection" title="Clear selection" onClick={() => setSelected(new Set())}>
            <X size={20} />
          </button>
          <span className="px-2 font-semibold whitespace-nowrap">{chosen.length} selected</span>
          {trashed ? (
            <>
              <button className="icon-btn" aria-label="Restore" title="Restore" onClick={() => actions.restore(chosen)}>
                <RotateCcw size={20} />
              </button>
              <button
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-3 text-[15px] font-semibold whitespace-nowrap text-danger transition-colors hover:bg-danger/12"
                onClick={() => actions.deleteForever(chosen)}
              >
                <Trash2 size={18} /> Delete forever
              </button>
            </>
          ) : (
            <>
              <button className="icon-btn" aria-label={allFavourite ? "Remove from favourites" : "Add to favourites"} title={allFavourite ? "Remove from favourites" : "Add to favourites"}
                onClick={() => actions.favourite(chosen, !allFavourite)}>
                <Heart size={20} className={allFavourite ? "fill-current" : ""} />
              </button>
              <button className="icon-btn" aria-label="Move to album" title="Move to album" onClick={() => actions.move(chosen)}>
                <FolderInput size={20} />
              </button>
              <button className="icon-btn" aria-label="Download" title="Download" onClick={() => actions.download(chosen)}>
                <Download size={20} />
              </button>
              <button className="icon-btn" aria-label="Delete" title="Delete" onClick={() => actions.trash(chosen)}>
                <Trash2 size={20} />
              </button>
            </>
          )}
        </div>
      )}

      {openIndex >= 0 && (
        <Viewer
          items={items}
          index={openIndex}
          trashed={trashed}
          actions={actions}
          onSetCover={onSetCover}
          onIndex={openAt}
          onClose={() => setOpenId(null)}
        />
      )}
    </>
  );
}

function clock(ms: number) {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
