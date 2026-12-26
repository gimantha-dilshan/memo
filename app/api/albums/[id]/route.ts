import { handle } from "@/lib/api";
import { getStore } from "@/lib/store";
import { parseAlbumPatch } from "@/lib/validate";

type Ctx = RouteContext<"/api/albums/[id]">;

export function GET(request: Request, ctx: Ctx) {
  return handle(request, async (userId) => {
    const { id } = await ctx.params;
    return (await getStore(userId)).getAlbum(id);
  });
}

export function PATCH(request: Request, ctx: Ctx) {
  return handle(request, async (userId) => {
    const { id } = await ctx.params;
    const patch = parseAlbumPatch(await request.json());
    await (await getStore(userId)).updateAlbum(id, patch);
  });
}

/** Keeps the photos unless the request has ?media=1. */
export function DELETE(request: Request, ctx: Ctx) {
  return handle(request, async (userId) => {
    const { id } = await ctx.params;
    const store = await getStore(userId);
    const withMedia = new URL(request.url).searchParams.get("media") === "1";
    return withMedia ? store.deleteAlbumWithMedia(id) : store.deleteAlbum(id);
  });
}
