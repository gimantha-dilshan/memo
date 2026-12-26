// Pure mapping from a Drive file to a MediaItem. Used by server and browser.
import type { MediaItem } from "@/lib/types";
import { FAVOURITE, HEIGHT, WIDTH } from "./constants";

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  createdTime: string;
  parents?: string[];
  appProperties?: Record<string, string>;
  thumbnailLink?: string;
  trashed?: boolean;
  imageMediaMetadata?: { width?: number; height?: number; rotation?: number };
  videoMediaMetadata?: { width?: number; height?: number; durationMillis?: string };
}

export const FILE_FIELDS =
  "id,name,mimeType,size,createdTime,parents,appProperties,thumbnailLink,trashed," +
  "imageMediaMetadata(width,height,rotation),videoMediaMetadata(width,height,durationMillis)";

function dimensions(file: DriveFile) {
  // The browser measured these before upload, already rotated the right way.
  const w = Number(file.appProperties?.[WIDTH]);
  const h = Number(file.appProperties?.[HEIGHT]);
  if (w > 0 && h > 0) return { width: w, height: h };

  const image = file.imageMediaMetadata;
  if (image?.width && image.height) {
    const sideways = (image.rotation ?? 0) % 2 === 1;
    return sideways
      ? { width: image.height, height: image.width }
      : { width: image.width, height: image.height };
  }
  const video = file.videoMediaMetadata;
  if (video?.width && video.height) return { width: video.width, height: video.height };
  return { width: null, height: null };
}

export function thumbnailAt(link: string | undefined, size: number) {
  return link ? link.replace(/=s\d+$/, `=s${size}`) : null;
}

export function toMediaItem(file: DriveFile, rootId: string): MediaItem {
  const parent = file.parents?.[0];
  const duration = file.videoMediaMetadata?.durationMillis;
  return {
    id: file.id,
    name: file.name,
    kind: file.mimeType.startsWith("video/") ? "video" : "photo",
    mimeType: file.mimeType,
    size: Number(file.size ?? 0),
    takenAt: file.createdTime,
    ...dimensions(file),
    durationMs: duration ? Number(duration) : null,
    favourite: file.appProperties?.[FAVOURITE] === "1",
    albumId: parent && parent !== rootId ? parent : null,
    thumbnail: thumbnailAt(file.thumbnailLink, 640),
  };
}
