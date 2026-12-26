import { describe, expect, it } from "vitest";
import { toMediaItem } from "@/lib/drive/map";
import { assertDriveId, mediaQuery } from "@/lib/drive/query";
import { formatBytes } from "@/lib/format";
import { parseViewPrefs } from "@/lib/view-prefs";
import { parseAlbumPatch, parsePatch, parseUpload } from "@/lib/validate";

describe("parseViewPrefs", () => {
  const defaults = { size: "medium", shape: "original", group: "month", order: "newest" };
  it("keeps good values and replaces bad ones", () => {
    expect(parseViewPrefs('{"size":"large","shape":"round","order":"oldest"}')).toEqual({ ...defaults, size: "large", order: "oldest" });
  });
  it("survives missing or broken data", () => {
    for (const raw of [null, "", "{oops", "null", "7"]) expect(parseViewPrefs(raw)).toEqual(defaults);
  });
});

describe("formatBytes", () => {
  it("matches the sizes Google shows", () => {
    expect(formatBytes(15 * 1024 ** 3)).toBe("15 GB");
    expect(formatBytes(6.84 * 1024 ** 3)).toBe("6.8 GB");
    expect(formatBytes(2 * 1024 ** 4)).toBe("2 TB");
    expect(formatBytes(1024 ** 3 - 1)).toBe("1 GB");
    expect(formatBytes(0)).toBe("0 bytes");
  });
});

describe("mediaQuery", () => {
  it("lists all live media by default", () => {
    expect(mediaQuery({})).toBe("appProperties has { key='memo' and value='media' } and trashed=false");
  });
  it("filters by album, favourites and trash", () => {
    const q = mediaQuery({ albumId: "abc_1-2", favourites: true, trashed: true });
    expect(q).toContain("'abc_1-2' in parents");
    expect(q).toContain("key='memoFav'");
    expect(q).toContain("trashed=true");
  });
  it("rejects ids that could change the query", () => {
    expect(() => assertDriveId("x' or trashed=true or '")).toThrow(RangeError);
    expect(() => mediaQuery({ albumId: "a'b" })).toThrow(RangeError);
  });
});

describe("toMediaItem", () => {
  const file = { id: "1", name: "a.jpg", mimeType: "image/jpeg", createdTime: "2026-01-01T00:00:00Z", parents: ["root"] };
  it("treats My Gallery as no album and turns rotated photos upright", () => {
    const item = toMediaItem({ ...file, imageMediaMetadata: { width: 400, height: 300, rotation: 1 } }, "root");
    expect(item).toMatchObject({ albumId: null, width: 300, height: 400, kind: "photo", favourite: false });
  });
  it("asks for a larger thumbnail", () => {
    expect(toMediaItem({ ...file, thumbnailLink: "https://x/y=s220" }, "other")).toMatchObject({
      thumbnail: "https://x/y=s640",
      albumId: "root",
    });
  });
});

describe("request parsing", () => {
  it("accepts only photos and videos", () => {
    expect(() => parseUpload({ mimeType: "text/html", size: 1 })).toThrow(RangeError);
    expect(parseUpload({ mimeType: "video/mp4", size: 5, name: "v.mp4" })).toMatchObject({ albumId: null, width: null });
  });
  it("needs a real change", () => {
    expect(() => parsePatch({})).toThrow(RangeError);
    expect(parsePatch({ albumId: null })).toEqual({ albumId: null });
  });
});

describe("album covers", () => {
  it("accepts a cover id, or null for the newest photo", () => {
    expect(parseAlbumPatch({ coverId: "abc" })).toEqual({ coverId: "abc" });
    expect(parseAlbumPatch({ coverId: null })).toEqual({ coverId: null });
    expect(() => parseAlbumPatch({ coverId: "a'b" })).toThrow(RangeError);
    expect(() => parseAlbumPatch({})).toThrow(RangeError);
  });
  it("only takes a picture inside an album as an uploaded cover", () => {
    expect(parseUpload({ mimeType: "image/jpeg", size: 5, albumId: "a", asCover: true }).asCover).toBe(true);
    expect(() => parseUpload({ mimeType: "video/mp4", size: 5, albumId: "a", asCover: true })).toThrow(RangeError);
    expect(() => parseUpload({ mimeType: "image/jpeg", size: 5, asCover: true })).toThrow(RangeError);
  });
});
