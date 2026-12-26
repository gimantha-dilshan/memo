// The only surface the app uses to reach a user's gallery. DriveStore implements
// it today. A Supabase-backed store can implement or wrap it later (for example
// to cache listings or add captions) without touching routes or components.
import type { Album, AlbumPatch, MediaPage, MediaPatch, MediaQuery, StorageInfo, UploadRequest } from "@/lib/types";

export interface GalleryStore {
  /** Creates the gallery folder on first use. */
  ensureReady(): Promise<{ rootId: string }>;

  getStorage(): Promise<StorageInfo>;

  listMedia(query: MediaQuery): Promise<MediaPage>;
  updateMedia(id: string, patch: MediaPatch): Promise<void>;
  /** Only works on files that are already in the trash. */
  deleteForever(id: string): Promise<void>;

  listAlbums(): Promise<Album[]>;
  getAlbum(id: string): Promise<Album>;
  createAlbum(name: string): Promise<Album>;
  updateAlbum(id: string, patch: AlbumPatch): Promise<void>;
  /** Keeps the photos. Works in batches; call again while done is false. */
  deleteAlbum(id: string): Promise<{ done: boolean }>;
  /** Moves the album and everything in it to the trash. */
  deleteAlbumWithMedia(id: string): Promise<{ done: boolean }>;

  /** Returns a URL the browser uploads the file bytes to. */
  createUpload(file: UploadRequest, origin: string): Promise<{ uploadUrl: string; rootId: string }>;
}
