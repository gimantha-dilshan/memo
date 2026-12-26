"use client";

import { Check, Upload, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api-client";
import type { Album, MediaItem, MediaPage } from "@/lib/types";
import { mimeTypeOf, shrinkCover } from "@/lib/upload/file-info";
import { uploadFile } from "@/lib/upload/upload-file";
import Thumbnail from "./Thumbnail";

interface Props {
  album: Album;
  onSaved: () => void;
  onClose: () => void;
}

export default function CoverPicker({ album, onSaved, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const upload = useRef<AbortController | null>(null);
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async (from: string | null) => {
    const params = new URLSearchParams({ albumId: album.id });
    if (from) params.set("cursor", from);
    try {
      const page = await api<MediaPage>(`/api/media?${params}`);
      setItems((list) => [...(from ? (list ?? []) : []), ...page.items]);
      setCursor(page.nextCursor);
    } catch (e) {
      setItems((list) => list ?? []);
      setError((e as Error).message);
    }
  }, [album.id]);

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    void (async () => load(null))();
    return () => {
      upload.current?.abort();
      node?.close();
    };
  }, [load]);

  async function save(label: string, coverId: () => Promise<string | null>) {
    setBusy(label);
    setError("");
    try {
      await api(`/api/albums/${album.id}`, "PATCH", { coverId: await coverId() });
      onSaved();
    } catch (e) {
      if (upload.current?.signal.aborted) return;
      setError((e as Error).message);
      setBusy("");
    }
  }

  function uploadCover(original: File) {
    if (!mimeTypeOf(original)?.startsWith("image/")) {
      setError("Choose a picture, such as a JPG or PNG.");
      return;
    }
    void save("Uploading cover…", async () => {
      const file = await shrinkCover(original);
      upload.current = new AbortController();
      const mimeType = mimeTypeOf(file)!;
      return (await uploadFile({ file, mimeType, albumId: album.id, asCover: true }, upload.current.signal)).id;
    });
  }

  const current = album.customCover ? album.pictures[0]?.id : null;

  return (
    <dialog
      ref={dialog}
      aria-labelledby="cover-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="dialog-in m-auto max-h-[86dvh] w-[min(94vw,44rem)] flex-col rounded-3xl bg-surface text-ink shadow-2xl backdrop:bg-black/60 open:flex"
    >
      <header className="flex items-center gap-2 py-4 pr-3 pl-6">
        <h2 id="cover-title" className="mr-auto text-xl font-semibold tracking-tight">Album cover</h2>
        <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
      </header>

      <div className="flex flex-wrap items-center gap-2 px-6 pb-4">
        <input ref={input} type="file" accept="image/*,.heic,.heif" hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) uploadCover(file);
          }} />
        <button className="btn btn-primary" disabled={!!busy} onClick={() => input.current?.click()}>
          <Upload size={18} /> Upload a picture
        </button>
        {album.customCover && (
          <button className="btn btn-quiet" disabled={!!busy} onClick={() => save("Saving…", async () => null)}>
            Use newest photo
          </button>
        )}
        <p role="status" className="text-sm text-muted">{busy}</p>
        {error && <p role="alert" className="w-full text-sm text-danger">{error}</p>}
      </div>

      <div className="min-h-0 overflow-y-auto border-t border-line px-6 py-5">
        {!items ? (
          <p role="status" className="text-muted">Loading…</p>
        ) : items.length === 0 ? (
          <p className="text-muted">This album has no photos to choose from yet. You can still upload a picture.</p>
        ) : (
          <>
            <h3 className="mb-3 font-semibold">Or choose from this album</h3>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    className="relative block aspect-square w-full cursor-pointer overflow-hidden rounded-xl bg-raised ring-accent ring-offset-2 ring-offset-surface hover:ring-2 disabled:cursor-default aria-pressed:ring-3"
                    aria-label={`Use ${item.name} as cover`}
                    aria-pressed={item.id === current}
                    disabled={!!busy}
                    onClick={() => save("Saving…", async () => item.id)}
                  >
                    <Thumbnail item={item} />
                    {item.id === current && (
                      <span className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-accent text-on-accent">
                        <Check size={15} />
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
            {cursor && <button className="btn btn-quiet mt-4" onClick={() => load(cursor)}>Show more</button>}
          </>
        )}
      </div>
    </dialog>
  );
}
