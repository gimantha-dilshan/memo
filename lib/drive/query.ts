import type { MediaQuery } from "@/lib/types";
import { FAVOURITE, FOLDER_MIME, TAG } from "./constants";

const ID = /^[A-Za-z0-9_-]{1,128}$/;

/** Ids go into Drive query strings, so reject anything that could break out. */
export function isDriveId(value: unknown): value is string {
  return typeof value === "string" && ID.test(value);
}

export function assertDriveId(value: unknown): string {
  if (!isDriveId(value)) throw new RangeError("Invalid id");
  return value;
}

export function tagged(value: "root" | "album" | "media", key: string = TAG) {
  return `appProperties has { key='${key}' and value='${value}' }`;
}

export function folderQuery(kind: "root" | "album", parentId?: string) {
  const parts = [`mimeType='${FOLDER_MIME}'`, tagged(kind), "trashed=false"];
  if (parentId) parts.push(`'${assertDriveId(parentId)}' in parents`);
  return parts.join(" and ");
}

export function mediaQuery({ albumId, favourites, trashed }: Omit<MediaQuery, "cursor" | "oldestFirst">) {
  const parts = [tagged("media"), `trashed=${trashed ? "true" : "false"}`];
  if (albumId) parts.push(`'${assertDriveId(albumId)}' in parents`);
  if (favourites) parts.push(`appProperties has { key='${FAVOURITE}' and value='1' }`);
  return parts.join(" and ");
}
