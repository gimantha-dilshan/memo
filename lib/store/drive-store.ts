import "server-only";
import { type DriveClient, toDriveError } from "@/lib/drive/client";
import { COVER, FAVOURITE, FOLDER_MIME, HEIGHT, ROOT_FOLDER_NAME, TAG, WIDTH } from "@/lib/drive/constants";
import { DriveError } from "@/lib/drive/errors";
import { type DriveFile, FILE_FIELDS, toMediaItem } from "@/lib/drive/map";
import { assertDriveId, folderQuery, mediaQuery, tagged } from "@/lib/drive/query";
import type { Album, AlbumPatch, MediaPatch, MediaQuery, UploadRequest } from "@/lib/types";
import type { GalleryStore } from "./types";

const PAGE_SIZE = 100;
const UPLOAD_URL = "https://www.googleapis.com/upload/drive/v3/files";

// Stops parallel first-load requests from creating two "My Gallery" folders
// within one server instance.
const pendingRoots = new Map<string, Promise<string>>();

async function findOrCreateRoot(drive: DriveClient) {
  const found = await drive.list<{ id: string }>({
    q: folderQuery("root"),
    orderBy: "createdTime",
    pageSize: "1",
    fields: "files(id)",
  });
  if (found.files[0]) return found.files[0].id;

  const created = await drive.create<{ id: string }>({
    name: ROOT_FOLDER_NAME,
    mimeType: FOLDER_MIME,
    appProperties: { [TAG]: "root" },
  });
  return created.id;
}

type FolderFile = {
  id: string;
  name: string;
  createdTime: string;
  appProperties?: Record<string, string>;
};
const FOLDER_FIELDS = "id,name,createdTime,appProperties";
const PICTURE_FIELDS = "id,name,mimeType,size,createdTime,thumbnailLink";
type Tagged = { parents?: string[]; appProperties?: Record<string, string>; trashed?: boolean };

export function createDriveStore(drive: DriveClient, userId: string): GalleryStore {
  let root: Promise<string> | undefined;

  function rootId() {
    if (!root) {
      let pending = pendingRoots.get(userId);
      if (!pending) {
        pending = findOrCreateRoot(drive).finally(() => pendingRoots.delete(userId));
        pendingRoots.set(userId, pending);
      }
      root = pending;
    }
    return root;
  }

  async function requireTagged(id: string, kind: "album" | "media" | "cover") {
    const file = await drive.get<Tagged>(assertDriveId(id), "parents,appProperties,trashed");
    if (file.appProperties?.[TAG] !== kind) throw new DriveError(404, "notFound", "Not found");
    return file;
  }

  /** The folder a file should live in: an album, or My Gallery when null. */
  async function folderFor(albumId: string | null) {
    if (albumId === null) return rootId();
    const album = await requireTagged(albumId, "album");
    if (album.trashed) throw new DriveError(404, "notFound", "That album was deleted");
    return albumId;
  }

  /** The chosen cover, or null if it was deleted or moved to another album. */
  async function chosenCover(folder: FolderFile) {
    const id = folder.appProperties?.[COVER];
    if (!id) return null;
    try {
      const file = await drive.get<DriveFile>(id, `${PICTURE_FIELDS},parents,trashed`);
      return !file.trashed && file.parents?.includes(folder.id) ? file : null;
    } catch (error) {
      if (error instanceof DriveError && error.status === 404) return null;
      throw error;
    }
  }

  async function toAlbum(folder: FolderFile): Promise<Album> {
    const [cover, latest] = await Promise.all([
      chosenCover(folder),
      drive.list<DriveFile>({
        q: mediaQuery({ albumId: folder.id }),
        orderBy: "createdTime desc",
        pageSize: String(PAGE_SIZE),
        fields: `nextPageToken,files(${PICTURE_FIELDS})`,
      }),
    ]);
    const files = cover ? [cover, ...latest.files.filter((f) => f.id !== cover.id)] : latest.files;
    return {
      id: folder.id,
      name: folder.name,
      createdAt: folder.createdTime,
      pictures: files.slice(0, 3).map((file) => {
        const { id, kind, mimeType, size, thumbnail } = toMediaItem(file, folder.id);
        return { id, kind, mimeType, size, thumbnail };
      }),
      customCover: cover !== null,
      count: latest.files.length,
      countIsPartial: Boolean(latest.nextPageToken),
    };
  }

  return {
    async ensureReady() {
      return { rootId: await rootId() };
    },

    async getStorage() {
      // Google sends these numbers as strings and leaves out limit if there is none.
      const { storageQuota: quota } = await drive.about<{
        storageQuota: { limit?: string; usage?: string; usageInDriveTrash?: string };
      }>("storageQuota(limit,usage,usageInDriveTrash)");
      return {
        used: Number(quota.usage ?? 0),
        limit: quota.limit === undefined ? null : Number(quota.limit),
        inTrash: Number(quota.usageInDriveTrash ?? 0),
      };
    },

    async listMedia(query: MediaQuery) {
      const [parent, res] = await Promise.all([
        rootId(),
        drive.list<DriveFile>({
          q: mediaQuery(query),
          orderBy: query.oldestFirst ? "createdTime" : "createdTime desc",
          pageSize: String(PAGE_SIZE),
          fields: `nextPageToken,files(${FILE_FIELDS})`,
          ...(query.cursor ? { pageToken: query.cursor } : {}),
        }),
      ]);
      return {
        items: res.files.map((file) => toMediaItem(file, parent)),
        nextCursor: res.nextPageToken ?? null,
      };
    },

    async updateMedia(id: string, patch: MediaPatch) {
      const file = await requireTagged(id, "media");
      const metadata: Record<string, unknown> = {};
      const params: Record<string, string> = {};
      const current = file.parents?.[0];
      let target: string | undefined;

      if (patch.favourite !== undefined) {
        // Sending null removes an appProperty.
        metadata.appProperties = { [FAVOURITE]: patch.favourite ? "1" : null };
      }
      if (patch.albumId !== undefined) target = await folderFor(patch.albumId);
      if (patch.trashed !== undefined) metadata.trashed = patch.trashed;

      // Restoring into a deleted album would leave the file in the trash.
      if (patch.trashed === false && !target && current) {
        const folder = await drive.get<{ trashed?: boolean }>(current, "trashed");
        if (folder.trashed) target = await rootId();
      }
      if (target && target !== current) {
        params.addParents = target;
        if (current) params.removeParents = current;
      }
      await drive.update(id, metadata, params);
    },

    async deleteForever(id: string) {
      try {
        const file = await drive.get<Tagged>(assertDriveId(id), "appProperties,trashed");
        if (file.appProperties?.[TAG] !== "media") throw new DriveError(403, "notMedia", "Not a gallery file");
        if (!file.trashed) throw new DriveError(409, "notTrashed", "The file is not in the trash");
        await drive.deleteForever(id);
      } catch (error) {
        // Already gone, for example because the trash was emptied in Drive.
        if (!(error instanceof DriveError && error.status === 404)) throw error;
      }
    },

    async listAlbums() {
      const parent = await rootId();
      const folders: FolderFile[] = [];
      let pageToken: string | undefined;
      do {
        const res = await drive.list<FolderFile>({
          q: folderQuery("album", parent),
          orderBy: "createdTime desc",
          pageSize: "100",
          fields: `nextPageToken,files(${FOLDER_FIELDS})`,
          ...(pageToken ? { pageToken } : {}),
        });
        folders.push(...res.files);
        pageToken = res.nextPageToken;
      } while (pageToken);

      const albums: Album[] = [];
      for (let i = 0; i < folders.length; i += 6) {
        albums.push(...(await Promise.all(folders.slice(i, i + 6).map(toAlbum))));
      }
      return albums;
    },

    async getAlbum(id: string) {
      const album = await requireTagged(id, "album");
      if (album.trashed) throw new DriveError(404, "notFound", "That album was deleted");
      return toAlbum(await drive.get<FolderFile>(id, FOLDER_FIELDS));
    },

    async createAlbum(name: string) {
      const folder = await drive.create<FolderFile>(
        {
          name,
          mimeType: FOLDER_MIME,
          parents: [await rootId()],
          appProperties: { [TAG]: "album" },
        },
        FOLDER_FIELDS,
      );
      return {
        id: folder.id,
        name: folder.name,
        createdAt: folder.createdTime,
        pictures: [],
        customCover: false,
        count: 0,
        countIsPartial: false,
      };
    },

    async updateAlbum(id: string, { name, coverId }: AlbumPatch) {
      const album = await requireTagged(id, "album");
      const metadata: Record<string, unknown> = {};
      if (name !== undefined) metadata.name = name;
      if (coverId !== undefined) {
        if (coverId) {
          const file = await drive.get<Tagged>(coverId, "parents,appProperties,trashed");
          const usable = ["media", "cover"].includes(file.appProperties?.[TAG] ?? "");
          if (!usable || file.trashed || !file.parents?.includes(id)) {
            throw new DriveError(404, "notFound", "That picture is not in this album");
          }
        }
        metadata.appProperties = { [COVER]: coverId };
      }
      await drive.update(id, metadata);

      // An uploaded cover has no other use once it is replaced.
      const previous = album.appProperties?.[COVER];
      if (coverId !== undefined && previous && previous !== coverId) {
        try {
          await requireTagged(previous, "cover");
          await drive.update(previous, { trashed: true });
        } catch (error) {
          // A 404 means it was a normal photo or is already gone.
          if (!(error instanceof DriveError && error.status === 404)) {
            console.warn("Old cover was not removed", error);
          }
        }
      }
    },

    async deleteAlbum(id: string) {
      await requireTagged(id, "album");
      const parent = await rootId();
      // Move every photo out first (trashed ones too), so none is lost. Uploaded
      // covers stay behind and go to the trash with the folder.
      const res = await drive.list<{ id: string }>({
        q: `'${assertDriveId(id)}' in parents and ${tagged("media")}`,
        pageSize: "25",
        fields: "nextPageToken,files(id)",
      });
      for (const file of res.files) {
        await drive.update(file.id, {}, { addParents: parent, removeParents: id });
      }
      if (res.files.length > 0 || res.nextPageToken) return { done: false };
      await drive.update(id, { trashed: true });
      return { done: true };
    },

    async deleteAlbumWithMedia(id: string) {
      await requireTagged(id, "album");
      // Drive trashes everything inside a trashed folder, so one call is enough.
      // updateMedia puts a file restored from here back in My Gallery.
      await drive.update(id, { trashed: true });
      return { done: true };
    },

    async createUpload(file: UploadRequest, origin: string) {
      const parent = await folderFor(file.albumId);
      const properties: Record<string, string> = { [TAG]: file.asCover ? "cover" : "media" };
      if (file.width && file.height) {
        properties[WIDTH] = String(file.width);
        properties[HEIGHT] = String(file.height);
      }

      const res = await fetch(
        `${UPLOAD_URL}?${new URLSearchParams({ uploadType: "resumable", fields: FILE_FIELDS })}`,
        {
          method: "POST",
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${drive.token}`,
            "Content-Type": "application/json; charset=UTF-8",
            "X-Upload-Content-Type": file.mimeType,
            "X-Upload-Content-Length": String(file.size),
            // Google only allows the browser to use the session from this origin.
            Origin: origin,
          },
          body: JSON.stringify({
            name: file.name,
            parents: [parent],
            // createdTime drives the date sort, so use the file's own date.
            createdTime: new Date(file.lastModified).toISOString(),
            appProperties: properties,
          }),
        },
      );
      if (!res.ok) throw await toDriveError(res);
      const uploadUrl = res.headers.get("location");
      if (!uploadUrl) throw new DriveError(502, "noUploadUrl", "Google did not open an upload");
      return { uploadUrl, rootId: await rootId() };
    },
  };
}
