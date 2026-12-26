"use client";

import { ImageUp, Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { countLabel } from "@/lib/format";
import type { Album, MediaItem } from "@/lib/types";
import CoverPicker from "./CoverPicker";
import { OPTION_ON, useDialogs } from "./Dialogs";
import MediaBrowser from "./MediaBrowser";
import PrintStack from "./PrintStack";
import { UPLOADED_EVENT } from "./Uploads";

export default function AlbumView({ id }: { id: string }) {
  const router = useRouter();
  const { ask, notify } = useDialogs();
  const [album, setAlbum] = useState<Album | null>(null);
  const [error, setError] = useState("");
  const [picking, setPicking] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setAlbum(await api<Album>(`/api/albums/${id}`));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);

  useEffect(() => {
    void (async () => load())();
  }, [load]);

  // Refresh the cover and count once a batch of uploads settles.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = (event: Event) => {
      if ((event as CustomEvent<MediaItem>).detail.albumId !== id) return;
      clearTimeout(timer);
      timer = setTimeout(load, 1500);
    };
    window.addEventListener(UPLOADED_EVENT, refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(UPLOADED_EVENT, refresh);
    };
  }, [id, load]);

  async function rename() {
    if (!album) return;
    const name = await ask({ title: "Rename album", action: "Rename", input: album.name });
    if (!name || name === album.name) return;
    try {
      await api(`/api/albums/${id}`, "PATCH", { name });
      setAlbum({ ...album, name });
    } catch (e) {
      notify((e as Error).message);
    }
  }

  async function setCover(item: MediaItem) {
    try {
      await api(`/api/albums/${id}`, "PATCH", { coverId: item.id });
      notify("Album cover changed");
      void load();
    } catch (e) {
      notify((e as Error).message);
    }
  }

  async function remove() {
    if (!album) return;
    const answer = await ask({
      title: `Delete “${album.name}”?`,
      message: "Only the album is deleted. Its photos and videos stay in Photos.",
      action: "Delete album",
      danger: true,
      option: album.count
        ? {
            label: `Also delete the photos and videos in it (${countLabel(album.count, album.countIsPartial)})`,
            message: "The album and everything in it move to your Google Drive trash. For 30 days you can restore the photos and videos from Trash. They go back to Photos, not to the album.",
            action: "Delete everything",
          }
        : undefined,
    });
    if (answer === null) return;
    const withMedia = answer === OPTION_ON;
    setDeleting(true);
    try {
      // The server moves files in small batches to stay within time limits.
      while (!(await api<{ done: boolean }>(`/api/albums/${id}${withMedia ? "?media=1" : ""}`, "DELETE")).done);
      if (withMedia) notify("Album and its contents moved to trash");
      router.push("/albums");
    } catch (e) {
      setDeleting(false);
      notify((e as Error).message);
    }
  }

  if (deleting) {
    return <p role="status" className="py-24 text-center text-muted">Deleting album…</p>;
  }

  const hero = (
    <section className="flex flex-col items-center gap-x-10 gap-y-3 px-4 pt-1 pb-8 text-center md:flex-row md:px-8 md:pb-10 md:text-left">
      <button
        className="group w-52 shrink-0 cursor-pointer rounded-3xl disabled:cursor-default md:w-64"
        onClick={() => setPicking(true)}
        disabled={!album}
        aria-label="Change album cover"
      >
        <PrintStack pictures={album?.pictures ?? []} />
      </button>
      <div className="min-w-0">
        <h1 className="text-4xl leading-[1.05] font-semibold tracking-[-0.045em] text-balance break-words md:text-6xl">
          {album?.name ?? (error ? "Album" : "Loading…")}
        </h1>
        <p className="mt-3 text-muted" role={error ? "alert" : undefined}>
          {error || (album ? countLabel(album.count, album.countIsPartial) : "\u00a0")}
        </p>
        {error && !album && <button className="btn btn-quiet mt-5" onClick={load}>Try again</button>}
        {album && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 md:justify-start">
            <button className="btn btn-quiet" onClick={() => setPicking(true)}><ImageUp size={18} /> Change cover</button>
            <button className="icon-btn" aria-label="Rename album" title="Rename album" onClick={rename}><Pencil size={18} /></button>
            <button className="icon-btn" aria-label="Delete album" title="Delete album" onClick={remove}><Trash2 size={18} /></button>
          </div>
        )}
      </div>
    </section>
  );

  return (
    <>
      <MediaBrowser
        albumId={id}
        back={{ href: "/albums", label: "Albums" }}
        hero={hero}
        onChanged={load}
        onSetCover={setCover}
        empty={{ title: "Nothing in here yet", text: "Use Upload, or drag photos and videos onto this page." }}
      />
      {picking && album && (
        <CoverPicker
          album={album}
          onClose={() => setPicking(false)}
          onSaved={() => {
            setPicking(false);
            notify("Album cover changed");
            void load();
          }}
        />
      )}
    </>
  );
}
