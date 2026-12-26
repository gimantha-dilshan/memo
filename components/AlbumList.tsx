"use client";

import { FolderHeart, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { countLabel } from "@/lib/format";
import type { Album } from "@/lib/types";
import { useDialogs } from "./Dialogs";
import EmptyState from "./EmptyState";
import PageHeader from "./PageHeader";
import PrintStack from "./PrintStack";

const GRID = "grid grid-cols-2 gap-x-1 gap-y-6 sm:grid-cols-3 md:gap-x-4 md:gap-y-10 xl:grid-cols-4 2xl:grid-cols-5";

export default function AlbumList() {
  const router = useRouter();
  const { ask, notify } = useDialogs();
  const [albums, setAlbums] = useState<Album[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setAlbums((await api<{ albums: Album[] }>("/api/albums")).albums);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void (async () => load())();
  }, [load]);

  async function create() {
    const name = await ask({ title: "Name your album", action: "Create album", input: "" });
    if (!name) return;
    try {
      const album = await api<Album>("/api/albums", "POST", { name });
      router.push(`/albums/${album.id}`);
    } catch (e) {
      notify((e as Error).message);
    }
  }

  const newAlbum = (
    <button className="btn btn-primary" onClick={create}><Plus size={18} /> New album</button>
  );

  return (
    <>
      <PageHeader title="Albums">{albums?.length ? newAlbum : null}</PageHeader>

      <div className="px-3 pt-3 pb-12 md:px-8">
        {error ? (
          <div role="alert" className="py-12 text-center">
            <p>{error}</p>
            <button className="btn btn-quiet mt-3" onClick={load}>Try again</button>
          </div>
        ) : !albums ? (
          <div role="status" aria-label="Loading albums" className={GRID}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse px-[11%] pt-[11%] motion-reduce:animate-none">
                <div className="aspect-square rounded-2xl bg-raised" />
                <div className="mt-5 h-4 w-2/3 rounded-full bg-raised" />
              </div>
            ))}
          </div>
        ) : albums.length === 0 ? (
          <EmptyState icon={FolderHeart} title="Make your first album" text="Gather photos and videos from a trip, a person or an event.">
            {newAlbum}
          </EmptyState>
        ) : (
          <ul className={GRID}>
            {albums.map((album) => (
              <li key={album.id}>
                <Link href={`/albums/${album.id}`} className="group block rounded-3xl pb-2">
                  <PrintStack pictures={album.pictures} />
                  <span className="block truncate px-[11%] text-lg leading-snug font-semibold tracking-tight">{album.name}</span>
                  <span className="block px-[11%] text-sm text-muted">{countLabel(album.count, album.countIsPartial)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
