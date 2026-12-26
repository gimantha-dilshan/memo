"use client";

import { ImageIcon, Video } from "lucide-react";
import { useState } from "react";
import { mediaUrl } from "@/lib/media-url";
import type { Picture } from "@/lib/types";
import { useMediaReady } from "./ServiceWorker";

/** Drive's thumbnail, falling back to the original photo, then an icon. */
export default function Thumbnail({ item }: { item: Picture }) {
  const ready = useMediaReady();
  const [failed, setFailed] = useState<string[]>([]);
  const original = item.kind === "photo" && ready && item.size < 20_000_000 ? mediaUrl(item) : null;
  const src = [item.thumbnail, original].find((s) => s && !failed.includes(s));

  if (!src) {
    const Icon = item.kind === "video" ? Video : ImageIcon;
    return (
      <span className="grid size-full place-items-center text-muted">
        <Icon aria-hidden size={28} />
      </span>
    );
  }
  return (
    // Drive thumbnails are short-lived private links, so next/image cannot be used.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      draggable={false}
      className="size-full object-cover"
      onError={() => setFailed((list) => [...list, src])}
    />
  );
}
