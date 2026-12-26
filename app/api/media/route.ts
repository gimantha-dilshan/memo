import { handle } from "@/lib/api";
import { isDriveId } from "@/lib/drive/query";
import { getStore } from "@/lib/store";

export function GET(request: Request) {
  return handle(request, async (userId) => {
    const params = new URL(request.url).searchParams;
    const albumId = params.get("albumId");
    if (albumId && !isDriveId(albumId)) throw new RangeError("Invalid album");
    const store = await getStore(userId);
    return store.listMedia({
      cursor: params.get("cursor") ?? undefined,
      albumId: albumId ?? undefined,
      favourites: params.get("favourites") === "1",
      trashed: params.get("trashed") === "1",
      oldestFirst: params.get("order") === "oldest",
    });
  });
}
