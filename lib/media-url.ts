import type { MediaItem } from "@/lib/types";

/** Handled by public/sw.js, which fetches straight from Google. */
export function mediaUrl(item: Pick<MediaItem, "id" | "mimeType" | "size">, downloadName?: string) {
  const params = new URLSearchParams({ type: item.mimeType, size: String(item.size) });
  if (downloadName) params.set("download", downloadName);
  return `/_drive/${item.id}?${params}`;
}

/** One hidden frame per file, so later downloads do not cancel earlier ones. */
export async function downloadAll(items: MediaItem[]) {
  for (const item of items) {
    const frame = document.createElement("iframe");
    frame.hidden = true;
    frame.src = mediaUrl(item, item.name);
    document.body.append(frame);
    setTimeout(() => frame.remove(), 60_000);
    await new Promise((r) => setTimeout(r, 600));
  }
}
