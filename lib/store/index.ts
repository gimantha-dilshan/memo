import "server-only";
import { createDriveClient } from "@/lib/drive/client";
import { getGoogleToken } from "@/lib/google-token";
import { createDriveStore } from "./drive-store";
import type { GalleryStore } from "./types";

export async function getStore(userId: string): Promise<GalleryStore> {
  const { token } = await getGoogleToken(userId);
  return createDriveStore(createDriveClient(token), userId);
}
