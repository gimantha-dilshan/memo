import { assertDriveId } from "@/lib/drive/query";
import type { AlbumPatch, MediaPatch, UploadRequest } from "@/lib/types";

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object") throw new RangeError("Expected an object");
  return value as Record<string, unknown>;
}

export function parseName(value: unknown) {
  const name = typeof value === "string" ? value.trim() : "";
  if (!name || name.length > 120) throw new RangeError("Name must be 1 to 120 characters");
  return name;
}

export function parsePatch(body: unknown): MediaPatch {
  const input = record(body);
  const patch: MediaPatch = {};
  if (typeof input.favourite === "boolean") patch.favourite = input.favourite;
  if (typeof input.trashed === "boolean") patch.trashed = input.trashed;
  if (input.albumId !== undefined) {
    patch.albumId = input.albumId === null ? null : assertDriveId(input.albumId);
  }
  if (Object.keys(patch).length === 0) throw new RangeError("Nothing to change");
  return patch;
}

export function parseAlbumPatch(body: unknown): AlbumPatch {
  const input = record(body);
  const patch: AlbumPatch = {};
  if (input.name !== undefined) patch.name = parseName(input.name);
  if (input.coverId !== undefined) {
    patch.coverId = input.coverId === null ? null : assertDriveId(input.coverId);
  }
  if (Object.keys(patch).length === 0) throw new RangeError("Nothing to change");
  return patch;
}

const dimension = (value: unknown) =>
  typeof value === "number" && Number.isInteger(value) && value > 0 && value < 100_000 ? value : null;

export function parseUpload(body: unknown): UploadRequest {
  const input = record(body);
  const { mimeType, size, lastModified } = input;
  if (typeof mimeType !== "string" || !/^(image|video)\/[\w.+-]+$/.test(mimeType)) {
    throw new RangeError("Only photos and videos can be uploaded");
  }
  if (typeof size !== "number" || !Number.isSafeInteger(size) || size <= 0) {
    throw new RangeError("Invalid size");
  }
  const asCover = input.asCover === true;
  if (asCover && (input.albumId == null || !mimeType.startsWith("image/"))) {
    throw new RangeError("A cover must be a picture for an album");
  }
  return {
    asCover,
    name: typeof input.name === "string" && input.name.trim() ? input.name.slice(0, 255) : "Untitled",
    mimeType,
    size,
    lastModified:
      typeof lastModified === "number" && lastModified > 0 && lastModified < Date.now() + 86_400_000
        ? lastModified
        : Date.now(),
    albumId: input.albumId == null ? null : assertDriveId(input.albumId),
    width: dimension(input.width),
    height: dimension(input.height),
  };
}
