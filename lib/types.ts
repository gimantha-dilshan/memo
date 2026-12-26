export interface MediaItem {
  id: string;
  name: string;
  kind: "photo" | "video";
  mimeType: string;
  size: number;
  takenAt: string;
  width: number | null;
  height: number | null;
  durationMs: number | null;
  favourite: boolean;
  /** null means the file sits directly in My Gallery. */
  albumId: string | null;
  thumbnail: string | null;
}

/** Enough of a file to show its picture. */
export type Picture = Pick<MediaItem, "id" | "kind" | "mimeType" | "size" | "thumbnail">;

export interface Album {
  id: string;
  name: string;
  createdAt: string;
  /** Up to three, the cover first. */
  pictures: Picture[];
  /** True when the user picked the cover, false when it is the newest photo. */
  customCover: boolean;
  count: number;
  /** The album holds more files than were counted. */
  countIsPartial: boolean;
}

export interface AlbumPatch {
  name?: string;
  /** A file in the album, or null to go back to the newest photo. */
  coverId?: string | null;
}

export interface MediaPage {
  items: MediaItem[];
  nextCursor: string | null;
}

export interface MediaQuery {
  cursor?: string;
  albumId?: string;
  favourites?: boolean;
  trashed?: boolean;
  oldestFirst?: boolean;
}

export interface MediaPatch {
  favourite?: boolean;
  trashed?: boolean;
  /** null moves the file out of any album. */
  albumId?: string | null;
}

/** Bytes in the user's whole Google account: Drive, Gmail and Google Photos. */
export interface StorageInfo {
  used: number;
  /** null when Google reports no limit. */
  limit: number | null;
  /** The part of used that sits in the Drive trash. */
  inTrash: number;
}

export interface UploadRequest {
  name: string;
  mimeType: string;
  size: number;
  lastModified: number;
  albumId: string | null;
  width: number | null;
  height: number | null;
  /** An album cover picture. It is kept out of the photo grid. */
  asCover: boolean;
}
