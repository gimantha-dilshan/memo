import { api } from "@/lib/api-client";
import { type DriveFile, toMediaItem } from "@/lib/drive/map";
import type { MediaItem } from "@/lib/types";
import { measure } from "./file-info";
import { SessionExpiredError, uploadResumable, xhrSend } from "./resumable";

interface Source {
  file: File;
  mimeType: string;
  albumId: string | null;
  asCover?: boolean;
}

/** Sends one file from the browser straight to Google Drive. */
export async function uploadFile(
  { file, mimeType, albumId, asCover = false }: Source,
  signal?: AbortSignal,
  onProgress?: (sent: number) => void,
): Promise<MediaItem> {
  const dimensions = await measure(file, mimeType);
  for (let attempt = 0; ; attempt++) {
    const { uploadUrl, rootId } = await api<{ uploadUrl: string; rootId: string }>("/api/uploads", "POST", {
      name: file.name,
      mimeType,
      size: file.size,
      lastModified: file.lastModified,
      albumId,
      asCover,
      ...dimensions,
    });
    try {
      const body = await uploadResumable({ url: uploadUrl, file, send: xhrSend(signal), signal, onProgress });
      const item = toMediaItem(JSON.parse(body) as DriveFile, rootId);
      // Drive takes a while to make thumbnails; show the local file meanwhile.
      if (item.kind === "photo") item.thumbnail ??= URL.createObjectURL(file);
      return item;
    } catch (error) {
      if (!(error instanceof SessionExpiredError) || attempt > 0) throw error;
    }
  }
}
