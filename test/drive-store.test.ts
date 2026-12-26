import { describe, expect, it } from "vitest";
import type { DriveClient } from "@/lib/drive/client";
import { DriveError } from "@/lib/drive/errors";
import { createDriveStore } from "@/lib/store/drive-store";

interface Fake {
  id: string;
  name: string;
  mimeType: string;
  createdTime: string;
  parents: string[];
  appProperties: Record<string, string | null>;
  trashed: boolean;
}

/** A small in-memory Drive that understands the queries these tests need. */
function setup() {
  const files = new Map<string, Fake>();
  const add = (id: string, tag: string, parent: string, extra: Record<string, string> = {}, day = "01") =>
    files.set(id, {
      id, name: id, mimeType: tag === "album" || tag === "root" ? "application/vnd.google-apps.folder" : "image/jpeg",
      createdTime: `2026-01-${day}T00:00:00Z`, parents: [parent], appProperties: { memo: tag, ...extra }, trashed: false,
    });
  const get = (id: string) => {
    const file = files.get(id);
    if (!file) throw new DriveError(404, "notFound", "missing");
    return file;
  };
  // Like Drive, a file also counts as trashed while its folder is.
  const inTrash = (f: Fake): boolean => f.trashed || Boolean(files.get(f.parents[0])?.trashed);
  const drive = {
    token: "t",
    async list({ q, orderBy }: { q: string; orderBy?: string }) {
      const found = [...files.values()].filter((f) =>
        q.includes(`value='${f.appProperties.memo}'`) &&
        (!q.includes(" in parents") || q.includes(`'${f.parents[0]}' in parents`)) &&
        (!q.includes("trashed=false") || !inTrash(f)) &&
        (!q.includes("trashed=true") || inTrash(f)));
      found.sort((a, b) => a.createdTime.localeCompare(b.createdTime));
      return { files: orderBy === "createdTime" ? found : found.reverse() };
    },
    async get(id: string) { return { ...structuredClone(get(id)), trashed: inTrash(get(id)) }; },
    async deleteForever(id: string) { get(id); files.delete(id); },
    async update(id: string, meta: Partial<Fake>, params: Record<string, string> = {}) {
      const file = get(id);
      if (meta.name) file.name = meta.name;
      if (meta.trashed !== undefined) file.trashed = meta.trashed;
      Object.assign(file.appProperties, meta.appProperties);
      if (params.addParents) file.parents = [params.addParents];
    },
  };
  add("root", "root", "drive");
  add("trip", "album", "root");
  add("old", "media", "trip", {}, "02");
  add("new", "media", "trip", {}, "03");
  add("elsewhere", "media", "root");
  add("custom", "cover", "trip");
  return { files, store: createDriveStore(drive as unknown as DriveClient, Math.random().toString()) };
}

describe("album covers in Drive", () => {
  it("uses the newest photo until one is chosen", async () => {
    const { store } = setup();
    expect(await store.getAlbum("trip")).toMatchObject({ customCover: false, count: 2, pictures: [{ id: "new" }, { id: "old" }] });
    await store.updateAlbum("trip", { coverId: "old" });
    expect(await store.getAlbum("trip")).toMatchObject({ customCover: true, pictures: [{ id: "old" }, { id: "new" }] });
  });

  it("does not count an uploaded cover, and trashes only that kind when replaced", async () => {
    const { store, files } = setup();
    await store.updateAlbum("trip", { coverId: "custom" });
    expect(await store.getAlbum("trip")).toMatchObject({ count: 2, pictures: [{ id: "custom" }, { id: "new" }, { id: "old" }] });
    await store.updateAlbum("trip", { coverId: "old" });
    expect(files.get("custom")!.trashed).toBe(true);
    await store.updateAlbum("trip", { coverId: null });
    expect(files.get("old")!.trashed).toBe(false);
    expect((await store.getAlbum("trip")).customCover).toBe(false);
  });

  it("refuses a picture from outside the album", async () => {
    const { store } = setup();
    await expect(store.updateAlbum("trip", { coverId: "elsewhere" })).rejects.toThrow("not in this album");
  });

  it("falls back when the chosen photo was deleted", async () => {
    const { store, files } = setup();
    await store.updateAlbum("trip", { coverId: "old" });
    files.get("old")!.trashed = true;
    expect(await store.getAlbum("trip")).toMatchObject({ customCover: false, count: 1, pictures: [{ id: "new" }] });
  });

  it("keeps every photo when the album is deleted, even ones in the trash", async () => {
    const { store, files } = setup();
    files.get("old")!.trashed = true;
    while (!(await store.deleteAlbum("trip")).done);
    expect(files.get("old")!.parents).toEqual(["root"]);
    expect(files.get("new")).toMatchObject({ parents: ["root"], trashed: false });
    expect(files.get("trip")!.trashed).toBe(true);
  });

  it("can trash the album with its photos, which can then be restored or deleted", async () => {
    const { store, files } = setup();
    expect(await store.deleteAlbumWithMedia("trip")).toEqual({ done: true });
    expect((await store.listMedia({ trashed: true })).items.map((i) => i.id)).toEqual(["new", "old"]);
    expect((await store.listMedia({})).items.map((i) => i.id)).toEqual(["elsewhere"]);

    await store.updateMedia("new", { trashed: false });
    expect((await store.listMedia({})).items.map((i) => i.id)).toEqual(["new", "elsewhere"]);
    await store.deleteForever("old");
    expect(files.has("old")).toBe(false);
  });

  it("only deletes albums with their photos, never another folder or file", async () => {
    const { store, files } = setup();
    await expect(store.deleteAlbumWithMedia("root")).rejects.toThrow("Not found");
    await expect(store.deleteAlbumWithMedia("new")).rejects.toThrow("Not found");
    expect(files.get("root")!.trashed || files.get("new")!.trashed).toBe(false);
  });
});

describe("photo order", () => {
  it("shows the newest first unless asked for the oldest", async () => {
    const { store } = setup();
    const ids = async (oldestFirst?: boolean) =>
      (await store.listMedia({ albumId: "trip", oldestFirst })).items.map((i) => i.id);
    expect(await ids()).toEqual(["new", "old"]);
    expect(await ids(true)).toEqual(["old", "new"]);
  });
});

describe("storage", () => {
  const storage = (storageQuota: object) =>
    createDriveStore({ about: async () => ({ storageQuota }) } as unknown as DriveClient, "u").getStorage();

  it("turns Google's text numbers into numbers", async () => {
    expect(await storage({ limit: "100", usage: "40", usageInDriveTrash: "5" })).toEqual({ limit: 100, used: 40, inTrash: 5 });
  });

  it("has no limit when Google leaves it out", async () => {
    expect(await storage({ usage: "40" })).toEqual({ limit: null, used: 40, inTrash: 0 });
  });
});

describe("delete forever", () => {
  it("removes a file that is in the trash, and is safe to repeat", async () => {
    const { store, files } = setup();
    await store.updateMedia("old", { trashed: true });
    await store.deleteForever("old");
    expect(files.has("old")).toBe(false);
    await expect(store.deleteForever("old")).resolves.toBeUndefined();
  });

  it("refuses files outside the trash, and albums", async () => {
    const { store, files } = setup();
    await expect(store.deleteForever("new")).rejects.toThrow("not in the trash");
    files.get("trip")!.trashed = true;
    await expect(store.deleteForever("trip")).rejects.toThrow("Not a gallery file");
    expect(files.has("new") && files.has("trip")).toBe(true);
  });
});
